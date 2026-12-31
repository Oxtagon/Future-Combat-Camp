import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import "dotenv/config";

const apiHref = (file: string) => new URL(`./${file}`, import.meta.url).href;
const { prisma } = await import(new URL("../db/prisma.ts", import.meta.url).href);
const membersApi = await import(apiHref("members.ts"));
const attendanceApi = await import(apiHref("attendance.ts"));
const schedulingApi = await import(apiHref("scheduling.ts"));
const requestsApi = await import(apiHref("requests.ts"));
const validation = await import(apiHref("validation.ts"));
const { hashPassword } = await import(apiHref("../auth/password.ts"));

const testStartedAt = new Date();
const testAdmin = await prisma.user.findFirst({
  where: { role: "SUPER_ADMIN", status: "ACTIVE" },
});
if (!testAdmin) throw new Error("Super Admin di database tidak ditemukan untuk test.");

const classIds: string[] = [];
const memberIds: string[] = [];
const sessionIds: string[] = [];
let counter = 0;

function unique(prefix: string) {
  counter += 1;
  return `${prefix}-${randomUUID().slice(0, 6)}-${counter}`;
}

async function createTempClass() {
  const created = await prisma.class.create({
    data: { jenis: `Test ${unique("Fase9")}`, status: "ACTIVE" },
    select: { id: true, jenis: true },
  });
  classIds.push(created.id);
  return created;
}

async function createApprovedMember(classId: string) {
  const suffix = unique("fase9").toLowerCase();
  const email = `${suffix}@example.test`;
  const now = validation.startOfUtcDay(new Date());
  const period = validation.membershipPeriod(now, 1);
  const userId = randomUUID();
  const passwordHash = await hashPassword("password123");
  const member = await prisma.member.create({
    data: {
      name: `Member ${suffix}`,
      email,
      phone: "081234567890",
      birthDate: new Date("2000-01-01T00:00:00.000Z"),
      gender: "laki-laki",
      category: "UMUM",
      classId,
      status: "APPROVED",
      account: {
        create: {
          id: userId,
          name: `Member ${suffix}`,
          email,
          role: "MEMBER",
          status: "APPROVED",
          accounts: {
            create: {
              accountId: userId,
              providerId: "credential",
              password: passwordHash,
            },
          },
        },
      },
      memberships: {
        create: {
          startDate: period.startDate,
          endDate: period.endDate,
          status: "ACTIVE",
        },
      },
    },
    select: { id: true, name: true, email: true },
  });
  memberIds.push(member.id);
  return member;
}

async function createTodaySession(
  classId: string,
  startTime: string,
  endTime: string,
) {
  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const created = await prisma.session.create({
    data: {
      classId,
      date: today,
      startTime,
      endTime,
      capacity: 5,
      status: "SCHEDULED",
    },
    select: { id: true },
  });
  sessionIds.push(created.id);
  return created;
}

after(async () => {
  const attendanceRows = await prisma.attendance.findMany({
    where: { memberId: { in: memberIds } },
    select: { id: true },
  });
  const attendanceIds = attendanceRows.map((row: { id: string }) => row.id);

  if (attendanceIds.length > 0) {
    await prisma.qrToken.deleteMany({
      where: { type: "ATTENDANCE", referenceId: { in: attendanceIds } },
    });
    await prisma.attendance.deleteMany({
      where: { id: { in: attendanceIds } },
    });
  }
  if (memberIds.length > 0) {
    await prisma.notification.deleteMany({
      where: { memberId: { in: memberIds } },
    });
    await prisma.renewal.deleteMany({
      where: { memberId: { in: memberIds } },
    });
    await prisma.privateTraining.deleteMany({
      where: { memberId: { in: memberIds } },
    });
    await prisma.membership.deleteMany({
      where: { memberId: { in: memberIds } },
    });
    await prisma.member.deleteMany({ where: { id: { in: memberIds } } });
  }
  if (sessionIds.length > 0) {
    await prisma.scheduleChange.deleteMany({
      where: {
        OR: [
          { originalSessionId: { in: sessionIds } },
          { replacementSessionId: { in: sessionIds } },
        ],
      },
    });
    await prisma.session.deleteMany({ where: { id: { in: sessionIds } } });
  }
  if (classIds.length > 0) {
    await prisma.class.deleteMany({ where: { id: { in: classIds } } });
  }
  await prisma.auditLog.deleteMany({
    where: {
      createdAt: { gte: testStartedAt },
      OR: [
        { actorId: testAdmin.id },
        { actorId: "public" },
        { actorId: { in: memberIds } },
      ],
    },
  });
  await prisma.$disconnect();
});

test("Member hanya mengakses data sendiri: profil, jadwal, absensi, notifikasi, dan QR", async () => {
  const classRow = await createTempClass();
  const memberA = await createApprovedMember(classRow.id);
  const memberB = await createApprovedMember(classRow.id);
  const sessionA = await createTodaySession(classRow.id, "18:00", "19:00");
  const sessionB = await createTodaySession(classRow.id, "20:00", "21:00");
  const now = new Date();

  const profileA = await membersApi.getMemberProfile(memberA.id, now);
  const profileB = await membersApi.getMemberProfile(memberB.id, now);
  assert.equal(profileA.id, memberA.id);
  assert.equal(profileA.email, memberA.email);
  assert.equal(profileA.memberships[0]?.status, "ACTIVE");
  assert.notEqual(profileA.email, profileB.email);

  const newEmail = `${unique("updated").toLowerCase()}@example.test`;
  const updatedA = await membersApi.updateMemberProfile(
    memberA.id,
    {
      name: `${memberA.name} Diperbarui`,
      birthDate: "2001-02-03",
      phone: "081298765432",
      category: "PELAJAR",
      email: newEmail,
    },
    now,
  );
  assert.equal(updatedA.name, `${memberA.name} Diperbarui`);
  assert.equal(updatedA.birthDate.toISOString().slice(0, 10), "2001-02-03");
  assert.equal(updatedA.phone, "081298765432");
  assert.equal(updatedA.category, "PELAJAR");
  assert.equal(updatedA.account?.email, newEmail);

  const unchangedB = await membersApi.getMemberProfile(memberB.id, now);
  assert.equal(unchangedB.name, memberB.name);
  assert.equal(unchangedB.email, memberB.email);
  assert.equal(unchangedB.category, "UMUM");

  await assert.rejects(
    () =>
      membersApi.updateMemberProfile(
        memberA.id,
        { email: memberB.email },
        now,
      ),
    (error: unknown) =>
      error instanceof Error &&
      "status" in error &&
      (error as { status: number }).status === 409,
  );

  const qrA = await attendanceApi.createAttendanceQr(
    memberA.id,
    { sessionId: sessionA.id },
    now,
  );
  const qrB = await attendanceApi.createAttendanceQr(
    memberB.id,
    { sessionId: sessionB.id },
    now,
  );
  assert.equal(qrA.status, "PENDING");
  assert.match(qrA.qr.token, /^FCC-\d{6}-[A-Za-z0-9]{4}$/);
  assert.ok(qrA.qr.expiresAt > qrA.qr.createdAt);

  const sessionsForA = (await schedulingApi.listMemberSessions(
    memberA.id,
    now,
  )) as { id: string; ownAttendance: { status: string } | null }[];
  assert.equal(
    sessionsForA.find((session) => session.id === sessionA.id)?.ownAttendance
      ?.status,
    "PENDING",
  );
  assert.equal(
    sessionsForA.find((session) => session.id === sessionB.id)?.ownAttendance,
    null,
  );

  const sessionsForB = (await schedulingApi.listMemberSessions(
    memberB.id,
    now,
  )) as { id: string; ownAttendance: { status: string } | null }[];
  assert.equal(
    sessionsForB.find((session) => session.id === sessionB.id)?.ownAttendance
      ?.status,
    "PENDING",
  );
  assert.equal(
    sessionsForB.find((session) => session.id === sessionA.id)?.ownAttendance,
    null,
  );

  const attendanceA = (await attendanceApi.listMemberAttendance(
    memberA.id,
    now,
  )) as { id: string; qrToken: { token: string } | null }[];
  assert.deepEqual(
    attendanceA.map((record) => record.id),
    [qrA.attendanceId],
  );
  assert.equal(attendanceA[0]?.qrToken?.token, qrA.qr.token);

  const attendanceB = (await attendanceApi.listMemberAttendance(
    memberB.id,
    now,
  )) as { id: string; qrToken: { token: string } | null }[];
  assert.deepEqual(
    attendanceB.map((record) => record.id),
    [qrB.attendanceId],
  );
  assert.equal(attendanceB[0]?.qrToken?.token, qrB.qr.token);

  const change = await schedulingApi.createScheduleChange(
    testAdmin.id,
    {
      originalSessionId: sessionA.id,
      type: "LIBUR",
      reason: "Test perubahan jadwal Fase 9",
    },
    now,
  );
  const scheduleA = await schedulingApi.listMemberSchedule(memberA.id);
  assert.equal(scheduleA.classId, classRow.id);
  const changedSession = scheduleA.sessions.find(
    (session: { id: string }) => session.id === sessionA.id,
  );
  assert.equal(changedSession?.scheduleChange?.id, change.id);
  assert.equal(changedSession?.scheduleChange?.type, "LIBUR");

  const manualNotificationA = await prisma.notification.create({
    data: {
      memberId: memberA.id,
      type: "TEST",
      title: "Notifikasi hanya A",
      body: "Tidak boleh terlihat oleh B",
      createdAt: now,
    },
  });
  const manualNotificationB = await prisma.notification.create({
    data: {
      memberId: memberB.id,
      type: "TEST",
      title: "Notifikasi hanya B",
      body: "Tidak boleh terlihat oleh A",
      createdAt: now,
    },
  });

  const notificationsA = await requestsApi.listMemberNotifications(memberA.id);
  const notificationsB = await requestsApi.listMemberNotifications(memberB.id);
  assert.ok(
    notificationsA.some(
      (notification: { id: string }) => notification.id === manualNotificationA.id,
    ),
  );
  assert.ok(
    notificationsA.every(
      (notification: { memberId: string }) => notification.memberId === memberA.id,
    ),
  );
  assert.ok(
    notificationsA.some(
      (notification: { type: string; memberId: string }) =>
        notification.type === "SCHEDULE_CHANGE" && notification.memberId === memberA.id,
    ),
  );
  assert.ok(
    notificationsB.every(
      (notification: { memberId: string }) => notification.memberId === memberB.id,
    ),
  );
  assert.ok(
    !notificationsB.some(
      (notification: { id: string }) => notification.id === manualNotificationA.id,
    ),
  );
  assert.ok(
    !notificationsA.some(
      (notification: { id: string }) => notification.id === manualNotificationB.id,
    ),
  );

  await assert.rejects(
    () => requestsApi.markNotificationRead(memberB.id, manualNotificationA.id),
    (error: unknown) =>
      error instanceof Error &&
      "status" in error &&
      (error as { status: number }).status === 404,
  );

  const read = await requestsApi.markNotificationRead(
    memberA.id,
    manualNotificationA.id,
  );
  assert.equal(read.isRead, true);
  assert.equal(
    (
      await prisma.notification.findUnique({
        where: { id: manualNotificationA.id },
      })
    )?.isRead,
    true,
  );
});

test("Member hanya mengakses pengajuan perpanjangan dan Private Training sendiri", async () => {
  const classRow = await createTempClass();
  const memberA = await createApprovedMember(classRow.id);
  const memberB = await createApprovedMember(classRow.id);

  const renewalA = await requestsApi.createRenewal(memberA.id, {
    packageMonths: 3,
    classId: classRow.id,
    memberId: memberB.id,
  });
  assert.equal(renewalA.idempotent, false);
  const renewalARetry = await requestsApi.createRenewal(memberA.id, {
    packageMonths: 3,
    classId: classRow.id,
  });
  assert.equal(renewalARetry.idempotent, true);
  assert.equal(renewalARetry.renewal.id, renewalA.renewal.id);

  const renewalB = await requestsApi.createRenewal(memberB.id, {
    packageMonths: 1,
    classId: classRow.id,
  });
  assert.notEqual(renewalB.renewal.id, renewalA.renewal.id);

  const renewalStored = await prisma.renewal.findUnique({
    where: { id: renewalA.renewal.id },
    select: { memberId: true },
  });
  assert.equal(renewalStored?.memberId, memberA.id);

  const renewalsA = (await requestsApi.listMemberRenewals(memberA.id)) as {
    id: string;
    memberId: string;
  }[];
  assert.deepEqual(
    renewalsA.map((row) => row.id),
    [renewalA.renewal.id],
  );
  assert.ok(
    renewalsA.every((row: { memberId: string }) => row.memberId === memberA.id),
  );

  const renewalsB = (await requestsApi.listMemberRenewals(memberB.id)) as {
    id: string;
    memberId: string;
  }[];
  assert.deepEqual(
    renewalsB.map((row) => row.id),
    [renewalB.renewal.id],
  );
  assert.ok(
    renewalsB.every((row: { memberId: string }) => row.memberId === memberB.id),
  );
  assert.ok(!renewalsB.some((row) => row.id === renewalA.renewal.id));

  const trainingA = await requestsApi.createPrivateTraining(memberA.id, {
    date: "2026-12-30",
    time: "16:00",
    classId: classRow.id,
    notes: "Latihan A",
  });
  assert.equal(trainingA.idempotent, false);
  const trainingARetry = await requestsApi.createPrivateTraining(memberA.id, {
    date: "2026-12-30",
    time: "16:00",
    classId: classRow.id,
    notes: "Latihan A",
  });
  assert.equal(trainingARetry.idempotent, true);
  assert.equal(trainingARetry.privateTraining.id, trainingA.privateTraining.id);

  const trainingB = await requestsApi.createPrivateTraining(memberB.id, {
    date: "2026-12-31",
    time: "10:00",
    classId: classRow.id,
    notes: "",
  });
  assert.equal(trainingB.privateTraining.notes, null);

  const trainingsA = (await requestsApi.listMemberPrivateTrainings(
    memberA.id,
  )) as { id: string; memberId: string }[];
  assert.deepEqual(
    trainingsA.map((row) => row.id),
    [trainingA.privateTraining.id],
  );
  assert.ok(
    trainingsA.every(
      (row: { memberId: string }) => row.memberId === memberA.id,
    ),
  );

  const trainingsB = (await requestsApi.listMemberPrivateTrainings(
    memberB.id,
  )) as { id: string; memberId: string }[];
  assert.deepEqual(
    trainingsB.map((row) => row.id),
    [trainingB.privateTraining.id],
  );
  assert.ok(
    trainingsB.every(
      (row: { memberId: string }) => row.memberId === memberB.id,
    ),
  );
  assert.ok(
    !trainingsB.some((row) => row.id === trainingA.privateTraining.id),
  );

  await assert.rejects(
    () =>
      requestsApi.createRenewal(memberA.id, {
        packageMonths: 0,
        classId: classRow.id,
      }),
    (error: unknown) =>
      error instanceof Error &&
      "status" in error &&
      (error as { status: number }).status === 422,
  );
  await assert.rejects(
    () =>
      requestsApi.createPrivateTraining(memberA.id, {
        date: "2026-12-30",
        time: "16.00",
        classId: classRow.id,
      }),
    (error: unknown) =>
      error instanceof Error &&
      "status" in error &&
      (error as { status: number }).status === 422,
  );
});
