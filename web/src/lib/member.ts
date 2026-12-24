import { parseIsoDate, toIsoDate } from "./date";

export type MemberCategory = "UMUM" | "PELAJAR";
export type MemberApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ApprovalStatus = MemberApprovalStatus;
export type MemberClassOption = {
  id: string;
  jenis: string;
  status: "ACTIVE" | "INACTIVE";
};
export type MemberMembershipStatus = "ACTIVE" | "EXPIRED";
export type AttendanceStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";
export type CalendarEventStatus =
  | "present"
  | "today"
  | "upcoming"
  | "absent"
  | "not-started";

export type MemberMembership = {
  id: string;
  startDate: string;
  endDate: string;
  status: MemberMembershipStatus;
};

export type MemberProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  birthDate: string;
  gender: string;
  category: MemberCategory;
  classId: string;
  registeredAt: string;
  status: MemberApprovalStatus;
  class: { id: string; jenis: string };
  account: {
    id: string;
    email: string;
    username: string | null;
    status: string;
  } | null;
  memberships: MemberMembership[];
};

export type MemberSessionBase = {
  id: string;
  classId: string;
  class: { id: string; jenis: string };
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
};

export type MemberScheduleChange = {
  id: string;
  originalSessionId: string;
  type: "LIBUR" | "PINDAH_JADWAL";
  replacementSessionId: string | null;
  replacementSession: MemberSessionBase | null;
  reason: string;
  adminId: string;
  createdAt: string;
};

export type MemberScheduleSession = MemberSessionBase & {
  scheduleChange: MemberScheduleChange | null;
};

export type MemberScheduleResponse = {
  classId: string;
  sessions: MemberScheduleSession[];
};

export type MemberSessionOption = {
  id: string;
  classId: string;
  class: { id: string; jenis: string };
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  status: "SCHEDULED";
  quotaUsed: number;
  quotaLeft: number;
  ownAttendance: {
    status: AttendanceStatus;
    waktu: string;
    qrExpiresAt: string | null;
  } | null;
};

export type MemberAttendanceRecord = {
  id: string;
  status: AttendanceStatus;
  waktu: string;
  session: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    class: { id: string; jenis: string };
  };
  qrToken: {
    token: string;
    status: string;
    createdAt: string;
    expiresAt: string;
  } | null;
  admin: { name: string } | null;
};

export type MemberNotification = {
  id: string;
  memberId: string;
  type: string;
  title: string;
  body: string;
  referenceId: string | null;
  isRead: boolean;
  createdAt: string;
};

export type AttendanceQrView = {
  qr: {
    token: string;
    createdAt: string;
    expiresAt: string;
  };
  session: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    class: { jenis: string };
  };
};

export type MemberRenewal = {
  id: string;
  packageMonths: number;
  classId: string;
  status: ApprovalStatus;
  submittedAt: string;
  rejectionReason: string | null;
  decidedAt: string | null;
  class: { id: string; jenis: string };
  admin: { id: string; name: string } | null;
};

export type MemberRenewalMutation = {
  renewal: MemberRenewal;
  idempotent: boolean;
};

export type MemberPrivateTraining = {
  id: string;
  date: string;
  time: string;
  classId: string;
  notes: string | null;
  status: ApprovalStatus;
  submittedAt: string;
  rejectionReason: string | null;
  decidedAt: string | null;
  class: { id: string; jenis: string };
  admin: { id: string; name: string } | null;
};

export type MemberPrivateTrainingMutation = {
  privateTraining: MemberPrivateTraining;
  idempotent: boolean;
};

export type AttendanceQrResponse = {
  attendanceId: string;
  status: "PENDING";
  session: {
    id: string;
    classId: string;
    class: { id: string; jenis: string };
    date: string;
    startTime: string;
    endTime: string;
    capacity: number;
  };
  membership: MemberMembership;
  qr: {
    token: string;
    status: string;
    createdAt: string;
    expiresAt: string;
  };
  quotaUsed: number;
  quotaLeft: number;
};

export function apiDateOnly(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return match ? match[1] : value;
}

export function categoryLabel(category: MemberCategory): "Umum" | "Pelajar" {
  return category === "PELAJAR" ? "Pelajar" : "Umum";
}

export function categoryApi(category: "Umum" | "Pelajar"): MemberCategory {
  return category === "Pelajar" ? "PELAJAR" : "UMUM";
}

export function getActiveMembership(
  profile: Pick<MemberProfile, "memberships">,
  now = new Date(),
): MemberMembership | null {
  const today = toIsoDate(now);
  return (
    profile.memberships
      .filter(
        (membership) =>
          membership.status === "ACTIVE" &&
          apiDateOnly(membership.endDate) >= today,
      )
      .sort((a, b) =>
        apiDateOnly(b.endDate).localeCompare(apiDateOnly(a.endDate)),
      )[0] ?? null
  );
}

export function daysUntil(endDateIso: string, now = new Date()): number | null {
  const endDate = parseIsoDate(apiDateOnly(endDateIso));
  if (!endDate) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(
    0,
    Math.round((endDate.getTime() - today.getTime()) / 86_400_000),
  );
}

export function membershipProgress(
  startDateIso: string,
  endDateIso: string,
  now = new Date(),
): number {
  const start = parseIsoDate(apiDateOnly(startDateIso));
  const end = parseIsoDate(apiDateOnly(endDateIso));
  if (!start || !end) return 0;
  const total = end.getTime() - start.getTime();
  if (total <= 0) return 100;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.min(
    100,
    Math.max(0, Math.round(((today.getTime() - start.getTime()) / total) * 100)),
  );
}

export function memberStatusView(
  profile: Pick<MemberProfile, "status">,
  activeMembership: MemberMembership | null,
): { label: string; active: boolean } {
  if (profile.status === "PENDING") return { label: "Pending", active: false };
  if (profile.status === "REJECTED") return { label: "Rejected", active: false };
  if (activeMembership) return { label: "Member aktif", active: true };
  return { label: "Expired", active: false };
}

const ATTENDANCE_STATUS_VIEW: Record<
  AttendanceStatus,
  { label: string; eventStatus: CalendarEventStatus }
> = {
  APPROVED: { label: "Hadir", eventStatus: "present" },
  PENDING: { label: "Menunggu", eventStatus: "not-started" },
  REJECTED: { label: "Ditolak", eventStatus: "absent" },
  EXPIRED: { label: "Kedaluwarsa", eventStatus: "absent" },
};

export function attendanceStatusView(status: AttendanceStatus): {
  label: string;
  eventStatus: CalendarEventStatus;
} {
  return ATTENDANCE_STATUS_VIEW[status];
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${startTime.replace(":", ".")}–${endTime.replace(":", ".")}`;
}

const WEEKDAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export function upcomingWeekdayLabels(
  sessions: MemberScheduleSession[],
  now = new Date(),
): string[] {
  const today = toIsoDate(now);
  const days = new Set<number>();
  for (const session of sessions) {
    if (session.status !== "SCHEDULED") continue;
    if (session.scheduleChange?.type === "LIBUR") continue;
    const dateOnly = apiDateOnly(session.date);
    if (dateOnly < today) continue;
    const date = parseIsoDate(dateOnly);
    if (date) days.add(date.getDay());
  }
  return WEEKDAY_ORDER.filter((day) => days.has(day)).map(
    (day) => WEEKDAY_SHORT[day],
  );
}

export function uniqueSessionTimes(
  sessions: MemberScheduleSession[],
  now = new Date(),
): { startTime: string; endTime: string }[] {
  const today = toIsoDate(now);
  const seen = new Set<string>();
  const slots: { startTime: string; endTime: string }[] = [];
  for (const session of sessions) {
    if (session.status !== "SCHEDULED") continue;
    if (session.scheduleChange?.type === "LIBUR") continue;
    if (apiDateOnly(session.date) < today) continue;
    const key = `${session.startTime}|${session.endTime}`;
    if (seen.has(key)) continue;
    seen.add(key);
    slots.push({ startTime: session.startTime, endTime: session.endTime });
  }
  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export function getScheduleChangesForClass(schedule: MemberScheduleResponse): {
  change: MemberScheduleChange;
  originalSession: MemberScheduleSession;
}[] {
  const seen = new Set<string>();
  const rows: {
    change: MemberScheduleChange;
    originalSession: MemberScheduleSession;
  }[] = [];
  for (const session of schedule.sessions) {
    const change = session.scheduleChange;
    if (!change) continue;
    const applies =
      session.classId === schedule.classId ||
      change.replacementSession?.classId === schedule.classId;
    if (!applies || seen.has(change.id)) continue;
    seen.add(change.id);
    rows.push({ change, originalSession: session });
  }
  return rows;
}

export type MembershipPackageOption = {
  months: 1 | 3 | 6;
  title: string;
  price: number;
};

// Q18/QD67: Pelajar Rp 250.000/bulan; Umum (Dewasa) Rp 350.000/bulan.
export const MEMBERSHIP_MONTHLY_RATES: Record<MemberCategory, number> = {
  UMUM: 350_000,
  PELAJAR: 250_000,
};

// Q18/QD110: Visit Umum Rp 40.000, Pelajar Rp 25.000; group dikali jumlah orang.
export const VISIT_RATES: Record<MemberCategory, number> = {
  UMUM: 40_000,
  PELAJAR: 25_000,
};

export function visitAmount(
  category: MemberCategory,
  groupCount: number | null | undefined,
): number {
  return VISIT_RATES[category] * Math.max(1, groupCount ?? 1);
}

export function renewalAmount(category: MemberCategory, packageMonths: number): number {
  return MEMBERSHIP_MONTHLY_RATES[category] * packageMonths;
}

export function membershipPackageOptions(
  category: MemberCategory,
): MembershipPackageOption[] {
  const rate = MEMBERSHIP_MONTHLY_RATES[category];
  return [
    { months: 1, title: "1 Bulan", price: rate },
    { months: 3, title: "3 Bulan", price: rate * 3 },
    { months: 6, title: "6 Bulan", price: rate * 6 },
  ];
}

export function approvalStatusView(status: ApprovalStatus): {
  label: string;
  tone: "pending" | "approved" | "rejected";
} {
  if (status === "APPROVED") {
    return { label: "Disetujui", tone: "approved" };
  }
  if (status === "REJECTED") {
    return { label: "Ditolak", tone: "rejected" };
  }
  return { label: "Menunggu", tone: "pending" };
}

export function formatPrivateTrainingTime(value: string): string {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
    ? value.replace(":", ".")
    : value;
}

export function formatDateTimeId(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  return `${datePart} · ${timePart}`;
}
