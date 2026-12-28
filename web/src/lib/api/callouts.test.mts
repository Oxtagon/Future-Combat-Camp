import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import "dotenv/config";

const apiHref = (file: string) => new URL(`./${file}`, import.meta.url).href;
const { prisma } = await import(new URL("../db/prisma.ts", import.meta.url).href);
const calloutsApi = await import(apiHref("callouts.ts"));

const testStartedAt = new Date();
const testAdmin = await prisma.user.findFirst({
  where: { role: "SUPER_ADMIN", status: "ACTIVE" },
});
if (!testAdmin) throw new Error("Super Admin di database tidak ditemukan untuk test.");

const classIds: string[] = [];
const memberIds: string[] = [];
const coachIds: string[] = [];
let counter = 0;

function unique(prefix: string) {
  counter += 1;
  return `${prefix}-${randomUUID().slice(0, 6)}-${counter}`;
}

async function createTempClass() {
  const created = await prisma.class.create({
    data: { jenis: `Test ${unique("Callout")}`, status: "ACTIVE" },
    select: { id: true },
  });
  classIds.push(created.id);
  return created;
}

async function createMember(classId: string, status: "APPROVED" | "PENDING" = "APPROVED") {
  const suffix = unique("callout").toLowerCase();
  const created = await prisma.member.create({
    data: {
      name: `Member ${suffix}`,
      email: `${suffix}@example.test`,
      phone: "081234567890",
      birthDate: new Date("2000-01-01T00:00:00.000Z"),
      gender: "laki-laki",
      category: "UMUM",
      classId,
      status,
    },
    select: { id: true, name: true },
  });
  memberIds.push(created.id);
  return created;
}

function statusOf(error: unknown) {
  return (error as { status?: number }).status;
}

after(async () => {
  if (memberIds.length > 0) {
    await prisma.callout.deleteMany({
      where: {
        OR: [
          { challengerId: { in: memberIds } },
          { opponentId: { in: memberIds } },
        ],
      },
    });
    await prisma.notification.deleteMany({
      where: { memberId: { in: memberIds } },
    });
  }
  if (coachIds.length > 0) {
    await prisma.callout.deleteMany({ where: { coachId: { in: coachIds } } });
    await prisma.coach.deleteMany({ where: { id: { in: coachIds } } });
  }
  if (memberIds.length > 0) {
    await prisma.member.deleteMany({ where: { id: { in: memberIds } } });
  }
  if (classIds.length > 0) {
    await prisma.class.deleteMany({ where: { id: { in: classIds } } });
  }
  await prisma.auditLog.deleteMany({
    where: {
      createdAt: { gte: testStartedAt },
      OR: [
        { actorId: testAdmin.id },
        { actorId: { in: memberIds } },
      ],
    },
  });
  await prisma.$disconnect();
});

test("callout member: konfirmasi lawan lalu verifikasi admin", async () => {
  const classRow = await createTempClass();
  const memberA = await createMember(classRow.id);
  const memberB = await createMember(classRow.id);
  const memberC = await createMember(classRow.id);
  const pendingMember = await createMember(classRow.id, "PENDING");

  const created = await calloutsApi.createCallout(memberA.id, {
    type: "TANTANGAN",
    targetType: "MEMBER",
    targetId: memberB.id,
  });
  assert.equal(created.idempotent, false);
  assert.equal(created.callout.status, "PENDING_CONFIRMATION");
  assert.equal(created.callout.opponentId, memberB.id);
  assert.equal(created.callout.coachId, null);

  const duplicate = await calloutsApi.createCallout(memberA.id, {
    type: "TANTANGAN",
    targetType: "MEMBER",
    targetId: memberB.id,
  });
  assert.equal(duplicate.idempotent, true);
  assert.equal(duplicate.callout.id, created.callout.id);

  await assert.rejects(
    () =>
      calloutsApi.createCallout(memberA.id, {
        type: "SPARING",
        targetType: "MEMBER",
        targetId: memberA.id,
      }),
    (error) => statusOf(error) === 422,
  );
  await assert.rejects(
    () =>
      calloutsApi.createCallout(memberA.id, {
        type: "SPARING",
        targetType: "MEMBER",
        targetId: pendingMember.id,
      }),
    (error) => statusOf(error) === 409,
  );

  const notified = await prisma.notification.findMany({
    where: { memberId: memberB.id, referenceId: created.callout.id, type: "CALLOUT" },
  });
  assert.equal(notified.length, 1);
  assert.match(notified[0].title, new RegExp(`${memberA.name} menantang kamu`));
  assert.equal(
    await prisma.auditLog.count({
      where: { activity: "CALLOUT_SUBMITTED", object: `callout:${created.callout.id}` },
    }),
    1,
  );

  await assert.rejects(
    () =>
      calloutsApi.respondToCallout(memberC.id, created.callout.id, {
        action: "CONFIRM",
      }),
    (error) => statusOf(error) === 403,
  );
  await assert.rejects(
    () =>
      calloutsApi.respondToCallout(memberB.id, created.callout.id, {
        action: "REJECT",
        reason: "no",
      }),
    (error) => statusOf(error) === 422,
  );

  const confirmed = await calloutsApi.respondToCallout(memberB.id, created.callout.id, {
    action: "CONFIRM",
  });
  assert.equal(confirmed.idempotent, false);
  assert.equal(confirmed.callout.status, "PENDING_ADMIN");
  assert.equal(confirmed.callout.opponentResponse, "ACCEPTED");
  assert.ok(confirmed.callout.opponentRespondedAt);
  assert.equal(
    await prisma.notification.count({
      where: { memberId: memberA.id, referenceId: created.callout.id, type: "CALLOUT" },
    }),
    1,
  );

  const confirmAgain = await calloutsApi.respondToCallout(memberB.id, created.callout.id, {
    action: "CONFIRM",
  });
  assert.equal(confirmAgain.idempotent, true);
  await assert.rejects(
    () =>
      calloutsApi.respondToCallout(memberB.id, created.callout.id, {
        action: "REJECT",
        reason: "berubah pikiran",
      }),
    (error) => statusOf(error) === 409,
  );

  const pending = await calloutsApi.listAdminCallouts();
  assert.ok(pending.some((item: { id: string }) => item.id === created.callout.id));

  const approved = await calloutsApi.decideCallout(testAdmin.id, created.callout.id, {
    decision: "APPROVED",
  });
  assert.equal(approved.idempotent, false);
  assert.equal(approved.callout.status, "APPROVED");
  assert.equal(approved.callout.admin?.id, testAdmin.id);
  assert.equal(
    await prisma.notification.count({
      where: { referenceId: created.callout.id, type: "CALLOUT" },
    }),
    4,
  );
  assert.equal(
    await prisma.auditLog.count({
      where: { activity: "CALLOUT_APPROVED", object: `callout:${created.callout.id}` },
    }),
    1,
  );

  const approveAgain = await calloutsApi.decideCallout(testAdmin.id, created.callout.id, {
    decision: "APPROVED",
  });
  assert.equal(approveAgain.idempotent, true);
  await assert.rejects(
    () =>
      calloutsApi.decideCallout(testAdmin.id, created.callout.id, {
        decision: "REJECTED",
        reason: "terlambat",
      }),
    (error) => statusOf(error) === 409,
  );

  const rejectedCallout = await calloutsApi.createCallout(memberA.id, {
    type: "SPARING",
    targetType: "MEMBER",
    targetId: memberC.id,
  });
  assert.equal(rejectedCallout.idempotent, false);
  const declined = await calloutsApi.respondToCallout(memberC.id, rejectedCallout.callout.id, {
    action: "REJECT",
    reason: "jadwal bentrok",
  });
  assert.equal(declined.callout.status, "PENDING_ADMIN");
  assert.equal(declined.callout.opponentResponse, "DECLINED");
  assert.equal(declined.callout.opponentReason, "jadwal bentrok");
  assert.equal(declined.callout.rejectionReason, null);
  assert.equal(declined.callout.decidedAt, null);
  const declineIdempotent = await calloutsApi.respondToCallout(
    memberC.id,
    rejectedCallout.callout.id,
    { action: "REJECT", reason: "jadwal bentrok" },
  );
  assert.equal(declineIdempotent.idempotent, true);
  await assert.rejects(
    () =>
      calloutsApi.respondToCallout(memberC.id, rejectedCallout.callout.id, {
        action: "CONFIRM",
      }),
    (error) => statusOf(error) === 409,
  );
  assert.equal(
    await prisma.auditLog.count({
      where: {
        activity: "CALLOUT_OPPONENT_DECLINED",
        object: `callout:${rejectedCallout.callout.id}`,
      },
    }),
    1,
  );

  const rejected = await calloutsApi.decideCallout(
    testAdmin.id,
    rejectedCallout.callout.id,
    { decision: "REJECTED", reason: "tidak tersedia jadwal" },
  );
  assert.equal(rejected.callout.status, "REJECTED");
  assert.equal(rejected.callout.rejectionReason, "tidak tersedia jadwal");
  assert.ok(rejected.callout.decidedAt);
  assert.equal(
    await prisma.notification.count({
      where: { referenceId: rejectedCallout.callout.id, type: "CALLOUT" },
    }),
    4,
  );

  const reopened = await calloutsApi.createCallout(memberA.id, {
    type: "SPARING",
    targetType: "MEMBER",
    targetId: memberC.id,
  });
  assert.equal(reopened.idempotent, false);
  assert.notEqual(reopened.callout.id, rejectedCallout.callout.id);

  const list = await calloutsApi.listMemberCallouts(memberA.id);
  assert.ok(list.callouts.some((item: { id: string }) => item.id === created.callout.id));
  assert.ok(!list.opponents.some((item: { id: string }) => item.id === memberA.id));
});

test("callout coach: langsung menunggu verifikasi admin", async () => {
  const classRow = await createTempClass();
  const member = await createMember(classRow.id);
  const coach = await prisma.coach.create({
    data: { name: `Coach ${unique("callout")}`, active: true },
    select: { id: true, name: true },
  });
  coachIds.push(coach.id);
  const inactiveCoach = await prisma.coach.create({
    data: { name: `Coach ${unique("inactive")}`, active: false },
    select: { id: true },
  });
  coachIds.push(inactiveCoach.id);

  const created = await calloutsApi.createCallout(member.id, {
    type: "SPARING",
    targetType: "COACH",
    targetId: coach.id,
  });
  assert.equal(created.idempotent, false);
  assert.equal(created.callout.status, "PENDING_ADMIN");
  assert.equal(created.callout.coachId, coach.id);
  assert.equal(created.callout.opponentId, null);
  assert.equal(created.callout.opponentResponse, null);
  assert.equal(
    await prisma.notification.count({
      where: { referenceId: created.callout.id, type: "CALLOUT" },
    }),
    0,
  );

  await assert.rejects(
    () =>
      calloutsApi.createCallout(member.id, {
        type: "SPARING",
        targetType: "COACH",
        targetId: inactiveCoach.id,
      }),
    (error) => statusOf(error) === 409,
  );
  await assert.rejects(
    () =>
      calloutsApi.respondToCallout(member.id, created.callout.id, {
        action: "CONFIRM",
      }),
    (error) => statusOf(error) === 403,
  );

  const list = await calloutsApi.listMemberCallouts(member.id);
  assert.ok(list.coaches.some((item: { id: string }) => item.id === coach.id));

  await assert.rejects(
    () =>
      calloutsApi.decideCallout(testAdmin.id, created.callout.id, {
        decision: "REJECTED",
      }),
    (error) => statusOf(error) === 422,
  );
  const rejected = await calloutsApi.decideCallout(testAdmin.id, created.callout.id, {
    decision: "REJECTED",
    reason: "coach sedang tidak tersedia",
  });
  assert.equal(rejected.callout.status, "REJECTED");
  assert.equal(rejected.callout.rejectionReason, "coach sedang tidak tersedia");
  assert.equal(
    await prisma.notification.count({
      where: {
        memberId: member.id,
        referenceId: created.callout.id,
        type: "CALLOUT",
      },
    }),
    1,
  );
  assert.equal(
    await prisma.auditLog.count({
      where: { activity: "CALLOUT_REJECTED", object: `callout:${created.callout.id}` },
    }),
    1,
  );
});
