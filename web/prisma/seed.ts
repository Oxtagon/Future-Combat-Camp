import "dotenv/config";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL belum diatur di .env.");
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

  console.log("Seed selesai: kelas Boxing dan Muay Thai.");
}

seed()
  .catch((error) => {
    console.error("Seed gagal:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
