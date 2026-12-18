import dummy from "./dummy.json";
import { scheduleChanges } from "./classes";
import { formatDateId, formatDateLongId } from "../date";

export type UserSession = {
  id: string;
  label: string;
  time: string;
  attendanceWindow: string;
};

export type UserWeekDay = {
  day: string;
  date: string;
  hasSession: boolean;
  isToday?: boolean;
};

export type UserScheduleStatus = "present" | "today" | "upcoming";

export type UserScheduleDay = {
  id: string;
  day: string;
  date: string;
  status: UserScheduleStatus;
  className: string;
  detail: string;
  badge?: string;
};

export type UserScheduleWeek = {
  label: string;
  range: string;
  days: UserScheduleDay[];
};

export type UserAttendanceStatus = "present" | "absent" | "not-started";

export type UserAttendanceRecord = {
  id: string;
  date: number;
  /** Zero-based month, matching JavaScript's Date API. */
  month: number;
  dateLabel: string;
  className: string;
  status: UserAttendanceStatus;
  statusLabel: string;
  detail: string;
};

export const userMember = dummy.user;

export const userToday = dummy.today;

export const userWeek: UserWeekDay[] = dummy.week;

export const userWeekSummary = dummy.weekSummary;

export const userSessions: UserSession[] = dummy.sessions;

export const userClassInfo = {
  name: userMember.className,
  days: userMember.scheduleLabel,
  sessions: userSessions.map((session) => ({
    label: session.label,
    time: session.time,
  })),
};

export const userScheduleWeeks: UserScheduleWeek[] = dummy.scheduleWeeks as UserScheduleWeek[];

export const userOtherClass = dummy.otherClass;

export const userScheduleCalendar = {
  year: 2026,
  /** Zero-based month: 11 = Desember. */
  month: 11,
  today: 9,
} as const;

export const userAttendanceSummary = dummy.attendanceSummary;

export const userAttendanceRecords: UserAttendanceRecord[] = [
  {
    id: "rab-9",
    date: 9,
    month: 11,
    dateLabel: "Rab, 9 Des · Sesi 1 · 19.00",
    className: "Muay Thai",
    status: "not-started",
    statusLabel: "Belum mulai",
    detail: "Absen dibuka 18.45",
  },
  {
    id: "sen-7",
    date: 7,
    month: 11,
    dateLabel: "Sen, 7 Des · Sesi 1 · 19.00",
    className: "Muay Thai",
    status: "present",
    statusLabel: "Hadir",
    detail: "Dipindai admin 18.58",
  },
  {
    id: "jum-4",
    date: 4,
    month: 11,
    dateLabel: "Jum, 4 Des · Sesi 2 · 21.00",
    className: "Muay Thai",
    status: "present",
    statusLabel: "Hadir",
    detail: "Dipindai admin 20.52",
  },
  {
    id: "rab-2",
    date: 2,
    month: 11,
    dateLabel: "Rab, 2 Des · Sesi 1 · 19.00",
    className: "Muay Thai",
    status: "absent",
    statusLabel: "Tidak hadir",
    detail: "QR tidak dipindai admin pada sesi ini",
  },
  {
    id: "jum-27",
    date: 27,
    month: 10,
    dateLabel: "Jum, 27 Nov · Sesi 1 · 19.00",
    className: "Muay Thai",
    status: "present",
    statusLabel: "Hadir",
    detail: "Dipindai admin 18.55",
  },
];

export type CurriculumLesson = {
  number: number;
  title: string;
  details?: string[];
};

export type CurriculumWeek = {
  week: number;
  title: string;
  lessons: CurriculumLesson[];
};

export type Curriculum = {
  name: string;
  meta: string;
  weeks: CurriculumWeek[];
};

export const userCurricula: Record<"boxing" | "muay-thai", Curriculum> = {
  boxing: {
    name: "Boxing",
    meta: "12 pertemuan · 4 minggu",
    weeks: [
      {
        week: 1,
        title: "Fondasi Dasar",
        lessons: [
          {
            number: 1,
            title: "Pengenalan & Stance Dasar",
            details: ["Cara memasang handwrap yang benar", "Posisi kuda-kuda (orthodox vs southpaw)", "Posisi tangan melindungi dagu (guard)", "Langkah dasar: footwork maju, mundur, geser kiri-kanan"],
          },
          {
            number: 2,
            title: "Pukulan Lurus (Jab & Cross)",
          },
          {
            number: 3,
            title: "Kombinasi 1–2 & Heavy Bag Pertama",
          },
        ],
      },
      {
        week: 2,
        title: "Pukulan Power",
        lessons: [
          {
            number: 4,
            title: "Pukulan Hook (Depan & Belakang)",
          },
          {
            number: 5,
            title: "Pukulan Uppercut & Serangan Badan",
          },
          {
            number: 6,
            title: "Pertahanan Dasar (Block, Parry, Slip)",
          },
        ],
      },
      {
        week: 3,
        title: "Teknik & Strategi",
        lessons: [
          {
            number: 7,
            title: "Pengenalan Pad Work (3–4 Kombinasi)",
          },
          {
            number: 8,
            title: "Gerakan Menghindar Lanjutan (Roll / Bob & Weave)",
          },
          {
            number: 9,
            title: "Boxing Conditioning & Interval Training",
          },
        ],
      },
      {
        week: 4,
        title: "Aplikasi & Simulasi",
        lessons: [
          {
            number: 10,
            title: "Footwork Angles & Mengatur Ritme",
          },
          {
            number: 11,
            title: "Controlled Partner Drills (Tanpa Kontak Keras)",
          },
          {
            number: 12,
            title: "Simulasi Ronde Penuh & Finisher",
          },
        ],
      },
    ],
  },
  "muay-thai": {
    name: "Muay Thai",
    meta: "Kurikulum menyusul",
    weeks: [],
  },
};

export type MembershipCategory = "Pelajar" | "Umum";

// Pelajar Rp 250.000/bulan; Umum (Dewasa) Rp 350.000/bulan (Q18).
export const membershipMonthlyRates: Record<MembershipCategory, number> = {
  Pelajar: 250_000,
  Umum: 350_000,
};

export type MembershipPackage = {
  id: string;
  title: string;
  detail: string;
  months: number;
  category: MembershipCategory;
  price: number;
};

const membershipDurations = [
  {
    id: "1-bulan",
    title: "1 Bulan",
    detail: "12 pertemuan · mulai 1 Jan 2027",
    months: 1,
  },
  {
    id: "3-bulan",
    title: "3 Bulan",
    detail: "36 pertemuan · mulai 1 Jan 2027",
    months: 3,
  },
  {
    id: "6-bulan",
    title: "6 Bulan",
    detail: "72 pertemuan · mulai 1 Jan 2027",
    months: 6,
  },
];

export const userMembershipPackages: MembershipPackage[] = (
  Object.entries(membershipMonthlyRates) as [MembershipCategory, number][]
).flatMap(([category, monthlyRate]) =>
  membershipDurations.map((option) => ({
    ...option,
    category,
    price: monthlyRate * option.months,
  })),
);

export const userMembershipClasses = [
  {
    id: "boxing",
    name: "Boxing",
    schedule: "Sel · Kam · Sab",
  },
  {
    id: "muay-thai",
    name: "Muay Thai",
    schedule: "Sen · Rab · Jum",
  },
];

export type UserPaymentMethod = {
  id: "tunai" | "online";
  label: string;
  description: string;
  icon: "cash" | "card";
};

export const userPaymentMethods: UserPaymentMethod[] = [
  {
    id: "tunai",
    label: "Tunai di camp",
    description: "Bayar di camp, diverifikasi admin",
    icon: "cash",
  },
  {
    id: "online",
    label: "Bayar online",
    description: "Pembayaran online (contoh)",
    icon: "card",
  },
];

export const userQrBaseCode = "ABS-K4R2N9";

export const userClassChanges = scheduleChanges.filter(
  (change) =>
    change.classKey === userMember.classKey ||
    change.replacementClassKey === userMember.classKey,
);

export type UserNotification = {
  id: string;
  title: string;
  body: string;
  meta: string;
};

export const userNotifications: UserNotification[] = userClassChanges.map(
  (change) => ({
    id: change.id,
    title: `${change.type} · ${formatDateId(change.date)} · ${change.sessionLabel}`,
    body:
      change.type === "PINDAH JADWAL" && change.replacementDate
        ? `Sesi dipindah ke ${formatDateLongId(change.replacementDate)}${
            change.replacementSessionLabel
              ? ` · ${change.replacementSessionLabel}`
              : ""
          }. Alasan: ${change.reason}.`
        : `Sesi libur. Alasan: ${change.reason}.`,
    meta: `Dibuat ${change.createdLabel}`,
  }),
);
