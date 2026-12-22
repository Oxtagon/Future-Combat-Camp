import "dotenv/config";
import dotenv from "dotenv";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import { isValidPasswordHash } from "../src/lib/auth/password";

// Prisma CLI hanya memuat .env; kredensial seed lokal ada di .env.local.
dotenv.config({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL belum diatur di .env.");
}

const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
if (!isValidPasswordHash(passwordHash)) {
  throw new Error(
    'ADMIN_PASSWORD_HASH harus berupa hash scrypt. Buat dengan: npm run hash-password -- "kata-sandi"',
  );
}

const name = process.env.ADMIN_NAME?.trim() || "Super Admin FCC";
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
const username = process.env.ADMIN_USERNAME?.trim().toLowerCase() || null;

if (!email && !username) {
  throw new Error("Isi ADMIN_EMAIL atau ADMIN_USERNAME untuk seed Super Admin.");
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

async function seed() {
  for (const jenis of ["Boxing", "Muay Thai"]) {
    await prisma.class.upsert({
      where: { jenis },
      update: { status: "ACTIVE" },
      create: { jenis, status: "ACTIVE" },
    });
  }

  const existingAdmin = await prisma.adminUser.findFirst({
    where: {
      OR: [
        ...(email ? [{ email }] : []),
        ...(username ? [{ username }] : []),
      ],
    },
  });

  const adminData = {
    name,
    email,
    username,
    passwordHash,
    role: "SUPER_ADMIN" as const,
    status: "ACTIVE" as const,
  };

  if (existingAdmin) {
    await prisma.adminUser.update({
      where: { id: existingAdmin.id },
      data: adminData,
    });
  } else {
    await prisma.adminUser.create({ data: adminData });
  }

  console.log(
    `Seed selesai: kelas Boxing/Muay Thai dan Super Admin ${email ?? username}.`,
  );
}

seed()
  .catch((error) => {
    console.error("Seed gagal:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
