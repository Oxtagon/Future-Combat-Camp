export type ClassesAttendanceMemberRecord = {
  id: string;
  status: string;
  date: Date;
  jenis: string;
  startTime: string;
  memberName: string;
};

export type ClassesAttendanceVisitRecord = {
  id: string;
  status: string;
  createdAt: Date;
  name: string;
  groupCount: number | null;
};

export type ClassesAttendanceSessionRecord = {
  date: string;
  startTime: string;
  status: string;
};

export type ClassesAttendanceTone = "boxing" | "muay-thai" | "visit" | "neutral";

export type ClassesAttendanceItem = {
  id: string;
  name: string;
  badge: string;
  tone: ClassesAttendanceTone;
  people: number;
};

export type ClassesAttendanceSlot = {
  key: string;
  title: string;
  people: number;
  items: ClassesAttendanceItem[];
};

export type ClassesAttendanceDay = {
  day: Date;
  totalPeople: number;
  slots: ClassesAttendanceSlot[];
};

function utcDayStart(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

function minutesOf(value: string) {
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function classTone(jenis: string): ClassesAttendanceTone {
  const value = jenis.toLowerCase();
  if (value.includes("boxing")) return "boxing";
  if (value.includes("muay") || value.includes("thai")) return "muay-thai";
  return "neutral";
}

type SlotBuild = {
  key: string;
  startMinutes: number | null;
  items: ClassesAttendanceItem[];
};

export function buildClassesAttendanceDay({
  attendances,
  visits,
  sessions,
  now = new Date(),
  dayIso: selectedDayIso,
}: {
  attendances: ClassesAttendanceMemberRecord[];
  visits: ClassesAttendanceVisitRecord[];
  sessions: ClassesAttendanceSessionRecord[];
  now?: Date;
  dayIso?: string | null;
}): ClassesAttendanceDay {
  const today = utcDayStart(now);
  const approvedAttendances = attendances.filter((row) => row.status === "APPROVED");
  const approvedVisits = visits.filter((row) => row.status === "APPROVED");

  // QD130: default hari terakhir yang punya absensi/visit terverifikasi (maksimal hari ini).
  // QD132: admin bisa memilih hari lain dari tanggal pada grafik.
  const candidateDays: number[] = [];
  for (const row of approvedAttendances) {
    const day = utcDayStart(row.date);
    if (day.getTime() <= today.getTime()) candidateDays.push(day.getTime());
  }
  for (const row of approvedVisits) {
    const day = utcDayStart(row.createdAt);
    if (day.getTime() <= today.getTime()) candidateDays.push(day.getTime());
  }
  const explicitDay = selectedDayIso
    ? new Date(`${selectedDayIso}T00:00:00.000Z`)
    : null;
  const selectedTime =
    explicitDay && !Number.isNaN(explicitDay.getTime())
      ? explicitDay.getTime()
      : candidateDays.length > 0
        ? Math.max(...candidateDays)
        : today.getTime();
  const day = new Date(selectedTime);
  const dayIso = isoDay(day);

  const dayAttendances = approvedAttendances.filter(
    (row) => isoDay(utcDayStart(row.date)) === dayIso,
  );
  const dayVisits = approvedVisits.filter(
    (row) => isoDay(utcDayStart(row.createdAt)) === dayIso,
  );

  const slotByStart = new Map<string, SlotBuild>();
  const addSlot = (startTime: string) => {
    const key = startTime.slice(0, 5);
    const startMinutes = minutesOf(key);
    if (startMinutes === null || slotByStart.has(key)) return;
    slotByStart.set(key, { key, startMinutes, items: [] });
  };

  for (const session of sessions) {
    if (session.status === "CANCELLED") continue;
    if (session.date.slice(0, 10) !== dayIso) continue;
    addSlot(session.startTime);
  }
  for (const row of dayAttendances) addSlot(row.startTime);

  if (slotByStart.size === 0) {
    slotByStart.set("all", { key: "all", startMinutes: null, items: [] });
  }

  const slots = [...slotByStart.values()].sort((a, b) => {
    if (a.startMinutes === null) return 1;
    if (b.startMinutes === null) return -1;
    return a.startMinutes - b.startMinutes;
  });

  for (const row of dayAttendances) {
    const key = row.startTime.slice(0, 5);
    const slot = slotByStart.get(key) ?? slots[0];
    slot.items.push({
      id: `attendance-${row.id}`,
      name: row.memberName,
      badge: row.jenis,
      tone: classTone(row.jenis),
      people: 1,
    });
  }

  function slotForVisit(visit: ClassesAttendanceVisitRecord) {
    if (slots.length === 1) return slots[0];
    const visitMinutes =
      visit.createdAt.getHours() * 60 + visit.createdAt.getMinutes();
    let best = slots[0];
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const slot of slots) {
      if (slot.startMinutes === null) continue;
      const distance = Math.abs(visitMinutes - slot.startMinutes);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = slot;
      }
    }
    return best;
  }

  for (const row of dayVisits) {
    slotForVisit(row).items.push({
      id: `visit-${row.id}`,
      name: row.name,
      badge: "Visit",
      tone: "visit",
      people: row.groupCount ?? 1,
    });
  }

  const outputSlots = slots.map((slot, index) => ({
    key: slot.key,
    title: `Sesi ${index + 1}`,
    people: slot.items.reduce((sum, item) => sum + item.people, 0),
    items: slot.items,
  }));

  return {
    day,
    totalPeople: outputSlots.reduce((sum, slot) => sum + slot.people, 0),
    slots: outputSlots,
  };
}
