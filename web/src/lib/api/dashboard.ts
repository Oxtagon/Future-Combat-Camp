import { prisma } from "@/lib/db/prisma";
import { startOfUtcDay, addDays, addCalendarMonths } from "./validation";

type ClassKey = "boxing" | "muay-thai";

function classKey(jenis: string): ClassKey | null {
  const j = jenis.toLowerCase();
  if (j.includes("boxing")) return "boxing";
  if (j.includes("muay") || j.includes("thai")) return "muay-thai";
  return null;
}

function monthRange(ref: Date) {
  const d = startOfUtcDay(ref);
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const end = addCalendarMonths(start, 1);
  return { start, end };
}

type Row = { classKey: ClassKey | null; member: number; visit: number };

function sumByClass(rows: Row[]) {
  const totals: Record<ClassKey, { member: number; visit: number }> = {
    boxing: { member: 0, visit: 0 },
    "muay-thai": { member: 0, visit: 0 },
  };
  let member = 0;
  let visit = 0;
  for (const row of rows) {
    member += row.member;
    visit += row.visit;
    if (row.classKey) {
      totals[row.classKey].member += row.member;
      totals[row.classKey].visit += row.visit;
    }
  }
  return { totals, member, visit };
}

export async function getAdminDashboard(now = new Date()) {
  const today = startOfUtcDay(now);
  const { start: monthStart, end: monthEnd } = monthRange(today);
  const classes = await prisma.class.findMany({
    select: { id: true, jenis: true },
  });
  const classById = new Map(classes.map((c) => [c.id, classKey(c.jenis)]));

  const members = await prisma.member.findMany({
    where: { status: "APPROVED" },
    select: { id: true, classId: true },
  });
  const activeMemberships = await prisma.membership.findMany({
    where: {
      status: "ACTIVE",
      startDate: { lte: today },
      endDate: { gte: today },
    },
    select: { memberId: true },
  });
  const activeIds = new Set(activeMemberships.map((m) => m.memberId));
  const activeMembers = members.filter((m) => activeIds.has(m.id)).length;
  const activeByClass: Record<ClassKey, number> = { boxing: 0, "muay-thai": 0 };
  for (const m of members) {
    if (!activeIds.has(m.id)) continue;
    const key = classById.get(m.classId);
    if (key) activeByClass[key] += 1;
  }

  const prevMonthStart = addCalendarMonths(monthStart, -1);
  const prevEnd = startOfUtcDay(addDays(monthStart, -1));
  const prevMemberships = await prisma.membership.findMany({
    where: {
      status: "ACTIVE",
      startDate: { lte: prevEnd },
      endDate: { gte: prevEnd },
    },
    select: { memberId: true },
  });
  const prevActiveIds = new Set(prevMemberships.map((m) => m.memberId));
  const prevActiveMembers = members.filter((m) => prevActiveIds.has(m.id)).length;

  const monthAtt = await prisma.attendance.findMany({
    where: {
      status: "APPROVED",
      session: { date: { gte: monthStart, lt: monthEnd } },
    },
    select: { session: { select: { classId: true } } },
  });
  const monthVis = await prisma.visit.findMany({
    where: { status: "APPROVED", createdAt: { gte: monthStart, lt: monthEnd } },
    select: { classId: true },
  });
  const monthRows: Row[] = [
    ...monthAtt.map((a) => ({ classKey: classById.get(a.session.classId) ?? null, member: 1, visit: 0 })),
    ...monthVis.map((v) => ({ classKey: classById.get(v.classId) ?? null, member: 0, visit: 1 })),
  ];
  const { member: monthMember, visit: monthVisit } = sumByClass(monthRows);

  const prevAtt = await prisma.attendance.count({
    where: {
      status: "APPROVED",
      session: { date: { gte: prevMonthStart, lt: monthStart } },
    },
  });
  const prevVis = await prisma.visit.count({
    where: { status: "APPROVED", createdAt: { gte: prevMonthStart, lt: monthStart } },
  });
  const prevTotal = prevAtt + prevVis;

  const dayName = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" });
  const mondayOffset = (today.getUTCDay() + 6) % 7;
  const weekStart = addDays(today, -mondayOffset);
  const weekEnd = addDays(weekStart, 7);
  const dailyAtt = await prisma.attendance.findMany({
    where: { status: "APPROVED", session: { date: { gte: weekStart, lt: weekEnd } } },
    select: { session: { select: { date: true, classId: true } } },
  });
  const dailyVis = await prisma.visit.findMany({
    where: { status: "APPROVED", createdAt: { gte: weekStart, lt: weekEnd } },
    select: { createdAt: true, classId: true },
  });
  const daily: { label: string; boxing: number; boxingVisit: number; muayThai: number; muayThaiVisit: number }[] = [];
  for (let i = 0; i < 7; i += 1) {
    const start = addDays(weekStart, i);
    const end = addDays(start, 1);
    const data: Row[] = [
      ...dailyAtt
        .filter((r) => r.session.date >= start && r.session.date < end)
        .map((r) => ({ classKey: classById.get(r.session.classId) ?? null, member: 1, visit: 0 })),
      ...dailyVis
        .filter((r) => r.createdAt >= start && r.createdAt < end)
        .map((r) => ({ classKey: classById.get(r.classId) ?? null, member: 0, visit: 1 })),
    ];
    const { totals } = sumByClass(data);
    daily.push({
      label: dayName.format(start),
      boxing: totals.boxing.member,
      boxingVisit: totals.boxing.visit,
      muayThai: totals["muay-thai"].member,
      muayThaiVisit: totals["muay-thai"].visit,
    });
  }

  const weekCount = Math.ceil(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0)).getUTCDate() / 7);
  const weekly: { label: string; boxing: number; boxingVisit: number; muayThai: number; muayThaiVisit: number }[] = [];
  for (let i = 0; i < weekCount; i += 1) {
    const start = addDays(monthStart, i * 7);
    const end = addDays(start, 7) < monthEnd ? addDays(start, 7) : monthEnd;
    const rows = await prisma.attendance.findMany({
      where: { status: "APPROVED", session: { date: { gte: start, lt: end } } },
      select: { session: { select: { classId: true } } },
    });
    const vrows = await prisma.visit.findMany({
      where: { status: "APPROVED", createdAt: { gte: start, lt: end } },
      select: { classId: true },
    });
    const data: Row[] = [
      ...rows.map((r) => ({ classKey: classById.get(r.session.classId) ?? null, member: 1, visit: 0 })),
      ...vrows.map((r) => ({ classKey: classById.get(r.classId) ?? null, member: 0, visit: 1 })),
    ];
    const { totals } = sumByClass(data);
    weekly.push({
      label: `Minggu ${i + 1}`,
      boxing: totals.boxing.member,
      boxingVisit: totals.boxing.visit,
      muayThai: totals["muay-thai"].member,
      muayThaiVisit: totals["muay-thai"].visit,
    });
  }

  const monthly: { label: string; boxing: number; boxingVisit: number; muayThai: number; muayThaiVisit: number }[] = [];
  for (let i = 0; i < 6; i += 1) {
    const mStart = addCalendarMonths(monthStart, -(5 - i));
    const mEnd = addCalendarMonths(mStart, 1);
    const rows = await prisma.attendance.findMany({
      where: { status: "APPROVED", session: { date: { gte: mStart, lt: mEnd } } },
      select: { session: { select: { classId: true } } },
    });
    const vrows = await prisma.visit.findMany({
      where: { status: "APPROVED", createdAt: { gte: mStart, lt: mEnd } },
      select: { classId: true },
    });
    const data: Row[] = [
      ...rows.map((r) => ({ classKey: classById.get(r.session.classId) ?? null, member: 1, visit: 0 })),
      ...vrows.map((r) => ({ classKey: classById.get(r.classId) ?? null, member: 0, visit: 1 })),
    ];
    const { totals } = sumByClass(data);
    monthly.push({
      label: new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(mStart),
      boxing: totals.boxing.member,
      boxingVisit: totals.boxing.visit,
      muayThai: totals["muay-thai"].member,
      muayThaiVisit: totals["muay-thai"].visit,
    });
  }

  const expenseSum = await prisma.expense.aggregate({
    where: { date: { gte: monthStart, lt: monthEnd } },
    _sum: { amount: true },
  });
  const expenseTotal = Number(expenseSum._sum.amount ?? 0);

  const prevExpenseSum = await prisma.expense.aggregate({
    where: { date: { gte: prevMonthStart, lt: monthStart } },
    _sum: { amount: true },
  });
  const prevExpenseTotal = Number(prevExpenseSum._sum.amount ?? 0);

  const pendingMembers = await prisma.member.count({ where: { status: "PENDING" } });
  const pendingRenewals = await prisma.renewal.count({ where: { status: "PENDING" } });
  const pendingPrivate = await prisma.privateTraining.count({ where: { status: "PENDING" } });
  const pendingLeaves = await prisma.leaveRequest.count({ where: { status: "PENDING" } });
  const pendingCallouts = await prisma.callout.count({ where: { status: "PENDING_ADMIN" } });

  const transactions = await prisma.transaction.findMany({
    where: { status: "PAID", confirmedAt: { gte: monthStart, lt: monthEnd } },
    select: { type: true, referenceId: true, amount: true },
  });
  const renewalIds = await prisma.renewal.findMany({ select: { id: true, memberId: true } });
  const renewalById = new Map(renewalIds.map((r) => [r.id, r.memberId]));
  const txMemberIds = [...new Set(transactions.map((t) => t.referenceId))].filter(Boolean);
  const membersById = new Map(
    (await prisma.member.findMany({
      where: { id: { in: txMemberIds } },
      select: { id: true, category: true },
    })).map((m) => [m.id, m]),
  );

  let membershipUmum = 0;
  let membershipPelajar = 0;
  let visitTotal = 0;
  for (const t of transactions) {
    if (t.type === "VISIT") {
      visitTotal += t.amount;
      continue;
    }
    const memberId = renewalById.get(t.referenceId) ?? t.referenceId;
    const category = membersById.get(memberId)?.category ?? null;
    if (category === "PELAJAR") membershipPelajar += t.amount;
    else membershipUmum += t.amount;
  }

  const currentIncome = membershipUmum + membershipPelajar + visitTotal;
  const prevIncomeSum = await prisma.transaction.aggregate({
    where: { status: "PAID", confirmedAt: { gte: prevMonthStart, lt: monthStart } },
    _sum: { amount: true },
  });
  const prevIncome = Number(prevIncomeSum._sum.amount ?? 0);

  const changePct = (cur: number, prev: number) => {
    if (prev === 0) return cur === 0 ? 0 : 100;
    return Math.round(((cur - prev) / prev) * 100);
  };

  return {
    period: new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(monthStart),
    kpis: [
      {
        id: "active-members",
        label: "Member aktif",
        value: activeMembers,
        valueKind: "number" as const,
        change: changePct(activeMembers, prevActiveMembers),
        trend: activeMembers >= prevActiveMembers ? "up" : "down",
        detail: `Boxing ${activeByClass.boxing} · Muay Thai ${activeByClass["muay-thai"]}`,
        icon: "members" as const,
        tone: "teal" as const,
      },
      {
        id: "attendance",
        label: "Absensi bulan ini",
        value: monthMember + monthVisit,
        valueKind: "number" as const,
        change: changePct(monthMember + monthVisit, prevTotal),
        trend: monthMember + monthVisit >= prevTotal ? "up" : "down",
        detail: `Member ${monthMember} · Visit ${monthVisit}`,
        icon: "attendance" as const,
        tone: "blue" as const,
      },
      {
        id: "income",
        label: "Pemasukan",
        value: currentIncome,
        valueKind: "currency" as const,
        change: changePct(currentIncome, prevIncome),
        trend: currentIncome >= prevIncome ? "up" : "down",
        detail: `Membership ${membershipUmum + membershipPelajar} · Visit ${visitTotal}`,
        icon: "income" as const,
        tone: "green" as const,
      },
      {
        id: "expense",
        label: "Pengeluaran",
        value: expenseTotal,
        valueKind: "currency" as const,
        change: changePct(expenseTotal, prevExpenseTotal),
        trend: expenseTotal >= prevExpenseTotal ? "up" : "down",
        detail: expenseTotal ? "Bulan ini" : "Belum ada data",
        icon: "expense" as const,
        tone: "orange" as const,
      },
    ],
    attendanceDaily: daily,
    attendanceWeekly: weekly,
    attendanceMonthly: monthly,
    verificationQueue: [
      { id: "registration", label: "Pendaftaran member", count: pendingMembers, tone: "purple" as const },
      { id: "renewal", label: "Perpanjangan membership", count: pendingRenewals, tone: "blue" as const },
      { id: "private-training", label: "Private Training", count: pendingPrivate, tone: "orange" as const },
      { id: "leave-request", label: "Izin latihan", count: pendingLeaves, tone: "orange" as const },
      { id: "callout", label: "Callout & sparing", count: pendingCallouts, tone: "purple" as const },
    ],
    incomeSources: [
      { id: "membership-general", label: "Membership Umum", amount: membershipUmum, tone: "membership-general" as const },
      { id: "membership-student", label: "Membership Pelajar", amount: membershipPelajar, tone: "membership-student" as const },
      { id: "visit-general", label: "Visit", amount: visitTotal, tone: "visit-general" as const },
    ],
  };
}
