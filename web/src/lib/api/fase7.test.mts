import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import "dotenv/config";

const apiHref = (file: string) => new URL(`./${file}`, import.meta.url).href;
const { prisma } = await import(new URL("../db/prisma.ts", import.meta.url).href);
const publicApi = await import(apiHref("public.ts"));
const membersApi = await import(apiHref("members.ts"));
const attendanceApi = await import(apiHref("attendance.ts"));
const verificationApi = await import(apiHref("verification.ts"));
const financeApi = await import(apiHref("finance.ts"));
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
const visitIds: string[] = [];
const renewalIds: string[] = [];
let counter = 0;

function unique(prefix: string) {
  counter += 1;
  return `${prefix}-${randomUUID().slice(0, 6)}-${counter}`;
}

async function createTempClass() {
  const created = await prisma.class.create({
    data: { jenis: `Test ${unique("Class")}`, status: "ACTIVE" },
    select: { id: true, jenis: true },
  });
  classIds.push(created.id);
  return created;
}

async function createApprovedMember(
  classId: string,
  options: { active?: boolean; startDate?: Date; endDate?: Date } = {},
) {
  const suffix = unique("member").toLowerCase();
  const email = `${suffix}@example.test`;
  const now = validation.startOfUtcDay(new Date());
  const active = options.active ?? true;
  const period = validation.membershipPeriod(now, 1);
  const startDate = options.startDate ?? period.startDate;
  const endDate = options.endDate ?? period.endDate;
  const userId = randomUUID();
  const passwordHash = await hashPassword("password123");
  const member = await prisma.member.create({
    data: {
      name: `Test ${suffix}`,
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
          name: `Test ${suffix}`,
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
      ...(active
        ? {
            memberships: {
              create: {
                startDate,
                endDate,
                status: "ACTIVE",
              },
            },
          }
        : {}),
    },
    select: { id: true, name: true, email: true },
  });
  memberIds.push(member.id);
  return member;
}

async function createFixtureSession(classId: string, capacity = 2) {
  const created = await prisma.session.create({
    data: {
      classId,
      date: new Date("2026-12-25T00:00:00.000Z"),
      startTime: "18:00",
      endTime: "19:00",
      capacity,
      status: "SCHEDULED",
    },
    select: { id: true },
  });
  sessionIds.push(created.id);
  return created;
}

after(async () => {
  const attendanceRows: { id: string }[] = await prisma.attendance.findMany({
    where: { memberId: { in: memberIds } },
    select: { id: true },
  });
  const attendanceIds = attendanceRows.map((row) => row.id);

  if (attendanceIds.length > 0) {
    await prisma.qrToken.deleteMany({
      where: { type: "ATTENDANCE", referenceId: { in: attendanceIds } },
    });
    await prisma.attendance.deleteMany({ where: { id: { in: attendanceIds } } });
  }
  if (visitIds.length > 0) {
    await prisma.qrToken.deleteMany({ where: { type: "VISIT", referenceId: { in: visitIds } } });
    await prisma.transaction.deleteMany({ where: { type: "VISIT", referenceId: { in: visitIds } } });
    await prisma.visit.deleteMany({ where: { id: { in: visitIds } } });
  }
  if (renewalIds.length > 0) {
    await prisma.transaction.deleteMany({
      where: { type: "MEMBERSHIP", referenceId: { in: renewalIds } },
    });
  }
  if (memberIds.length > 0) {
    await prisma.transaction.deleteMany({
      where: { type: "MEMBERSHIP", referenceId: { in: memberIds } },
    });
    await prisma.leaveRequest.deleteMany({ where: { memberId: { in: memberIds } } });
    await prisma.notification.deleteMany({ where: { memberId: { in: memberIds } } });
    await prisma.renewal.deleteMany({ where: { memberId: { in: memberIds } } });
    await prisma.privateTraining.deleteMany({ where: { memberId: { in: memberIds } } });
    await prisma.membership.deleteMany({ where: { memberId: { in: memberIds } } });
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

test("validasi pendaftaran publik dan simpan Pending + hash password", async () => {
  const classRow = await createTempClass();
  const activeClasses = await publicApi.listActiveClasses();
  assert.ok(activeClasses.length > 0);
  assert.ok(
    activeClasses.every((item: { jenis: string }) =>
      ["Boxing", "Muay Thai"].includes(item.jenis),
    ),
  );
  const base = {
    name: "Calon Member Test",
    email: `${unique("reg").toLowerCase()}@example.test`,
    phone: "081234567890",
    birthDate: "2000-05-10",
    gender: "perempuan",
    category: "pelajar",
    classId: classRow.id,
    password: "rahasia123",
    passwordConfirm: "rahasia123",
  };

  await assert.rejects(
    publicApi.registerMember({ ...base, passwordConfirm: "berbeda123" }),
    (error: unknown) => (error as { status?: number }).status === 422,
  );
  await assert.rejects(
    publicApi.registerMember({ ...base, email: "email-salah" }),
    (error: unknown) => (error as { status?: number }).status === 422,
  );

  const created = await publicApi.registerMember(base);
  memberIds.push(created.id);
  assert.equal(created.status, "PENDING");

  const stored = await prisma.user.findUnique({
    where: { memberId: created.id },
    select: {
      status: true,
      email: true,
      accounts: {
        where: { providerId: "credential" },
        select: { password: true },
      },
    },
  });
  assert.ok(stored);
  assert.equal(stored.status, "PENDING");
  assert.equal(stored.email, base.email);
  const passwordHash = stored.accounts[0]?.password;
  assert.ok(passwordHash);
  assert.notEqual(passwordHash, base.password);
  assert.match(passwordHash, /^[0-9a-f]{32}:[0-9a-f]{128}$/);

  const status = await publicApi.getRegistrationStatus(created.id);
  assert.equal(status.status, "PENDING");

  await assert.rejects(
    publicApi.registerMember(base),
    (error: unknown) => (error as { status?: number }).status === 409,
  );
});

test("Visit membuat QR acak 15 menit tanpa kuota 20", async () => {
  const classRow = await createTempClass();
  const base = {
    name: "Visitor Test",
    contact: "081298765432",
    birthDate: "1995-03-02",
    gender: "laki-laki",
    classId: classRow.id,
    category: "umum",
  };
  const now = new Date("2026-12-21T08:00:00.000Z");
  const first = await publicApi.createVisitAndQr(base, now);
  visitIds.push(first.visit.id);
  const second = await publicApi.createVisitAndQr(base, now);
  visitIds.push(second.visit.id);

  assert.equal(first.visit.status, "PENDING");
  assert.match(first.qr.token, /^FCC-\d{6}-[A-Za-z0-9]{4}$/);
  assert.notEqual(first.qr.token, second.qr.token);
  assert.equal(
    new Date(first.qr.expiresAt).getTime() - new Date(first.qr.createdAt).getTime(),
    15 * 60 * 1000,
  );

  await assert.rejects(
    publicApi.createVisitAndQr({ ...base, contact: "abc" }, now),
    (error: unknown) => (error as { status?: number }).status === 422,
  );
  await assert.rejects(
    publicApi.createVisitAndQr({ ...base, birthDate: "bukan-tanggal" }, now),
    (error: unknown) => (error as { status?: number }).status === 422,
  );

  const withoutBirthDate = await publicApi.createVisitAndQr(
    {
      name: "Visitor Tanpa Umur",
      contact: "081277700011",
      gender: "perempuan",
      classId: classRow.id,
      category: "umum",
    },
    now,
  );
  visitIds.push(withoutBirthDate.visit.id);
  assert.equal(withoutBirthDate.visit.birthDate, null);
  assert.equal(withoutBirthDate.visit.gender, "perempuan");

  const group = await publicApi.createVisitAndQr(
    {
      visitorType: "group",
      name: "SMA Group Test",
      groupCount: 12,
      classId: classRow.id,
      category: "pelajar",
    },
    now,
  );
  visitIds.push(group.visit.id);
  assert.equal(group.visit.groupCount, 12);
  assert.equal(group.visit.contact, null);
  assert.equal(group.visit.birthDate, null);
  assert.equal(group.visit.gender, null);
  assert.equal(group.visit.category, "PELAJAR");
  assert.match(group.qr.token, /^FCC-\d{6}-[A-Za-z0-9]{4}$/);

  await assert.rejects(
    publicApi.createVisitAndQr(
      {
        visitorType: "group",
        name: "SMA Group Test",
        groupCount: 1,
        classId: classRow.id,
        category: "pelajar",
      },
      now,
    ),
    (error: unknown) => (error as { status?: number }).status === 422,
  );
});

test("kuota sesi aman permintaan bersamaan dan dilepas saat QR ditolak", async () => {
  const classRow = await createTempClass();
  const session = await createFixtureSession(classRow.id, 2);
  const members = await Promise.all([
    createApprovedMember(classRow.id),
    createApprovedMember(classRow.id),
    createApprovedMember(classRow.id),
  ]);
  const inactive = await createApprovedMember(classRow.id, { active: false });

  await assert.rejects(
    attendanceApi.createAttendanceQr(inactive.id, { sessionId: session.id }),
    (error: unknown) => (error as { status?: number }).status === 409,
  );

  const attempts = await Promise.allSettled(
    members.map((member) =>
      attendanceApi.createAttendanceQr(member.id, { sessionId: session.id }),
    ),
  );
  const fulfilled = attempts.filter(
    (item): item is PromiseFulfilledResult<Awaited<ReturnType<typeof attendanceApi.createAttendanceQr>>> =>
      item.status === "fulfilled",
  );
  const rejected = attempts.filter((item) => item.status === "rejected");
  assert.equal(fulfilled.length, 2);
  assert.equal(rejected.length, 1);
  assert.equal((rejected[0] as PromiseRejectedResult).reason.status, 409);

  const activeRows = await prisma.attendance.count({
    where: { sessionId: session.id, status: { in: ["PENDING", "APPROVED"] } },
  });
  assert.equal(activeRows, 2);

  const rejectedResult = await verificationApi.decideQr(
    fulfilled[0].value.qr.token,
    { decision: "REJECTED", reason: "Tidak hadir" },
    testAdmin.id,
  );
  assert.equal(rejectedResult.attendance?.status, "REJECTED");

  const failedIndex = attempts.findIndex((item) => item.status === "rejected");
  assert.ok(failedIndex >= 0);
  const third = await attendanceApi.createAttendanceQr(members[failedIndex].id, {
    sessionId: session.id,
  });
  assert.equal(third.status, "PENDING");
});

test("persetujuan QR absensi dan visit idempoten serta QR sekali pakai", async () => {
  const classRow = await createTempClass();
  const session = await createFixtureSession(classRow.id, 2);
  const member = await createApprovedMember(classRow.id);
  const qr = await attendanceApi.createAttendanceQr(member.id, { sessionId: session.id });

  const first = await verificationApi.decideQr(qr.qr.token, { decision: "APPROVED" }, testAdmin.id);
  assert.equal(first.idempotent, false);
  assert.equal(first.token.status, "USED");
  assert.equal(first.attendance?.status, "APPROVED");

  const second = await verificationApi.decideQr(qr.qr.token, { decision: "APPROVED" }, testAdmin.id);
  assert.equal(second.idempotent, true);
  assert.equal(second.attendance?.id, first.attendance?.id);
  await assert.rejects(
    verificationApi.decideQr(qr.qr.token, { decision: "REJECTED", reason: "Ubah" }, testAdmin.id),
    (error: unknown) => (error as { status?: number }).status === 409,
  );
  const rows = await prisma.attendance.count({ where: { memberId: member.id, sessionId: session.id } });
  assert.equal(rows, 1);
  const audits = await prisma.auditLog.count({
    where: { activity: "ATTENDANCE_APPROVED", object: `attendance:${first.attendance?.id}` },
  });
  assert.equal(audits, 1);

  const visit = await publicApi.createVisitAndQr({
    name: "Visitor Bayar",
    contact: "081277788899",
    birthDate: "1990-01-01",
    gender: "perempuan",
    classId: classRow.id,
    category: "umum",
  });
  visitIds.push(visit.visit.id);
  const visitFirst = await verificationApi.decideQr(
    visit.qr.token,
    { decision: "APPROVED" },
    testAdmin.id,
  );
  assert.equal(visitFirst.idempotent, false);
  assert.equal(visitFirst.visit?.status, "APPROVED");
  assert.equal(visitFirst.transaction?.amount, 40000);
  assert.equal(visitFirst.transaction?.paymentMethod, "Tunai di camp");

  const visitSecond = await verificationApi.decideQr(
    visit.qr.token,
    { decision: "APPROVED" },
    testAdmin.id,
  );
  assert.equal(visitSecond.idempotent, true);
  const transactions = await prisma.transaction.count({
    where: { type: "VISIT", referenceId: visit.visit.id },
  });
  assert.equal(transactions, 1);

  const groupVisit = await publicApi.createVisitAndQr({
    visitorType: "group",
    name: "Group Pelajar Test",
    groupCount: 4,
    classId: classRow.id,
    category: "pelajar",
  });
  visitIds.push(groupVisit.visit.id);
  const groupFirst = await verificationApi.decideQr(
    groupVisit.qr.token,
    { decision: "APPROVED" },
    testAdmin.id,
  );
  assert.equal(groupFirst.transaction?.amount, 100000);

  const visitTransactions = await financeApi.listTransactions({
    type: "VISIT",
    status: "PAID",
    from: null,
    to: null,
  });
  const individualTx = visitTransactions.find(
    (row: { referenceId: string }) => row.referenceId === visit.visit.id,
  );
  assert.ok(individualTx?.visit);
  assert.equal(individualTx.visit.name, "Visitor Bayar");
  assert.equal(individualTx.visit.groupCount, null);
  assert.equal(individualTx.visit.category, "UMUM");
  assert.equal(individualTx.visit.class.jenis, classRow.jenis);
  assert.ok(individualTx.confirmedAt);
  const groupTx = visitTransactions.find(
    (row: { referenceId: string }) => row.referenceId === groupVisit.visit.id,
  );
  assert.ok(groupTx?.visit);
  assert.equal(groupTx.visit.name, "Group Pelajar Test");
  assert.equal(groupTx.visit.groupCount, 4);
  assert.equal(groupTx.visit.category, "PELAJAR");
  assert.equal(groupTx.visit.class.jenis, classRow.jenis);

  await assert.rejects(
    verificationApi.decideQr(
      "VIS-tidak-ada",
      { decision: "APPROVED" },
      testAdmin.id,
    ),
    (error: unknown) => (error as { status?: number }).status === 404,
  );

  const expiredVisit = await publicApi.createVisitAndQr(
    {
      name: "Visitor Expired",
      contact: "081266655544",
      birthDate: "1990-01-01",
      gender: "perempuan",
      classId: classRow.id,
      category: "umum",
    },
    new Date(Date.now() - 16 * 60 * 1000),
  );
  visitIds.push(expiredVisit.visit.id);
  await assert.rejects(
    verificationApi.decideQr(
      expiredVisit.qr.token,
      { decision: "APPROVED" },
      testAdmin.id,
    ),
    (error: unknown) => (error as { status?: number }).status === 410,
  );
  const expiredRow = await prisma.visit.findUnique({ where: { id: expiredVisit.visit.id } });
  assert.equal(expiredRow?.status, "EXPIRED");
});

test("membership dicek ulang saat Admin menyetujui absensi (BR-02)", async () => {
  const classRow = await createTempClass();
  const session = await createFixtureSession(classRow.id, 2);
  const day = new Date("2026-12-21T00:00:00.000Z");
  const member = await createApprovedMember(classRow.id, { startDate: day, endDate: day });
  const created = await attendanceApi.createAttendanceQr(
    member.id,
    { sessionId: session.id },
    new Date("2026-12-21T23:55:00.000Z"),
  );

  await assert.rejects(
    verificationApi.decideQr(
      created.qr.token,
      { decision: "APPROVED" },
      testAdmin.id,
      new Date("2026-12-22T00:05:00.000Z"),
    ),
    (error: unknown) => (error as { status?: number }).status === 409,
  );
  const row = await prisma.attendance.findUnique({
    where: { id: created.attendanceId },
    select: { status: true },
  });
  assert.equal(row?.status, "PENDING");
});

test("persetujuan Member, perpanjangan, dan Private Training idempoten", async () => {
  const classRow = await createTempClass();
  const email = `${unique("admincreate").toLowerCase()}@example.test`;
  const created = await membersApi.createMemberByAdmin(testAdmin.id, {
    name: "Member Buatan Admin",
    email,
    phone: "081211122233",
    birthDate: "1998-08-08",
    gender: "laki-laki",
    category: "umum",
    classId: classRow.id,
    password: "password123",
  });
  memberIds.push(created.id);
  assert.equal(created.status, "PENDING");

  const approved = await membersApi.decideMemberRegistration(
    testAdmin.id,
    created.id,
    { decision: "APPROVED", amount: 1, paymentMethod: "Manual" },
  );
  assert.equal(approved.idempotent, false);
  assert.equal(approved.member.status, "APPROVED");
  assert.equal(approved.member.trainingSessions, 13);
  assert.equal(approved.membership?.status, "ACTIVE");
  assert.equal(approved.transaction?.amount, 350000);
  assert.equal(approved.transaction?.paymentMethod, "Tunai di camp");
  assert.equal(approved.transaction?.category, "Membership");
  const approvedAgain = await membersApi.decideMemberRegistration(
    testAdmin.id,
    created.id,
    { decision: "APPROVED" },
  );
  assert.equal(approvedAgain.idempotent, true);
  assert.equal(
    await prisma.transaction.count({ where: { type: "MEMBERSHIP", referenceId: created.id } }),
    1,
  );

  const student = await membersApi.createMemberByAdmin(testAdmin.id, {
    name: "Member Pelajar Admin",
    email: `${unique("pelajar").toLowerCase()}@example.test`,
    phone: "081211122244",
    birthDate: "2005-02-02",
    gender: "perempuan",
    category: "pelajar",
    classId: classRow.id,
    password: "password123",
  });
  memberIds.push(student.id);
  const approvedStudent = await membersApi.decideMemberRegistration(
    testAdmin.id,
    student.id,
    { decision: "APPROVED" },
  );
  assert.equal(approvedStudent.transaction?.amount, 250000);
  assert.equal(approvedStudent.transaction?.paymentMethod, "Tunai di camp");
  assert.equal(approvedStudent.member.trainingSessions, 13);

  const oldEnd = approved.membership?.endDate;
  assert.ok(oldEnd);
  const renewal = await requestsApi.createRenewal(created.id, {
    packageMonths: 1,
    classId: classRow.id,
  });
  renewalIds.push(renewal.renewal.id);
  const renewalAgainSubmission = await requestsApi.createRenewal(created.id, {
    packageMonths: 1,
    classId: classRow.id,
  });
  assert.equal(renewalAgainSubmission.idempotent, true);

  const renewed = await requestsApi.decideRenewal(
    testAdmin.id,
    renewal.renewal.id,
    { decision: "APPROVED" },
  );
  assert.equal(renewed.idempotent, false);
  assert.equal(renewed.renewal.status, "APPROVED");
  {
    const afterRenewal = await prisma.member.findUnique({
      where: { id: created.id },
      select: { trainingSessions: true },
    });
    assert.equal(afterRenewal?.trainingSessions, 26);
  }
  const renewedAgain = await requestsApi.decideRenewal(
    testAdmin.id,
    renewal.renewal.id,
    { decision: "APPROVED" },
  );
  assert.equal(renewedAgain.idempotent, true);
  {
    const afterRenewalAgain = await prisma.member.findUnique({
      where: { id: created.id },
      select: { trainingSessions: true },
    });
    assert.equal(afterRenewalAgain?.trainingSessions, 26);
  }
  assert.equal(
    await prisma.transaction.count({ where: { type: "MEMBERSHIP", referenceId: renewal.renewal.id } }),
    1,
  );
  const renewalTransactions = await prisma.transaction.findMany({
    where: { type: "MEMBERSHIP", referenceId: renewal.renewal.id },
  });
  assert.equal(renewalTransactions[0]?.amount, 350000);
  assert.equal(renewalTransactions[0]?.paymentMethod, "Tunai di camp");
  const memberships = await prisma.membership.findMany({
    where: { memberId: created.id },
    orderBy: { startDate: "asc" },
  });
  assert.equal(memberships.length, 2);
  assert.equal(
    memberships[1].startDate.toISOString().slice(0, 10),
    validation.addDays(oldEnd, 1).toISOString().slice(0, 10),
  );

  const membershipTransactions = await financeApi.listTransactions({
    type: "MEMBERSHIP",
    status: "PAID",
    from: null,
    to: null,
  });
  const registrationTx = membershipTransactions.find(
    (row: { referenceId: string }) => row.referenceId === created.id,
  );
  assert.ok(registrationTx?.membership);
  assert.equal(registrationTx.membership.memberName, "Member Buatan Admin");
  assert.equal(registrationTx.membership.category, "UMUM");
  assert.equal(registrationTx.membership.class.jenis, classRow.jenis);
  assert.ok(registrationTx.confirmedAt);
  const studentTx = membershipTransactions.find(
    (row: { referenceId: string }) => row.referenceId === student.id,
  );
  assert.ok(studentTx?.membership);
  assert.equal(studentTx.membership.memberName, "Member Pelajar Admin");
  assert.equal(studentTx.membership.category, "PELAJAR");
  assert.equal(studentTx.membership.class.jenis, classRow.jenis);
  const renewalTx = membershipTransactions.find(
    (row: { referenceId: string }) => row.referenceId === renewal.renewal.id,
  );
  assert.ok(renewalTx?.membership);
  assert.equal(renewalTx.membership.memberName, "Member Buatan Admin");
  assert.equal(renewalTx.membership.category, "UMUM");
  assert.equal(renewalTx.membership.class.jenis, classRow.jenis);

  const privateRequest = await requestsApi.createPrivateTraining(created.id, {
    date: "2026-12-30",
    time: "16:00",
    classId: classRow.id,
    notes: "Latihan dasar",
  });
  const privateAgain = await requestsApi.createPrivateTraining(created.id, {
    date: "2026-12-30",
    time: "16:00",
    classId: classRow.id,
    notes: "Latihan dasar",
  });
  assert.equal(privateAgain.idempotent, true);
  const privateApproved = await requestsApi.decidePrivateTraining(
    testAdmin.id,
    privateRequest.privateTraining.id,
    { decision: "APPROVED" },
  );
  assert.equal(privateApproved.idempotent, false);
  const privateApprovedAgain = await requestsApi.decidePrivateTraining(
    testAdmin.id,
    privateRequest.privateTraining.id,
    { decision: "APPROVED" },
  );
  assert.equal(privateApprovedAgain.idempotent, true);
  const notifications = await requestsApi.listMemberNotifications(created.id);
  assert.ok(notifications.length >= 2);

  const otherMember = await createApprovedMember(classRow.id);
  await assert.rejects(
    requestsApi.markNotificationRead(otherMember.id, notifications[0].id),
    (error: unknown) => (error as { status?: number }).status === 404,
  );
  const read = await requestsApi.markNotificationRead(created.id, notifications[0].id);
  assert.equal(read.isRead, true);
});

test("sisa sesi berkurang saat absensi disetujui dan tetap saat izin disetujui", async () => {
  const classRow = await createTempClass();
  const created = await membersApi.createMemberByAdmin(testAdmin.id, {
    name: "Member Sesi Test",
    email: `${unique("sesi").toLowerCase()}@example.test`,
    phone: "081211122299",
    birthDate: "2000-01-01",
    gender: "laki-laki",
    category: "umum",
    classId: classRow.id,
    password: "password123",
  });
  memberIds.push(created.id);
  const approved = await membersApi.decideMemberRegistration(
    testAdmin.id,
    created.id,
    { decision: "APPROVED" },
  );
  assert.equal(approved.member.trainingSessions, 13);

  const today = validation.startOfUtcDay(new Date());
  const attendanceSession = await prisma.session.create({
    data: {
      classId: classRow.id,
      date: today,
      startTime: "18:00",
      endTime: "19:00",
      capacity: 5,
      status: "SCHEDULED",
    },
    select: { id: true },
  });
  sessionIds.push(attendanceSession.id);
  const qr = await attendanceApi.createAttendanceQr(created.id, {
    sessionId: attendanceSession.id,
  });
  await verificationApi.decideQr(qr.qr.token, { decision: "APPROVED" }, testAdmin.id);
  assert.equal(
    (await prisma.member.findUnique({ where: { id: created.id } }))?.trainingSessions,
    12,
  );
  await verificationApi.decideQr(qr.qr.token, { decision: "APPROVED" }, testAdmin.id);
  assert.equal(
    (await prisma.member.findUnique({ where: { id: created.id } }))?.trainingSessions,
    12,
  );

  const leaveSession = await prisma.session.create({
    data: {
      classId: classRow.id,
      date: today,
      startTime: "19:00",
      endTime: "20:00",
      capacity: 5,
      status: "SCHEDULED",
    },
    select: { id: true },
  });
  sessionIds.push(leaveSession.id);
  const leave = await requestsApi.createLeaveRequest(created.id, {
    sessionId: leaveSession.id,
    reason: "Sakit demam",
  });
  await requestsApi.decideLeaveRequest(testAdmin.id, leave.leaveRequest.id, {
    decision: "APPROVED",
  });
  assert.equal(
    (await prisma.member.findUnique({ where: { id: created.id } }))?.trainingSessions,
    12,
  );
});
