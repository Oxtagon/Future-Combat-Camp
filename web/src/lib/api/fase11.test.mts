import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import "dotenv/config";

const href = (file: string) => new URL(file, import.meta.url).href;
const { prisma } = await import(href("../db/prisma.ts"));
const { hashPassword } = await import(href("../auth/password.ts"));
const { authorizePath, canAccessCoach } = await import(href("../auth/access.ts"));
const { NextRequest } = await import("next/server");
const { POST: loginPost } = await import(
  href("../../app/api/auth/login/route.ts")
);
const settingsRoute = await import(
  href("../../app/api/admin/coach-settings/route.ts")
);
const coachesRoute = await import(
  href("../../app/api/admin/coaches/route.ts")
);
const coachByIdRoute = await import(
  href("../../app/api/admin/coaches/[id]/route.ts")
);
const coachMeRoute = await import(
  href("../../app/api/coach/me/route.ts")
);
const { proxy } = await import(href("../../proxy.ts"));

const testStartedAt = new Date();
const boxing = await prisma.class.findUniqueOrThrow({ where: { jenis: "Boxing" } });
const originalSettings = await prisma.coachSetting.findUnique({
  where: { id: "default" },
});
const tempUserIds: string[] = [];
const tempCoachIds: string[] = [];
let counter = 0;

function unique(prefix: string) {
  counter += 1;
  return `${prefix}-${randomUUID().slice(0, 6)}-${counter}`.toLowerCase();
}

async function createTempUser(role: "ADMIN" | "SUPER_ADMIN") {
  const suffix = unique("fase11");
  const email = `${suffix}@example.test`;
  const username = suffix;
  const password = "password123";
  const userId = randomUUID();
  await prisma.user.create({
    data: {
      id: userId,
      name: `Test ${role} ${suffix}`,
      email,
      username,
      displayUsername: username,
      role,
      status: "ACTIVE",
      accounts: {
        create: {
          accountId: userId,
          providerId: "credential",
          password: await hashPassword(password),
        },
      },
    },
  });
  tempUserIds.push(userId);
  return { userId, email, username, password };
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
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  const cookies =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : [response.headers.get("set-cookie")].filter(Boolean);
  const cookie = (cookies as string[])
    .map((value) => value.split(";")[0])
    .filter(Boolean)
    .join("; ");
  return { response, body, cookie };
}

function requestWithCookie(url: string, cookie?: string) {
  return new NextRequest(url, {
    headers: {
      origin: "http://localhost:3000",
      ...(cookie ? { cookie } : {}),
    },
  });
}

function patchRequest(url: string, body: unknown, cookie?: string) {
  return new NextRequest(url, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

function postRequest(url: string, body: unknown, cookie?: string) {
  return new NextRequest(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

after(async () => {
  if (tempUserIds.length > 0) {
    await prisma.authSession.deleteMany({ where: { userId: { in: tempUserIds } } });
    await prisma.account.deleteMany({ where: { userId: { in: tempUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: tempUserIds } } });
  }
  if (tempCoachIds.length > 0) {
    await prisma.coach.deleteMany({ where: { id: { in: tempCoachIds } } });
  }
  if (originalSettings) {
    await prisma.coachSetting.update({
      where: { id: "default" },
      data: {
        campLatitude: originalSettings.campLatitude,
        campLongitude: originalSettings.campLongitude,
        tariffPerParticipant: originalSettings.tariffPerParticipant,
        updatedById: originalSettings.updatedById,
      },
    });
  } else {
    await prisma.coachSetting.deleteMany({ where: { id: "default" } });
  }
  await prisma.auditLog.deleteMany({
    where: {
      createdAt: { gte: testStartedAt },
      actorId: { in: tempUserIds },
    },
  });
  await prisma.$disconnect();
});

test("seed mengisi kelas coach dan guard role Coach", async () => {
  const seeded = (await prisma.coach.findMany({
    where: { name: { in: ["Coach Boxing", "Coach Muay Thai"] } },
    select: { name: true, class: { select: { jenis: true } } },
  })) as { name: string; class: { jenis: string } | null }[];
  assert.equal(seeded.length, 2);
  assert.equal(
    seeded.find((item) => item.name === "Coach Boxing")?.class?.jenis,
    "Boxing",
  );
  assert.equal(
    seeded.find((item) => item.name === "Coach Muay Thai")?.class?.jenis,
    "Muay Thai",
  );

  assert.equal(authorizePath("/coach", null), "login");
  assert.equal(authorizePath("/coach/riwayat", null), "login");
  assert.equal(authorizePath("/coach", { role: "Coach" }), "allow");
  assert.equal(authorizePath("/coach/jadwal", { role: "Coach" }), "allow");
  assert.equal(authorizePath("/coach", { role: "Member" }), "forbidden");
  assert.equal(authorizePath("/coach", { role: "Admin" }), "forbidden");
  assert.equal(canAccessCoach({ role: "Coach" }), true);
  assert.equal(canAccessCoach({ role: "Member" }), false);
});

test("Super Admin mengatur lokasi/tarif dan akun coach; coach login diarahkan ke /coach", async () => {
  const superAdmin = await createTempUser("SUPER_ADMIN");
  const superLogin = await login(superAdmin.email, superAdmin.password);
  assert.equal(superLogin.response.status, 200);
  const superCookie = superLogin.cookie;

  const initialSettings = await settingsRoute.GET(
    requestWithCookie("http://localhost:3000/api/admin/coach-settings", superCookie),
  );
  assert.equal(initialSettings.status, 200);
  assert.equal(typeof (await initialSettings.json()).data.tariffPerParticipant, "number");

  const settingsPatch = await settingsRoute.PATCH(
    patchRequest(
      "http://localhost:3000/api/admin/coach-settings",
      { campLatitude: -6.2, campLongitude: 106.8, tariffPerParticipant: 20000 },
      superCookie,
    ),
  );
  assert.equal(settingsPatch.status, 200);
  const savedSettings = (await settingsPatch.json()).data;
  assert.equal(savedSettings.campLatitude, -6.2);
  assert.equal(savedSettings.campLongitude, 106.8);
  assert.equal(savedSettings.tariffPerParticipant, 20000);
  assert.equal(savedSettings.updatedBy.id, superAdmin.userId);

  const badSettings = await settingsRoute.PATCH(
    patchRequest(
      "http://localhost:3000/api/admin/coach-settings",
      { campLatitude: 120, campLongitude: 106.8 },
      superCookie,
    ),
  );
  assert.equal(badSettings.status, 422);

  const noChanges = await settingsRoute.PATCH(
    patchRequest(
      "http://localhost:3000/api/admin/coach-settings",
      {},
      superCookie,
    ),
  );
  assert.equal(noChanges.status, 422);

  const suffix = unique("coach");
  const email = `${suffix}@example.test`;
  const username = suffix.slice(0, 30);
  const createdResponse = await coachesRoute.POST(
    postRequest(
      "http://localhost:3000/api/admin/coaches",
      {
        name: `Coach ${suffix}`,
        email,
        username,
        password: "password123",
        classId: boxing.id,
      },
      superCookie,
    ),
  );
  assert.equal(createdResponse.status, 201);
  const created = (await createdResponse.json()).data;
  tempCoachIds.push(created.id);
  if (created.account?.id) tempUserIds.push(created.account.id);
  assert.equal(created.class.jenis, "Boxing");
  assert.equal(created.account.email, email);
  assert.equal(created.account.username, username);
  assert.equal("password" in created.account, false);

  const duplicate = await coachesRoute.POST(
    postRequest(
      "http://localhost:3000/api/admin/coaches",
      {
        name: `Coach Dup ${suffix}`,
        email,
        username: `${username}x`,
        password: "password123",
        classId: boxing.id,
      },
      superCookie,
    ),
  );
  assert.equal(duplicate.status, 409);

  const coachLogin = await login(username, "password123");
  assert.equal(coachLogin.response.status, 200);
  assert.deepEqual(coachLogin.body, {
    ok: true,
    role: "Coach",
    redirectTo: "/coach",
  });
  const coachCookie = coachLogin.cookie;

  const meResponse = await coachMeRoute.GET(
    requestWithCookie("http://localhost:3000/api/coach/me", coachCookie),
  );
  assert.equal(meResponse.status, 200);
  assert.equal((await meResponse.json()).data.id, created.id);

  const anonymousMe = await coachMeRoute.GET(
    requestWithCookie("http://localhost:3000/api/coach/me"),
  );
  assert.equal(anonymousMe.status, 401);

  const coachToAdmin = await settingsRoute.GET(
    requestWithCookie(
      "http://localhost:3000/api/admin/coach-settings",
      coachCookie,
    ),
  );
  assert.equal(coachToAdmin.status, 403);

  const coachProxy = await proxy(
    new NextRequest("http://localhost:3000/coach", {
      headers: { cookie: coachCookie },
    }),
  );
  assert.equal(coachProxy.status, 200);

  const coachToUser = await proxy(
    new NextRequest("http://localhost:3000/user", {
      headers: { cookie: coachCookie },
    }),
  );
  assert.equal(coachToUser.status, 307);
  assert.equal(
    new URL(coachToUser.headers.get("location") ?? "").pathname,
    "/coach",
  );

  const coachAnonymous = await proxy(
    new NextRequest("http://localhost:3000/coach"),
  );
  assert.equal(coachAnonymous.status, 307);
  assert.equal(
    new URL(coachAnonymous.headers.get("location") ?? "").pathname,
    "/login/member",
  );

  const deactivate = await coachByIdRoute.PATCH(
    patchRequest(
      `http://localhost:3000/api/admin/coaches/${created.id}`,
      { active: false },
      superCookie,
    ),
    { params: Promise.resolve({ id: created.id }) },
  );
  assert.equal(deactivate.status, 200);
  assert.equal((await deactivate.json()).data.active, false);

  const inactiveLogin = await login(email, "password123");
  assert.equal(inactiveLogin.response.status, 401);

  const reactivate = await coachByIdRoute.PATCH(
    patchRequest(
      `http://localhost:3000/api/admin/coaches/${created.id}`,
      { active: true, password: "password456" },
      superCookie,
    ),
    { params: Promise.resolve({ id: created.id }) },
  );
  assert.equal(reactivate.status, 200);

  const oldPassword = await login(email, "password123");
  assert.equal(oldPassword.response.status, 401);
  const newPassword = await login(email, "password456");
  assert.equal(newPassword.response.status, 200);
  assert.equal(newPassword.body.redirectTo, "/coach");

  const plainCoach = await prisma.coach.create({
    data: { name: `Coach Plain ${suffix}`, classId: boxing.id, active: true },
    select: { id: true },
  });
  tempCoachIds.push(plainCoach.id);
  const attachAccount = await coachByIdRoute.PATCH(
    patchRequest(
      `http://localhost:3000/api/admin/coaches/${plainCoach.id}`,
      {
        email: `plain-${suffix}@example.test`,
        username: `plain${suffix}`.slice(0, 30),
        password: "password789",
      },
      superCookie,
    ),
    { params: Promise.resolve({ id: plainCoach.id }) },
  );
  assert.equal(attachAccount.status, 200);
  const attached = (await attachAccount.json()).data;
  assert.ok(attached.account?.id);
  tempUserIds.push(attached.account.id);
  const attachedLogin = await login(attached.account.email, "password789");
  assert.equal(attachedLogin.response.status, 200);
  assert.equal(attachedLogin.body.redirectTo, "/coach");
});

test("Admin biasa ditolak di endpoint pengaturan dan kelola akun coach", async () => {
  const admin = await createTempUser("ADMIN");
  const adminLogin = await login(admin.email, admin.password);
  assert.equal(adminLogin.response.status, 200);
  const adminCookie = adminLogin.cookie;

  const settingsResponse = await settingsRoute.GET(
    requestWithCookie(
      "http://localhost:3000/api/admin/coach-settings",
      adminCookie,
    ),
  );
  assert.equal(settingsResponse.status, 403);
  assert.equal(
    (await settingsResponse.json()).error,
    "Akses hanya untuk Super Admin.",
  );

  const coachesResponse = await coachesRoute.GET(
    requestWithCookie("http://localhost:3000/api/admin/coaches", adminCookie),
  );
  assert.equal(coachesResponse.status, 403);

  const createResponse = await coachesRoute.POST(
    postRequest(
      "http://localhost:3000/api/admin/coaches",
      {
        name: "Tidak Boleh",
        email: `${unique("denied")}@example.test`,
        password: "password123",
        classId: boxing.id,
      },
      adminCookie,
    ),
  );
  assert.equal(createResponse.status, 403);
});
