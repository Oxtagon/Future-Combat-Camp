import type { MemberCategory } from "./member";
import type { ClassKey } from "./dashboard";

export type VerificationKind =
  | "registration"
  | "attendance"
  | "visit"
  | "renewal"
  | "private-training";

export type VerificationItem = {
  id: string;
  kind: VerificationKind;
  code: string;
  name: string;
  initials: string;
  status: "Pending";
  dateLabel: string;
  timeLabel: string;
  shortDate: string;
  category: MemberCategory;
  classKey?: ClassKey;
  session?: string;
  whatsapp: string;
  proofLabel?: string;
  packageLabel?: string;
  packageMonths?: number;
  currentPeriod?: string;
  currentPeriodEndIso?: string;
  paymentMethodLabel?: string;
  preferredDateIso?: string;
  preferredTime?: string;
  notes?: string;
};

export const verificationTabs = [
  { id: "registration", label: "Pendaftaran" },
  { id: "attendance", label: "Absensi" },
  { id: "visit", label: "Visit" },
  { id: "renewal", label: "Perpanjangan" },
  { id: "private-training", label: "Private Training" },
] as const;

export const verificationItems: VerificationItem[] = [
  {
    id: "reg-kevin",
    kind: "registration",
    code: "REG-4F8K2A",
    name: "Kevin Hartono",
    initials: "KH",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "10.12",
    shortDate: "3 Des, 10.12",
    category: "Umum",
    whatsapp: "0812-8800-1234",
    proofLabel: "Tidak perlu",
  },
  {
    id: "reg-alya",
    kind: "registration",
    code: "REG-2H7P4B",
    name: "Alya Safitri",
    initials: "AS",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "09.40",
    shortDate: "3 Des, 09.40",
    category: "Pelajar",
    whatsapp: "0813-2211-4455",
    proofLabel: "Cukup verifikasi admin",
  },
  {
    id: "reg-rangga",
    kind: "registration",
    code: "REG-9Q3L6C",
    name: "Rangga Wijaya",
    initials: "RW",
    status: "Pending",
    dateLabel: "2 Des 2026",
    timeLabel: "20.15",
    shortDate: "2 Des, 20.15",
    category: "Umum",
    whatsapp: "0857-7788-1122",
    proofLabel: "Tidak perlu",
  },
  {
    id: "att-karina",
    kind: "attendance",
    code: "ABS-K4R2N9",
    name: "Karina",
    initials: "K",
    status: "Pending",
    dateLabel: "9 Des 2026",
    timeLabel: "18.58",
    shortDate: "9 Des, 18.58",
    category: "Umum",
    classKey: "muay-thai",
    session: "Sesi 1 · 19.00–21.00",
    whatsapp: "[NO. HP]",
  },
  {
    id: "att-andi",
    kind: "attendance",
    code: "ABS-7K2M9Q",
    name: "Andi Pratama",
    initials: "AP",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "19.04",
    shortDate: "3 Des, 19.04",
    category: "Umum",
    classKey: "boxing",
    session: "Sesi 1 · 19.00–21.00",
    whatsapp: "0812-3456-7801",
  },
  {
    id: "att-nadia",
    kind: "attendance",
    code: "ABS-3M8T5R",
    name: "Nadia Putri",
    initials: "NP",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "19.12",
    shortDate: "3 Des, 19.12",
    category: "Pelajar",
    classKey: "boxing",
    session: "Sesi 1 · 19.00–21.00",
    whatsapp: "0821-9988-7766",
  },
  {
    id: "att-siti",
    kind: "attendance",
    code: "ABS-6B2N8K",
    name: "Siti Rahma",
    initials: "SR",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "19.05",
    shortDate: "3 Des, 19.05",
    category: "Pelajar",
    classKey: "muay-thai",
    session: "Sesi 1 · 19.00–21.00",
    whatsapp: "0813-2211-8890",
  },
  {
    id: "visit-doni",
    kind: "visit",
    code: "VIS-8Y4Z2L",
    name: "Doni Kurniawan",
    initials: "DK",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "19.20",
    shortDate: "3 Des, 19.20",
    category: "Umum",
    whatsapp: "0857-1234-9090",
  },
  {
    id: "visit-salsa",
    kind: "visit",
    code: "VIS-5C1N7D",
    name: "Salsa Amelia",
    initials: "SA",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "18.50",
    shortDate: "3 Des, 18.50",
    category: "Pelajar",
    whatsapp: "0821-5566-3344",
  },
  {
    id: "ren-andi",
    kind: "renewal",
    code: "REN-6P3X9A",
    name: "Andi Pratama",
    initials: "AP",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "10.25",
    shortDate: "3 Des, 10.25",
    category: "Umum",
    classKey: "boxing",
    whatsapp: "0812-3456-7801",
    packageLabel: "3 Bulan",
    packageMonths: 3,
    currentPeriod: "11 Nov – 11 Des 2026",
    currentPeriodEndIso: "2026-12-11",
    paymentMethodLabel: "Tunai di camp",
  },
  {
    id: "ren-siti",
    kind: "renewal",
    code: "REN-2S8W4D",
    name: "Siti Rahma",
    initials: "SR",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "10.40",
    shortDate: "3 Des, 10.40",
    category: "Pelajar",
    classKey: "muay-thai",
    whatsapp: "0813-2211-8890",
    packageLabel: "1 Bulan",
    packageMonths: 1,
    currentPeriod: "12 Nov – 12 Des 2026",
    currentPeriodEndIso: "2026-12-12",
    paymentMethodLabel: "Tunai di camp",
  },
  {
    id: "prv-nadia",
    kind: "private-training",
    code: "PRV-2N8V5K",
    name: "Nadia Putri",
    initials: "NP",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "11.05",
    shortDate: "3 Des, 11.05",
    category: "Pelajar",
    classKey: "boxing",
    whatsapp: "0821-9988-7766",
    preferredDateIso: "2026-12-12",
    preferredTime: "16.00–17.00",
    notes: "Fokus footwork, guard, dan pad work ringan.",
  },
  {
    id: "prv-budi",
    kind: "private-training",
    code: "PRV-7B4H2M",
    name: "Budi Santoso",
    initials: "BS",
    status: "Pending",
    dateLabel: "3 Des 2026",
    timeLabel: "11.20",
    shortDate: "3 Des, 11.20",
    category: "Umum",
    classKey: "muay-thai",
    whatsapp: "0857-6655-4433",
    preferredDateIso: "2026-12-13",
    preferredTime: "10.00–11.00",
    notes: "Latihan clinch dan teknik bertahan.",
  },
];
