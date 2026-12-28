import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import "dotenv/config";

const apiHref = (file: string) => new URL(`./${file}`, import.meta.url).href;
const { prisma } = await import(new URL("../db/prisma.ts", import.meta.url).href);
const dashboardApi = await import(apiHref("dashboard.ts"));
const financeApi = await import(apiHref("finance.ts"));
const attendanceApi = await import(apiHref("attendance.ts"));
const verificationApi = await import(apiHref("verification.ts"));
const publicApi = await import(apiHref("public.ts"));
const membersApi = await import(apiHref("members.ts"));
const validation = await import(apiHref("validation.ts"));
const { hashPassword } = await import(
  new URL("../auth/password.ts", import.meta.url).href
);
const { NextRequest } = await import("next/server");
const { GET: dashboardGet } = await import(
  new URL("../../app/api/admin/dashboard/route.ts", import.meta.url).href
);

const testStartedAt = new Date();
const testAdmin = await prisma.user.findFirst({
  where: { role: "SUPER_ADMIN", status: "ACTIVE" },
});
if (!testAdmin) throw new Error("Super Admin di database tidak ditemukan untuk test.");

const classIds: string[] = [];
const memberIds: string[] = [];
const accountUserIds: string[] = [];
const tempAdminIds: string[] = [];
const sessionIds: string[] = [];
const visitIds: string[] = [];
const transactionIds: string[] = [];
const expenseIds: string[] = [];
let counter = 0;

function unique(prefix: string) {
  counter += 1;
  return `${prefix}-${randomUUID().slice(0, 6)}-${counter}`;
}

async function createTempClass(jenis: string) {
  const created = await prisma.class.create({
    data: { jenis, status: "ACTIVE" },
    select: { id: true, jenis: true },
  });
  classIds.push(created.id);
  return created;
}

async function createApprovedMember(classId: string, options: { active?: boolean } = {}) {
  const suffix = unique("member").toLowerCase();
  const email = `${suffix}@example.test`;
  const now = validation.startOfUtcDay(new Date());
  const period = validation.membershipPeriod(now, 1);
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
      ...(options.active === false
        ? {}
        : {
            memberships: {
              create: { startDate: period.startDate, endDate: period.endDate, status: "ACTIVE" },
            },
          }),
    },
    select: { id: true, name: true },
  });
  memberIds.push(member.id);
  accountUserIds.push(userId);
  return { ...member, email };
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
    await prisma.attendance.deleteMany({ where: { id: { in: attendanceIds } } });
  }
  if (visitIds.length > 0) {
    await prisma.qrToken.deleteMany({ where: { type: "VISIT", referenceId: { in: visitIds } } });
    await prisma.transaction.deleteMany({
      where: { type: "VISIT", referenceId: { in: visitIds } },
    });
    await prisma.visit.deleteMany({ where: { id: { in: visitIds } } });
  }
  if (transactionIds.length > 0) {
    await prisma.transaction.deleteMany({ where: { id: { in: transactionIds } } });
  }
  if (expenseIds.length > 0) {
    await prisma.expense.deleteMany({ where: { id: { in: expenseIds } } });
  }
  if (memberIds.length > 0) {
    await prisma.notification.deleteMany({ where: { memberId: { in: memberIds } } });
    await prisma.renewal.deleteMany({ where: { memberId: { in: memberIds } } });
    await prisma.privateTraining.deleteMany({ where: { memberId: { in: memberIds } } });
    await prisma.membership.deleteMany({ where: { memberId: { in: memberIds } } });
    await prisma.member.deleteMany({ where: { id: { in: memberIds } } });
  }
  if (tempAdminIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: tempAdminIds } } });
  }
  if (sessionIds.length > 0) {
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
        { actorId: { in: [...memberIds, ...accountUserIds, ...tempAdminIds] } },
      ],
    },
  });
  await prisma.$disconnect();
});

test("total dashboard cocok dengan data mentah dan berubah sesuai data baru", async () => {
  const now = new Date();
  const today = validation.startOfUtcDay(now);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));

  const before = await dashboardApi.getAdminDashboard(now);

  const classRow = await createTempClass(`Test Boxing ${unique("Class")}`);
  const member = await createApprovedMember(classRow.id);
  const session = await prisma.session.create({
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
  sessionIds.push(session.id);

  const qr = await attendanceApi.createAttendanceQr(member.id, { sessionId: session.id }, now);
  await verificationApi.decideQr(qr.qr.token, { decision: "APPROVED" }, testAdmin.id, now);

  const visit = await publicApi.createVisitAndQr(
    {
      name: "Visitor Dashboard Test",
      contact: "081200011122",
      birthDate: "1990-01-01",
      gender: "laki-laki",
      classId: classRow.id,
      category: "umum",
    },
    now,
  );
  visitIds.push(visit.visit.id);
  await verificationApi.decideQr(
    visit.qr.token,
    { decision: "APPROVED" },
    testAdmin.id,
    now,
  );

  const manualTx = await financeApi.createManualTransaction(testAdmin.id, {
    type: "MEMBERSHIP",
    amount: 123456,
    note: unique("Manual Dashboard"),
  });
  transactionIds.push(manualTx.id);

  const expense = await financeApi.createExpense(testAdmin.id, {
    date: today.toISOString().slice(0, 10),
    category: "Lainnya",
    description: unique("Pengeluaran Dashboard"),
    amount: 54321,
  });
  expenseIds.push(expense.id);

  const [transactionAudit, expenseAudit] = await Promise.all([
    prisma.auditLog.count({
      where: { activity: "TRANSACTION_CREATED", object: `transaction:${manualTx.id}` },
    }),
    prisma.auditLog.count({
      where: { activity: "EXPENSE_CREATED", object: `expense:${expense.id}` },
    }),
  ]);
  assert.equal(transactionAudit, 1);
  assert.equal(expenseAudit, 1);

  const pendingMember = await membersApi.createMemberByAdmin(testAdmin.id, {
    name: "Pending Dashboard Test",
    email: `${unique("pending").toLowerCase()}@example.test`,
    phone: "081233344455",
    birthDate: "1999-09-09",
    gender: "perempuan",
    category: "umum",
    classId: classRow.id,
    password: "password123",
  });
  memberIds.push(pendingMember.id);

  const afterData = await dashboardApi.getAdminDashboard(now);
  const kpi = (data: typeof afterData, id: string) =>
    data.kpis.find((item: { id: string }) => item.id === id);
  const source = (data: typeof afterData, id: string) =>
    data.incomeSources.find((item: { id: string }) => item.id === id);

  assert.equal(kpi(afterData, "active-members").value - kpi(before, "active-members").value, 1);
  assert.equal(kpi(afterData, "attendance").value - kpi(before, "attendance").value, 2);
  assert.equal(kpi(afterData, "income").value - kpi(before, "income").value, 123456 + 40000);
  assert.equal(kpi(afterData, "expense").value - kpi(before, "expense").value, 54321);

  assert.equal(
    source(afterData, "membership-general").amount - source(before, "membership-general").amount,
    123456,
  );
  assert.equal(
    source(afterData, "membership-student").amount - source(before, "membership-student").amount,
    0,
  );
  assert.equal(source(afterData, "visit-general").amount - source(before, "visit-general").amount, 40000);

  const queue = (data: typeof afterData, id: string) =>
    data.verificationQueue.find((item: { id: string }) => item.id === id);
  assert.equal(
    queue(afterData, "registration").count - queue(before, "registration").count,
    1,
  );

  // Cocokkan KPI dengan query mentah database.
  const rawActiveMembers = await prisma.member.count({
    where: {
      status: "APPROVED",
      memberships: {
        some: { status: "ACTIVE", startDate: { lte: today }, endDate: { gte: today } },
      },
    },
  });
  const rawAttendance = await prisma.attendance.count({
    where: {
      status: "APPROVED",
      session: { date: { gte: monthStart, lt: monthEnd } },
    },
  });
  const rawVisits = await prisma.visit.count({
    where: { status: "APPROVED", createdAt: { gte: monthStart, lt: monthEnd } },
  });
  const rawIncome = await prisma.transaction.aggregate({
    where: { status: "PAID", confirmedAt: { gte: monthStart, lt: monthEnd } },
    _sum: { amount: true },
  });
  const rawExpense = await prisma.expense.aggregate({
    where: { date: { gte: monthStart, lt: monthEnd } },
    _sum: { amount: true },
  });

  assert.equal(kpi(afterData, "active-members").value, rawActiveMembers);
  assert.equal(kpi(afterData, "attendance").value, rawAttendance + rawVisits);
  assert.equal(kpi(afterData, "income").value, Number(rawIncome._sum.amount ?? 0));
  assert.equal(kpi(afterData, "expense").value, Number(rawExpense._sum.amount ?? 0));

  const rawSources = afterData.incomeSources.reduce(
    (sum: number, item: { amount: number }) => sum + item.amount,
    0,
  );
  assert.equal(rawSources, Number(rawIncome._sum.amount ?? 0));

  const classes = await prisma.class.findMany({ select: { id: true, jenis: true } });
  const boxingIds = classes
    .filter((c: { id: string; jenis: string }) => c.jenis.toLowerCase().includes("boxing"))
    .map((c: { id: string }) => c.id);
  const muayThaiIds = classes
    .filter((c: { id: string; jenis: string }) => {
      const j = c.jenis.toLowerCase();
      return j.includes("muay") || j.includes("thai");
    })
    .map((c: { id: string }) => c.id);

  const rawActiveBoxing = await prisma.member.count({
    where: {
      status: "APPROVED",
      classId: { in: boxingIds },
      memberships: {
        some: { status: "ACTIVE", startDate: { lte: today }, endDate: { gte: today } },
      },
    },
  });
  const rawActiveMuayThai = await prisma.member.count({
    where: {
      status: "APPROVED",
      classId: { in: muayThaiIds },
      memberships: {
        some: { status: "ACTIVE", startDate: { lte: today }, endDate: { gte: today } },
      },
    },
  });
  const boxingVisit = await prisma.visit.count({
    where: {
      status: "APPROVED",
      classId: { in: boxingIds },
      createdAt: { gte: monthStart, lt: monthEnd },
    },
  });
  const muayVisit = await prisma.visit.count({
    where: {
      status: "APPROVED",
      classId: { in: muayThaiIds },
      createdAt: { gte: monthStart, lt: monthEnd },
    },
  });

  assert.equal(
    kpi(afterData, "active-members").detail,
    `Boxing ${rawActiveBoxing} · Muay Thai ${rawActiveMuayThai}`,
  );
  assert.equal(
    kpi(afterData, "attendance").detail,
    `Member ${rawAttendance} · Visit ${rawVisits}`,
  );
  assert.ok(boxingVisit >= 1);
  assert.ok(muayVisit >= 0);
});

test("koreksi absensi idempoten dan tercatat di audit log", async () => {
  const classRow = await createTempClass(`Test Muay ${unique("Class")}`);
  const member = await createApprovedMember(classRow.id);
  await prisma.member.update({ where: { id: member.id }, data: { trainingSessions: 2 } });
  const today = validation.startOfUtcDay(new Date());
  const session = await prisma.session.create({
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
  sessionIds.push(session.id);

  const qr = await attendanceApi.createAttendanceQr(member.id, { sessionId: session.id });
  const first = await attendanceApi.correctAttendance(testAdmin.id, qr.attendanceId, {
    decision: "APPROVED",
    reason: "Member hadir sesuai daftar hadir",
  });
  assert.equal(first.idempotent, false);
  assert.equal(first.attendance.status, "APPROVED");
  assert.equal(
    (await prisma.member.findUnique({ where: { id: member.id } }))?.trainingSessions,
    1,
  );

  const second = await attendanceApi.correctAttendance(testAdmin.id, qr.attendanceId, {
    decision: "APPROVED",
    reason: "Member hadir sesuai daftar hadir",
  });
  assert.equal(second.idempotent, true);
  assert.equal(
    (await prisma.member.findUnique({ where: { id: member.id } }))?.trainingSessions,
    1,
  );

  const auditCount = await prisma.auditLog.count({
    where: {
      activity: "ATTENDANCE_CORRECTED_APPROVED",
      object: `attendance:${qr.attendanceId}`,
    },
  });
  assert.equal(auditCount, 1);

  const rejected = await attendanceApi.correctAttendance(testAdmin.id, qr.attendanceId, {
    decision: "REJECTED",
    reason: "Salah input kehadiran",
  });
  assert.equal(rejected.idempotent, false);
  assert.equal(rejected.attendance.status, "REJECTED");
  assert.equal(
    (await prisma.member.findUnique({ where: { id: member.id } }))?.trainingSessions,
    1,
  );

  const rejectedAgain = await attendanceApi.correctAttendance(testAdmin.id, qr.attendanceId, {
    decision: "REJECTED",
    reason: "Salah input kehadiran",
  });
  assert.equal(rejectedAgain.idempotent, true);
  assert.equal(
    (await prisma.member.findUnique({ where: { id: member.id } }))?.trainingSessions,
    1,
  );
  const auditRejected = await prisma.auditLog.count({
    where: {
      activity: "ATTENDANCE_CORRECTED_REJECTED",
      object: `attendance:${qr.attendanceId}`,
    },
  });
  assert.equal(auditRejected, 1);
});

test("route dashboard Admin menolak tanpa sesi dan Member, menerima Super Admin", async () => {
  const previousSecret = process.env.BETTER_AUTH_SECRET;
  const secret = "test-better-auth-secret-yang-panjangnya-lebih-dari-32-karakter";
  process.env.BETTER_AUTH_SECRET = secret;
  try {
    const noSession = await dashboardGet(
      new NextRequest("http://localhost/api/admin/dashboard"),
    );
    assert.equal(noSession.status, 401);

    const classRow = await createTempClass(`Test Guard ${unique("Class")}`);
    const member = await createApprovedMember(classRow.id);
    const { POST: loginPost } = await import(
      new URL("../../app/api/auth/login/route.ts", import.meta.url).href
    );
    const login = async (identifier: string, password: string) => {
      const response = await loginPost(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ identifier, password }),
        }),
      );
      return { response, cookie: response.headers.get("set-cookie")?.split(";")[0] ?? "" };
    };

    const memberLogin = await login(member.email, "password123");
    assert.equal(memberLogin.response.status, 200);
    assert.ok(memberLogin.cookie);
    const memberResponse = await dashboardGet(
      new NextRequest("http://localhost/api/admin/dashboard", {
        headers: { cookie: memberLogin.cookie },
      }),
    );
    assert.equal(memberResponse.status, 403);

    const suffix = unique("superadmin").toLowerCase();
    const adminEmail = `${suffix}@example.test`;
    const adminPassword = "admin-password-123";
    const adminId = randomUUID();
    await prisma.user.create({
      data: {
        id: adminId,
        name: "Test Super Admin",
        email: adminEmail,
        username: suffix,
        displayUsername: suffix,
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        accounts: {
          create: {
            accountId: adminId,
            providerId: "credential",
            password: await hashPassword(adminPassword),
          },
        },
      },
    });
    tempAdminIds.push(adminId);
    const adminLogin = await login(adminEmail, adminPassword);
    assert.equal(adminLogin.response.status, 200);
    assert.ok(adminLogin.cookie);

    const adminResponse = await dashboardGet(
      new NextRequest("http://localhost/api/admin/dashboard", {
        headers: { cookie: adminLogin.cookie },
      }),
    );
    assert.equal(adminResponse.status, 200);
    const payload = await adminResponse.json();
    assert.ok(Array.isArray(payload.data.kpis));

    const invalidResponse = await dashboardGet(
      new NextRequest("http://localhost/api/admin/dashboard", {
        headers: { cookie: "fcc.session_token=tidak-valid" },
      }),
    );
    assert.equal(invalidResponse.status, 401);
  } finally {
    if (previousSecret === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = previousSecret;
  }
});

test("login akun Member Pending diarahkan ke stepper tanpa sesi", async () => {
  const previousSecret = process.env.BETTER_AUTH_SECRET;
  process.env.BETTER_AUTH_SECRET =
    "test-better-auth-secret-yang-panjangnya-lebih-dari-32-karakter";
  try {
    const classRow = await prisma.class.findFirst({
      where: { status: "ACTIVE" },
      select: { id: true },
    });
    assert.ok(classRow);
    const email = `${unique("pending-login").toLowerCase()}@example.test`;
    const pending = await publicApi.registerMember({
      name: "Pending Login Test",
      email,
      phone: "081234567893",
      birthDate: "2000-01-01",
      gender: "laki-laki",
      category: "umum",
      classId: classRow.id,
      password: "password123",
      passwordConfirm: "password123",
    });
    memberIds.push(pending.id);

    const { POST: loginPost } = await import(
      new URL("../../app/api/auth/login/route.ts", import.meta.url).href
    );
    const response = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identifier: email, password: "password123" }),
      }),
    );
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("set-cookie"), null);
    const payload = await response.json();
    assert.equal(payload.code, "PENDING_VERIFICATION");
    assert.equal(payload.redirectTo, `/login/register/status/${pending.id}`);

    const wrongPassword = await loginPost(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identifier: email, password: "salah-password" }),
      }),
    );
    assert.equal(wrongPassword.status, 401);
  } finally {
    if (previousSecret === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = previousSecret;
  }
});

test("Admin memperpanjang membership dan mengatur sesi latihan member", async () => {
  const classRow = await createTempClass(`Test Extend ${unique("Class")}`);
  const member = await createApprovedMember(classRow.id);
  const previous = await prisma.membership.findFirst({
    where: { memberId: member.id },
    orderBy: { endDate: "desc" },
  });
  assert.ok(previous);

  const now = new Date();
  const result = await membersApi.extendMemberMembership(
    testAdmin.id,
    member.id,
    { packageMonths: 3 },
    now,
  );
  transactionIds.push(result.transaction.id);
  const expectedStart = validation.addDays(validation.startOfUtcDay(previous.endDate), 1);
  const expectedPeriod = validation.membershipPeriod(expectedStart, 3);
  assert.equal(
    validation.parseDateOnlyValue(result.membership.startDate),
    validation.parseDateOnlyValue(expectedPeriod.startDate),
  );
  assert.equal(
    validation.parseDateOnlyValue(result.membership.endDate),
    validation.parseDateOnlyValue(expectedPeriod.endDate),
  );
  assert.equal(result.transaction.status, "PAID");
  assert.equal(result.transaction.amount, 1050000);
  assert.equal(result.member.trainingSessions, 39);

  const extendAudit = await prisma.auditLog.count({
    where: { activity: "MEMBER_MEMBERSHIP_EXTENDED", object: `member:${member.id}` },
  });
  assert.equal(extendAudit, 1);

  const plus = await membersApi.adjustMemberTrainingSessions(testAdmin.id, member.id, { delta: 2 });
  assert.equal(plus.trainingSessions, 41);
  const minus = await membersApi.adjustMemberTrainingSessions(testAdmin.id, member.id, { delta: -1 });
  assert.equal(minus.trainingSessions, 40);
  await assert.rejects(
    membersApi.adjustMemberTrainingSessions(testAdmin.id, member.id, { delta: -41 }),
    (error: unknown) => (error as { status?: number }).status === 409,
  );
  const sessionAudit = await prisma.auditLog.count({
    where: { activity: "MEMBER_TRAINING_SESSIONS_ADJUSTED", object: `member:${member.id}` },
  });
  assert.equal(sessionAudit, 2);
});
