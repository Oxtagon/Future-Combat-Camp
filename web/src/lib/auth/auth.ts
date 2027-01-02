import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins";
import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "./password";
import { isAccountActive } from "./roles";

const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;
const SESSION_DURATION_SECONDS = 8 * 60 * 60;

function resolveSecret(): string {
  const secret = (process.env.BETTER_AUTH_SECRET ?? "").trim();

  if (!secret || secret.length < 32) {
    throw new Error(
      "BETTER_AUTH_SECRET wajib diatur (minimal 32 karakter).",
    );
  }
  return secret;
}

function resolveBaseUrl(): string {
  return process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000";
}

function createAuth() {
  return betterAuth({
    appName: "Future Combat Camp",
    secret: resolveSecret(),
    baseURL: resolveBaseUrl(),
    database: prismaAdapter(prisma, { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      password: {
        verify: async ({ hash, password }) =>
          verifyPassword(password, hash),
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: "MEMBER",
          input: false,
        },
        status: {
          type: "string",
          required: true,
          defaultValue: "PENDING",
          input: false,
        },
        memberId: {
          type: "string",
          required: false,
          input: false,
        },
      },
    },
    session: {
      modelName: "authSession",
      expiresIn: SESSION_DURATION_SECONDS,
      updateAge: 60 * 60,
    },
    plugins: [
      username({
        minUsernameLength: 3,
        maxUsernameLength: 30,
        usernameValidator: (value) => USERNAME_PATTERN.test(value),
      }),
    ],
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const account = await prisma.user.findUnique({
              where: { id: session.userId },
              select: {
                role: true,
                status: true,
                member: { select: { status: true } },
                coach: { select: { active: true } },
              },
            });
            return Boolean(account && isAccountActive(account));
          },
        },
      },
    },
    advanced: {
      cookiePrefix: "fcc",
      useSecureCookies: process.env.NODE_ENV === "production",
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      },
    },
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as typeof globalThis & {
  __fccAuth?: AuthInstance;
};

export function getAuth(): AuthInstance {
  if (!globalForAuth.__fccAuth) {
    globalForAuth.__fccAuth = createAuth();
  }
  return globalForAuth.__fccAuth;
}
