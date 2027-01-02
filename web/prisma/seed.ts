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

  const classes = await prisma.class.findMany({
    where: { jenis: { in: ["Boxing", "Muay Thai"] }, status: "ACTIVE" },
    select: { id: true, jenis: true },
  });

  const coachSeeds = [
    ["Coach Boxing", "Boxing"],
    ["Coach Muay Thai", "Muay Thai"],
  ] as const;
  for (const [name, jenis] of coachSeeds) {
    const classId = classes.find((item) => item.jenis === jenis)?.id;
    const coach = await prisma.coach.upsert({
      where: { name },
      update: { active: true },
      create: { name, active: true, ...(classId ? { classId } : {}) },
    });
    if (classId && !coach.classId) {
      await prisma.coach.update({ where: { id: coach.id }, data: { classId } });
    }
  }

  const classDays: Record<string, number[]> = {
    Boxing: [2, 4, 6],
    "Muay Thai": [1, 3, 5],
  };
  const slots = [
    { startTime: "19:00", endTime: "21:00" },
    { startTime: "21:00", endTime: "23:00" },
  ];
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
  );
  const mondayOffset = (todayUtc.getUTCDay() + 6) % 7;
  const rangeStart = new Date(todayUtc);
  rangeStart.setUTCDate(rangeStart.getUTCDate() - mondayOffset);
  const rangeEnd = new Date(rangeStart);
  rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 56);

  const existingSessions = await prisma.session.findMany({
    where: {
      classId: { in: classes.map((item) => item.id) },
      date: { gte: rangeStart, lt: rangeEnd },
    },
    select: { classId: true, date: true, startTime: true, endTime: true },
  });
  const existingKeys = new Set(
    existingSessions.map(
      (item) =>
        `${item.classId}|${item.date.toISOString().slice(0, 10)}|${item.startTime}|${item.endTime}`,
    ),
  );
  const pendingSessions: {
    classId: string;
    date: Date;
    startTime: string;
    endTime: string;
    capacity: number;
    status: "SCHEDULED";
  }[] = [];
  for (const classRow of classes) {
    const days = classDays[classRow.jenis] ?? [];
    for (let offset = 0; offset < 56; offset += 1) {
      const date = new Date(rangeStart);
      date.setUTCDate(date.getUTCDate() + offset);
      if (!days.includes(date.getUTCDay())) continue;
      const dateIso = date.toISOString().slice(0, 10);
      for (const slot of slots) {
        const key = `${classRow.id}|${dateIso}|${slot.startTime}|${slot.endTime}`;
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);
        pendingSessions.push({
          classId: classRow.id,
          date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          capacity: 20,
          status: "SCHEDULED",
        });
      }
    }
  }
  if (pendingSessions.length > 0) {
    await prisma.session.createMany({ data: pendingSessions });
  }

  console.log(
    `Seed selesai: kelas Boxing, Muay Thai, coach, dan ${pendingSessions.length} sesi jadwal baru.`,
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
