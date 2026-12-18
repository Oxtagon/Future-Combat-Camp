import dummy from "./dummy.json";

export type ClassKey = "boxing" | "muay-thai";

export type DashboardMeta = {
  title: string;
  subtitle: string;
  period: string;
};

export type Kpi = {
  id: string;
  label: string;
  value: number;
  valueKind: "number" | "currency";
  change: number;
  trend: "up" | "down";
  detail: string;
  icon: "members" | "attendance" | "income" | "expense";
  tone: "green" | "blue" | "teal" | "orange";
};

export type AttendancePoint = {
  label: string;
  boxing: number;
  boxingVisit: number;
  muayThai: number;
  muayThaiVisit: number;
};

export type MoneyPoint = {
  label: string;
  income: number;
  expense: number;
};

export type VerificationQueue = {
  id: string;
  label: string;
  count: number;
  tone: "purple" | "blue" | "orange";
};

export type IncomeSource = {
  id: string;
  label: string;
  amount: number;
  tone: "membership-general" | "membership-student" | "visit-general" | "visit-student";
};

export const dashboardMeta: DashboardMeta = {
  title: "Ringkasan FCC",
  subtitle:
    "Future Combat Camp · Boxing dan Muay Thai · November 2026 · data contoh",
  period: "November 2026",
};

export const dashboardToday = {
  iso: dummy.today.iso,
  label: dummy.today.longDate,
};

export const kpis: Kpi[] = [
  {
    id: "active-members",
    label: "Member aktif",
    value: 122,
    valueKind: "number",
    change: 6,
    trend: "up",
    detail: "Boxing 66 · Muay Thai 56",
    icon: "members",
    tone: "green",
  },
  {
    id: "attendance",
    label: "Absensi bulan ini",
    value: 472,
    valueKind: "number",
    change: 11,
    trend: "up",
    detail: "Boxing 253 · Muay Thai 219",
    icon: "attendance",
    tone: "blue",
  },
  {
    id: "income",
    label: "Uang masuk",
    value: 48_500_000,
    valueKind: "currency",
    change: 5,
    trend: "up",
    detail: "Renew 18 · Baru 9 · Visit 14",
    icon: "income",
    tone: "teal",
  },
  {
    id: "expense",
    label: "Uang keluar",
    value: 21_200_000,
    valueKind: "currency",
    change: 4,
    trend: "down",
    detail: "Cashflow bersih Rp 27,3 jt",
    icon: "expense",
    tone: "orange",
  },
];

export const attendanceWeekly: AttendancePoint[] = [
  { label: "Minggu 1", boxing: 52, boxingVisit: 6, muayThai: 43, muayThaiVisit: 6 },
  { label: "Minggu 2", boxing: 58, boxingVisit: 6, muayThai: 49, muayThaiVisit: 6 },
  { label: "Minggu 3", boxing: 56, boxingVisit: 5, muayThai: 46, muayThaiVisit: 6 },
  { label: "Minggu 4", boxing: 64, boxingVisit: 6, muayThai: 57, muayThaiVisit: 6 },
];

export const attendanceMonthly: AttendancePoint[] = [
  { label: "Jun", boxing: 165, boxingVisit: 15, muayThai: 138, muayThaiVisit: 12 },
  { label: "Jul", boxing: 174, boxingVisit: 16, muayThai: 147, muayThaiVisit: 13 },
  { label: "Agu", boxing: 186, boxingVisit: 14, muayThai: 158, muayThaiVisit: 12 },
  { label: "Sep", boxing: 193, boxingVisit: 17, muayThai: 165, muayThaiVisit: 15 },
  { label: "Okt", boxing: 212, boxingVisit: 18, muayThai: 184, muayThaiVisit: 16 },
  { label: "Nov", boxing: 230, boxingVisit: 23, muayThai: 195, muayThaiVisit: 24 },
];

export const moneyThisMonth: MoneyPoint[] = [
  { label: "Minggu 1", income: 10_000_000, expense: 5_000_000 },
  { label: "Minggu 2", income: 12_000_000, expense: 5_200_000 },
  { label: "Minggu 3", income: 12_500_000, expense: 5_500_000 },
  { label: "Minggu 4", income: 14_000_000, expense: 5_500_000 },
];

export const verificationQueue: VerificationQueue[] = [
  { id: "registration", label: "Verifikasi pendaftaran", count: 3, tone: "purple" },
  { id: "renewal", label: "Verifikasi perpanjangan", count: 2, tone: "blue" },
  { id: "private-training", label: "Verifikasi private", count: 2, tone: "orange" },
];

export const incomeSources: IncomeSource[] = [
  {
    id: "membership-general",
    label: "Membership Umum",
    amount: 20_000_000,
    tone: "membership-general",
  },
  {
    id: "membership-student",
    label: "Membership Pelajar",
    amount: 11_500_000,
    tone: "membership-student",
  },
  {
    id: "visit",
    label: "Visit",
    amount: 13_000_000,
    tone: "visit-general",
  },
  {
    id: "private-training",
    label: "Private Training",
    amount: 4_000_000,
    tone: "visit-student",
  },
];
