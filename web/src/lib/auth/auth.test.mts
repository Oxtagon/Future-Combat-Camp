import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import "dotenv/config";

Object.assign(process.env, {
  NODE_ENV: "production",
  BETTER_AUTH_SECRET:
    "test-better-auth-secret-yang-panjangnya-lebih-dari-32-karakter",
  BETTER_AUTH_URL: "http://localhost:3000",
});

const authHref = (file: string) => new URL(`./${file}`, import.meta.url).href;
const appHref = (file: string) =>
  new URL(`../../app/api/${file}`, import.meta.url).href;

const { prisma } = await import(
  new URL("../db/prisma.ts", import.meta.url).href
);
const { hashPassword } = await import(authHref("password.ts"));
const publicApi = await import(new URL("../api/public.ts", import.meta.url).href);
const { POST: loginPost } = await import(appHref("auth/login/route.ts"));
const { GET: sessionGet } = await import(appHref("auth/session/route.ts"));
const { POST: adminLogout } = await import(
  appHref("auth/admin/logout/route.ts")
);
const { POST: memberLogout } = await import(
  appHref("auth/member/logout/route.ts")
);
const authCatchAll = await import(
  new URL("../../app/api/auth/[...all]/route.ts", import.meta.url).href
);
const { GET: dashboardGet } = await import(
  appHref("admin/dashboard/route.ts")
);
const { GET: auditLogsGet } = await import(
  appHref("admin/audit-logs/route.ts")
);
const { GET: memberMeGet } = await import(appHref("member/me/route.ts"));
const { proxy } = await import(
  new URL("../../proxy.ts", import.meta.url).href
);
const { NextRequest } = await import("next/server");

const startedAt = new Date();
const userIds: string[] = [];
const memberIds: string[] = [];
let counter = 0;

function unique(prefix: string): string {
  counter += 1;
  return `${prefix}-${randomUUID().slice(0, 6)}-${counter}`.toLowerCase();
}

function createLegacyHash(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64);
  return `scrypt:${salt.toString("base64url")}:${derived.toString("base64url")}`;
}

function getSetCookies(response: Response): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  return typeof headers.getSetCookie === "function"
    ? headers.getSetCookie()
    : [headers.get("set-cookie")].filter((value): value is string =>
        Boolean(value),
      );
}

function toCookieHeader(response: Response): string {
  return getSetCookies(response)
    .map((cookie) => cookie.split(";")[0])
    .filter(Boolean)
    .join("; ");
}

function expectSecureSessionCookie(response: Response): string {
  const cookies = getSetCookies(response);
  const session =
    cookies.find((cookie) => /session_token=/i.test(cookie)) ?? cookies[0];
  assert.ok(session, "Better Auth harus mengirim Set-Cookie sesi");
  assert.match(session, /HttpOnly/i);
  assert.match(session, /SameSite=Lax/i);
  assert.match(session, /Path=\//i);
  assert.match(session, /Secure/i);
  assert.match(session, /Max-Age=28800/i);
  return toCookieHeader(response);
}

async function createAdminFixture(
  options: {
    role?: "ADMIN" | "SUPER_ADMIN";
    status?: "ACTIVE" | "INACTIVE";
    legacy?: boolean;
    emailOnly?: boolean;
  } = {},
) {
  const suffix = unique("admin");
  const email = `${suffix}@example.test`;
  const username = options.emailOnly ? null : suffix;
  const password = "Rahasia-123!";
  const storedHash = options.legacy
    ? createLegacyHash(password)
    : await hashPassword(password);
  const userId = randomUUID();

  await prisma.user.create({
    data: {
      id: userId,
      name: `Test ${options.role ?? "ADMIN"}`,
      email,
      username,
      displayUsername: username,
      role: options.role ?? "ADMIN",
      status: options.status ?? "ACTIVE",
      accounts: {
        create: {
          accountId: userId,
          providerId: "credential",
          password: storedHash,
        },
      },
    },
  });
  userIds.push(userId);
  return { userId, email, username: suffix, password, storedHash };
}

async function createMemberFixture(
  options: {
    status?: "APPROVED" | "PENDING" | "REJECTED";
    emailOnly?: boolean;
  } = {},
) {
  const classRow = await prisma.class.findFirst({
    where: { status: "ACTIVE" },
    select: { id: true },
  });
  assert.ok(classRow, "Kelas aktif seed harus tersedia");

  const suffix = unique("member");
  const email = `${suffix}@example.test`;
  const username = options.emailOnly ? null : suffix;
  const password = "Rahasia-123!";
  const storedHash = await hashPassword(password);
  const userId = randomUUID();
  const memberId = randomUUID();
  const status = options.status ?? "APPROVED";

  await prisma.member.create({
    data: {
      id: memberId,
      name: `Test ${suffix}`,
      email,
      phone: "081234567890",
      birthDate: new Date("2000-01-01T00:00:00.000Z"),
      gender: "laki-laki",
      category: "UMUM",
      classId: classRow.id,
      status,
      account: {
        create: {
          id: userId,
          name: `Test ${suffix}`,
          email,
          username,
          displayUsername: username,
          role: "MEMBER",
          status,
          accounts: {
            create: {
              accountId: userId,
              providerId: "credential",
              password: storedHash,
            },
          },
        },
      },
    },
  });
  userIds.push(userId);
  memberIds.push(memberId);
  return { userId, memberId, email, username: suffix, password, storedHash };
}

async function login(identifier: string, password: string) {
  const response = await loginPost(
    new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ identifier, password }),
    }),
  );
  const body = await response.json();
  return { response, body };
}

function requestWithCookie(url: string, cookie: string) {
  return new NextRequest(url, {
    headers: { cookie, origin: "http://localhost:3000" },
  });
}

async function logout(kind: "admin" | "member", cookie: string) {
  const handler = kind === "admin" ? adminLogout : memberLogout;
  return handler(
    new NextRequest(`http://localhost:3000/api/auth/${kind}/logout`, {
      method: "POST",
      headers: { cookie, origin: "http://localhost:3000" },
    }),
  );
}

after(async () => {
  if (memberIds.length > 0) {
    await prisma.member.deleteMany({ where: { id: { in: memberIds } } });
  }
  if (userIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
  await prisma.auditLog.deleteMany({
    where: {
      createdAt: { gte: startedAt },
      OR: [{ actorId: { in: userIds } }, { actorId: "public" }],
    },
  });
  await prisma.$disconnect();
});

test("Super Admin login email/username lewat Better Auth, cookie aman, logout menghapus sesi", async () => {
  const fixture = await createAdminFixture({ role: "SUPER_ADMIN" });

  const byEmail = await login(fixture.email, fixture.password);
  assert.equal(byEmail.response.status, 200);
  assert.deepEqual(byEmail.body, {
    ok: true,
    role: "Super Admin",
    redirectTo: "/dashboard",
  });
  const cookie = expectSecureSessionCookie(byEmail.response);
  assert.ok(cookie);

  const stored = await prisma.account.findFirst({
    where: { userId: fixture.userId, providerId: "credential" },
    select: { password: true, accountId: true },
  });
  assert.equal(stored?.accountId, fixture.userId);
  assert.match(stored?.password ?? "", /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.notEqual(stored?.password, fixture.password);

  const sessionResponse = await sessionGet(
    new NextRequest("http://localhost:3000/api/auth/session?kind=admin", {
      headers: { cookie },
    }),
  );
  assert.equal(sessionResponse.status, 200);
  const sessionBody = await sessionResponse.json();
  assert.equal(sessionBody.authenticated, true);
  assert.equal(sessionBody.account.role, "Super Admin");
  assert.equal(sessionBody.account.kind, "admin");
  assert.equal(JSON.stringify(sessionBody).includes(fixture.password), false);
  assert.equal(
    JSON.stringify(sessionBody).includes(stored?.password ?? "tidak-ada"),
    false,
  );

  const dashboardResponse = await dashboardGet(
    requestWithCookie("http://localhost:3000/api/admin/dashboard", cookie),
  );
  assert.equal(dashboardResponse.status, 200);

  const loginAudit = await prisma.auditLog.findFirst({
    where: { actorId: fixture.userId, activity: "ADMIN_LOGIN" },
    orderBy: { createdAt: "desc" },
  });
  assert.ok(loginAudit);
  const auditText = JSON.stringify({
    object: loginAudit.object,
    before: loginAudit.before,
    after: loginAudit.after,
  });
  assert.equal(auditText.includes(fixture.password), false);
  assert.equal(auditText.includes(stored?.password ?? "tidak-ada"), false);

  const logoutResponse = await logout("admin", cookie);
  assert.equal(logoutResponse.status, 200);
  assert.ok(getSetCookies(logoutResponse).length > 0);
  assert.equal(
    await prisma.authSession.count({ where: { userId: fixture.userId } }),
    0,
  );
  const afterLogout = await sessionGet(
    new NextRequest("http://localhost:3000/api/auth/session", {
      headers: { cookie },
    }),
  );
  assert.equal(afterLogout.status, 401);
  assert.equal(
    await prisma.auditLog.count({
      where: { actorId: fixture.userId, activity: "ADMIN_LOGOUT" },
    }),
    1,
  );

  const byUsername = await login(fixture.username, fixture.password);
  assert.equal(byUsername.response.status, 200);
  assert.equal(byUsername.body.role, "Super Admin");
  expectSecureSessionCookie(byUsername.response);

  const emailOnly = await createAdminFixture({
    role: "SUPER_ADMIN",
    emailOnly: true,
  });
  const emailOnlyLogin = await login(emailOnly.email, emailOnly.password);
  assert.equal(emailOnlyLogin.response.status, 200);
  assert.equal(emailOnlyLogin.body.role, "Super Admin");
  expectSecureSessionCookie(emailOnlyLogin.response);
});

test("Member aktif login email/username, hanya data sendiri, logout dan guard halaman", async () => {
  const member = await createMemberFixture();
  const other = await createMemberFixture({ emailOnly: true });

  const byEmail = await login(member.email, member.password);
  assert.equal(byEmail.response.status, 200);
  assert.deepEqual(byEmail.body, {
    ok: true,
    role: "Member",
    redirectTo: "/user",
  });
  const cookie = expectSecureSessionCookie(byEmail.response);

  const me = await memberMeGet(
    requestWithCookie("http://localhost:3000/api/member/me", cookie),
  );
  assert.equal(me.status, 200);
  const meBody = await me.json();
  assert.equal(meBody.data.id, member.memberId);
  assert.notEqual(meBody.data.id, other.memberId);
  assert.equal(JSON.stringify(meBody).includes(member.password), false);

  for (const url of [
    "http://localhost:3000/api/admin/dashboard",
    "http://localhost:3000/api/admin/audit-logs",
  ]) {
    const denied = await (url.includes("audit")
      ? auditLogsGet(requestWithCookie(url, cookie))
      : dashboardGet(requestWithCookie(url, cookie)));
    assert.equal(denied.status, 403);
  }

  const guard = async (path: string, cookieValue?: string) => {
    const response = await proxy(
      new NextRequest(`http://localhost:3000${path}`, {
        headers: cookieValue ? { cookie: cookieValue } : {},
      }),
    );
    const location = response.headers.get("location");
    return {
      status: response.status,
      location: location ? new URL(location).pathname : null,
    };
  };

  assert.deepEqual(await guard("/dashboard"), {
    status: 307,
    location: "/login/member",
  });
  assert.deepEqual(await guard("/dashboard", cookie), {
    status: 307,
    location: "/login/member",
  });
  assert.equal((await guard("/user", cookie)).status, 200);

  const logoutResponse = await logout("member", cookie);
  assert.equal(logoutResponse.status, 200);
  assert.equal(
    await prisma.authSession.count({ where: { userId: member.userId } }),
    0,
  );
  const afterLogout = await memberMeGet(
    requestWithCookie("http://localhost:3000/api/member/me", cookie),
  );
  assert.equal(afterLogout.status, 401);
  assert.equal(
    await prisma.auditLog.count({
      where: { actorId: member.userId, activity: "MEMBER_LOGOUT" },
    }),
    1,
  );

  const byUsername = await login(member.username, member.password);
  assert.equal(byUsername.response.status, 200);
  assert.equal(byUsername.body.role, "Member");
  expectSecureSessionCookie(byUsername.response);

  const otherLogin = await login(other.email, other.password);
  assert.equal(otherLogin.response.status, 200);
  assert.equal(otherLogin.body.role, "Member");
  expectSecureSessionCookie(otherLogin.response);
});

test("akun Pending diarahkan ke stepper tanpa sesi; ditolak, nonaktif, dan sesi palsu 401", async () => {
  const classRow = await prisma.class.findFirst({
    where: { status: "ACTIVE" },
    select: { id: true },
  });
  assert.ok(classRow);
  const email = `${unique("pending")}@example.test`;
  const password = "Rahasia-123!";
  const pending = await publicApi.registerMember({
    name: "Pending Auth Test",
    email,
    phone: "081234567893",
    birthDate: "2000-01-01",
    gender: "laki-laki",
    category: "pelajar",
    classId: classRow.id,
    password,
    passwordConfirm: password,
  });
  memberIds.push(pending.id);
  const pendingUser = await prisma.user.findUnique({
    where: { memberId: pending.id },
    select: { id: true, email: true, username: true },
  });
  assert.ok(pendingUser);
  userIds.push(pendingUser.id);

  const pendingLogin = await login(email, password);
  assert.equal(pendingLogin.response.status, 403);
  assert.equal(getSetCookies(pendingLogin.response).length, 0);
  assert.equal(pendingLogin.body.code, "PENDING_VERIFICATION");
  assert.equal(
    pendingLogin.body.redirectTo,
    `/login/register/status/${pending.id}`,
  );
  assert.equal(
    await prisma.authSession.count({ where: { userId: pendingUser.id } }),
    0,
  );

  const pendingWrong = await login(email, "kata-sandi-salah");
  assert.equal(pendingWrong.response.status, 401);
  assert.equal(getSetCookies(pendingWrong.response).length, 0);

  const nativePending = await authCatchAll.POST(
    new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ email, password }),
    }),
  );
  assert.ok(nativePending.status >= 400);
  assert.equal(getSetCookies(nativePending).length, 0);
  assert.equal(
    await prisma.authSession.count({ where: { userId: pendingUser.id } }),
    0,
  );

  const rejected = await createMemberFixture({ status: "REJECTED" });
  const rejectedLogin = await login(rejected.email, rejected.password);
  assert.equal(rejectedLogin.response.status, 401);
  assert.equal(getSetCookies(rejectedLogin.response).length, 0);

  const nativeRejected = await authCatchAll.POST(
    new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ email: rejected.email, password: rejected.password }),
    }),
  );
  assert.ok(nativeRejected.status >= 400);
  assert.equal(getSetCookies(nativeRejected).length, 0);
  assert.equal(
    await prisma.authSession.count({ where: { userId: rejected.userId } }),
    0,
  );

  const inactive = await createAdminFixture({ status: "INACTIVE" });
  const inactiveLogin = await login(inactive.email, inactive.password);
  assert.equal(inactiveLogin.response.status, 401);
  assert.equal(getSetCookies(inactiveLogin.response).length, 0);
  assert.equal(
    await prisma.authSession.count({ where: { userId: inactive.userId } }),
    0,
  );

  const invalidSession = await sessionGet(
    new NextRequest("http://localhost:3000/api/auth/session", {
      headers: { cookie: "fcc.session_token=token-palsu" },
    }),
  );
  assert.equal(invalidSession.status, 401);
  assert.equal(
    (
      await dashboardGet(
        requestWithCookie(
          "http://localhost:3000/api/admin/dashboard",
          "fcc.session_token=token-palsu",
        ),
      )
    ).status,
    401,
  );

  const blockedSignUpEmail = `${unique("signup")}@example.test`;
  const signUp = await authCatchAll.POST(
    new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({
        email: blockedSignUpEmail,
        password,
        name: "Tidak Boleh Daftar",
      }),
    }),
  );
  assert.ok(signUp.status >= 400);
  assert.equal(getSetCookies(signUp).length, 0);
  assert.equal(
    await prisma.user.count({ where: { email: blockedSignUpEmail } }),
    0,
  );
});

test("guard role: Admin ditolak di route Super Admin dan route Member, Super Admin diterima", async () => {
  const admin = await createAdminFixture({ role: "ADMIN" });
  const superAdmin = await createAdminFixture({ role: "SUPER_ADMIN" });

  const adminLogin = await login(admin.email, admin.password);
  assert.equal(adminLogin.response.status, 200);
  const adminCookie = expectSecureSessionCookie(adminLogin.response);

  const superLogin = await login(superAdmin.email, superAdmin.password);
  assert.equal(superLogin.response.status, 200);
  const superCookie = expectSecureSessionCookie(superLogin.response);

  const auditForAdmin = await auditLogsGet(
    requestWithCookie(
      "http://localhost:3000/api/admin/audit-logs",
      adminCookie,
    ),
  );
  assert.equal(auditForAdmin.status, 403);
  assert.equal(
    (await auditForAdmin.json()).error,
    "Akses hanya untuk Super Admin.",
  );

  const adminToMember = await memberMeGet(
    requestWithCookie("http://localhost:3000/api/member/me", adminCookie),
  );
  assert.equal(adminToMember.status, 403);

  const auditForSuper = await auditLogsGet(
    requestWithCookie(
      "http://localhost:3000/api/admin/audit-logs",
      superCookie,
    ),
  );
  assert.equal(auditForSuper.status, 200);
  assert.ok(Array.isArray((await auditForSuper.json()).data));

  const auditAnonymous = await auditLogsGet(
    new NextRequest("http://localhost:3000/api/admin/audit-logs"),
  );
  assert.equal(auditAnonymous.status, 401);

  const adminDashboard = await dashboardGet(
    requestWithCookie(
      "http://localhost:3000/api/admin/dashboard",
      adminCookie,
    ),
  );
  assert.equal(adminDashboard.status, 200);

  const adminResponse = await proxy(
    new NextRequest("http://localhost:3000/dashboard", {
      headers: { cookie: adminCookie },
    }),
  );
  assert.equal(adminResponse.status, 200);

  const adminToUser = await proxy(
    new NextRequest("http://localhost:3000/user", {
      headers: { cookie: adminCookie },
    }),
  );
  assert.equal(adminToUser.status, 307);
  assert.equal(
    new URL(adminToUser.headers.get("location") ?? "").pathname,
    "/dashboard",
  );
});

test("hash scrypt lama berhasil login dan di-hash ulang ke format Better Auth", async () => {
  const fixture = await createAdminFixture({
    role: "ADMIN",
    legacy: true,
  });

  const wrong = await login(fixture.email, "kata-sandi-salah");
  assert.equal(wrong.response.status, 401);
  const unchanged = await prisma.account.findFirst({
    where: { userId: fixture.userId, providerId: "credential" },
    select: { password: true },
  });
  assert.equal(unchanged?.password, fixture.storedHash);
  assert.match(unchanged?.password ?? "", /^scrypt:/);

  const success = await login(fixture.email, fixture.password);
  assert.equal(success.response.status, 200);
  expectSecureSessionCookie(success.response);

  const rehashed = await prisma.account.findFirst({
    where: { userId: fixture.userId, providerId: "credential" },
    select: { password: true },
  });
  assert.match(rehashed?.password ?? "", /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.notEqual(rehashed?.password, fixture.storedHash);
  assert.equal(
    (await login(fixture.email, fixture.password)).response.status,
    200,
  );
});
