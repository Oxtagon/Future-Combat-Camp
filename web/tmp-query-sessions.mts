import "dotenv/config";
import { prisma } from "./src/lib/db/prisma.ts";

const sessions = await prisma.session.findMany({
  where: { class: { jenis: { in: ["Boxing", "Muay Thai"] } } },
  orderBy: [{ date: "asc" }, { startTime: "asc" }],
  include: {
    class: { select: { jenis: true } },
    _count: { select: { attendances: true, leaveRequests: true, scheduleChanges: true, replacementChanges: true } },
  },
});
console.log(
  JSON.stringify(
    sessions.map((s) => ({
      id: s.id,
      date: s.date.toISOString().slice(0, 10),
      dow: s.date.getUTCDay(),
      start: s.startTime,
      end: s.endTime,
      cls: s.class.jenis,
      status: s.status,
      att: s._count.attendances,
      leave: s._count.leaveRequests,
      chg: s._count.scheduleChanges,
      rep: s._count.replacementChanges,
    })),
    null,
    2,
  ),
);
await prisma.$disconnect();
