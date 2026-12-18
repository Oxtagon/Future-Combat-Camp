import type { ClassKey } from "./dashboard";
import dummy from "./dummy.json";

export type ClassSession = {
  id: string;
  label: string;
  time: string;
  filled: number;
  capacity: number;
  pending: number;
  note: string;
};

export type ClassAttendancePoint = {
  label: string;
  member: number;
  visit: number;
  total: number;
};

export type ClassOverview = {
  classKey: ClassKey;
  label: string;
  members: number;
  attendanceMonth: number;
  averageWeekly: number;
  sessions: ClassSession[];
  daily: ClassAttendancePoint[];
  weekly: ClassAttendancePoint[];
  monthly: ClassAttendancePoint[];
};

export type ScheduleChangeType = "LIBUR" | "PINDAH JADWAL";

export type ScheduleChange = {
  id: string;
  date: string;
  classKey: ClassKey;
  sessionLabel: string;
  type: ScheduleChangeType;
  replacementDate?: string;
  replacementClassKey?: ClassKey;
  replacementSessionLabel?: string;
  reason: string;
  createdLabel: string;
};

export const scheduleChanges: ScheduleChange[] = [
  {
    id: "chg-jumat-muaythai-1",
    date: "2026-12-11",
    classKey: "muay-thai",
    sessionLabel: "Sesi 1",
    type: "PINDAH JADWAL",
    replacementDate: "2026-12-12",
    replacementClassKey: "muay-thai",
    replacementSessionLabel: "Sesi 1",
    reason: "Coach ada kegiatan",
    createdLabel: "Rabu, 9 Des 2026 · 16.15",
  },
];

export const classOverviews: Record<ClassKey, ClassOverview> = {
  boxing: {
    classKey: "boxing",
    label: "Boxing",
    members: 66,
    attendanceMonth: 253,
    averageWeekly: 63,
    sessions: [
      {
        id: "boxing-1",
        label: "Sesi 1",
        time: "19.00–21.00",
        filled: 18,
        capacity: 20,
        pending: 1,
        note: "Sisa 2 tempat",
      },
      {
        id: "boxing-2",
        label: "Sesi 2",
        time: "21.00–23.00",
        filled: 20,
        capacity: 20,
        pending: 0,
        note: "Kuota 20 sudah terpakai. Kuota kembali jika QR ditolak atau kedaluwarsa.",
      },
    ],
    daily: [
      { label: "Kam 3", member: 9, visit: 1, total: 10 },
      { label: "Jum 4", member: 10, visit: 1, total: 11 },
      { label: "Sab 5", member: 11, visit: 1, total: 12 },
      { label: "Min 6", member: 0, visit: 0, total: 0 },
      { label: "Sen 7", member: 9, visit: 1, total: 10 },
      { label: "Sel 8", member: 10, visit: 1, total: 11 },
      { label: "Rab 9", member: 11, visit: 1, total: 12 },
    ],
    weekly: [
      { label: "Minggu 1", member: 52, visit: 6, total: 58 },
      { label: "Minggu 2", member: 58, visit: 6, total: 64 },
      { label: "Minggu 3", member: 56, visit: 5, total: 61 },
      { label: "Minggu 4", member: 64, visit: 6, total: 70 },
    ],
    monthly: [
      { label: "Jun", member: 207, visit: 15, total: 222 },
      { label: "Jul", member: 214, visit: 16, total: 230 },
      { label: "Agu", member: 209, visit: 14, total: 223 },
      { label: "Sep", member: 226, visit: 17, total: 243 },
      { label: "Okt", member: 231, visit: 18, total: 249 },
      { label: "Nov", member: 230, visit: 23, total: 253 },
    ],
  },
  "muay-thai": {
    classKey: "muay-thai",
    label: "Muay Thai",
    members: 56,
    attendanceMonth: 219,
    averageWeekly: 55,
    sessions: [
      {
        id: "muay-thai-1",
        label: "Sesi 1",
        time: "19.00–21.00",
        filled: 12,
        capacity: 20,
        pending: 0,
        note: "Sisa 8 tempat",
      },
      {
        id: "muay-thai-2",
        label: "Sesi 2",
        time: "21.00–23.00",
        filled: 17,
        capacity: 20,
        pending: 0,
        note: "Sisa 3 tempat",
      },
    ],
    daily: [
      { label: "Kam 3", member: 8, visit: 1, total: 9 },
      { label: "Jum 4", member: 8, visit: 1, total: 9 },
      { label: "Sab 5", member: 9, visit: 1, total: 10 },
      { label: "Min 6", member: 0, visit: 0, total: 0 },
      { label: "Sen 7", member: 8, visit: 1, total: 9 },
      { label: "Sel 8", member: 9, visit: 1, total: 10 },
      { label: "Rab 9", member: 9, visit: 1, total: 10 },
    ],
    weekly: [
      { label: "Minggu 1", member: 43, visit: 6, total: 49 },
      { label: "Minggu 2", member: 49, visit: 6, total: 55 },
      { label: "Minggu 3", member: 46, visit: 6, total: 52 },
      { label: "Minggu 4", member: 57, visit: 6, total: 63 },
    ],
    monthly: [
      { label: "Jun", member: 181, visit: 12, total: 193 },
      { label: "Jul", member: 188, visit: 13, total: 201 },
      { label: "Agu", member: 183, visit: 12, total: 195 },
      { label: "Sep", member: 195, visit: 15, total: 210 },
      { label: "Okt", member: 201, visit: 16, total: 217 },
      { label: "Nov", member: 195, visit: 24, total: 219 },
    ],
  },
};

export type RecapStatus = "Approved" | "Pending" | "Rejected";

export type AttendanceRecapRow = {
  id: string;
  name: string;
  initials: string;
  classKey: ClassKey;
  session: string;
  time: string;
  status: RecapStatus;
  admin: string | null;
  note: string;
};

export const attendanceRecap: AttendanceRecapRow[] = [
  {
    id: "recap-andi",
    name: "Andi Pratama",
    initials: "AP",
    classKey: "boxing",
    session: "Sesi 1",
    time: "19.04",
    status: "Approved",
    admin: "Rani",
    note: "—",
  },
  {
    id: "recap-rizky",
    name: "Rizky Maulana",
    initials: "RM",
    classKey: "boxing",
    session: "Sesi 1",
    time: "19.08",
    status: "Approved",
    admin: "Rani",
    note: "—",
  },
  {
    id: "recap-nadia",
    name: "Nadia Putri",
    initials: "NP",
    classKey: "boxing",
    session: "Sesi 1",
    time: "19.12",
    status: "Pending",
    admin: null,
    note: "Menunggu verifikasi",
  },
  {
    id: "recap-budi",
    name: "Budi Santoso",
    initials: "BS",
    classKey: "boxing",
    session: "Sesi 2",
    time: "21.03",
    status: "Approved",
    admin: "Dimas",
    note: "—",
  },
  {
    id: "recap-siti",
    name: "Siti Rahma",
    initials: "SR",
    classKey: "muay-thai",
    session: "Sesi 1",
    time: "19.05",
    status: "Approved",
    admin: "Rani",
    note: "—",
  },
  {
    id: "recap-karina",
    name: dummy.user.name,
    initials: dummy.user.initial,
    classKey: dummy.user.classKey as ClassKey,
    session: "Sesi 1",
    time: "—",
    status: "Pending",
    admin: null,
    note: "Absen belum dipindai",
  },
  {
    id: "recap-maya",
    name: "Maya Sari",
    initials: "MS",
    classKey: "muay-thai",
    session: "Sesi 1",
    time: "19.15",
    status: "Pending",
    admin: null,
    note: "Menunggu verifikasi",
  },
  {
    id: "recap-fajar",
    name: "Fajar Nugroho",
    initials: "FN",
    classKey: "muay-thai",
    session: "Sesi 2",
    time: "21.02",
    status: "Approved",
    admin: "Dimas",
    note: "—",
  },
  {
    id: "recap-dewi",
    name: "Dewi Lestari",
    initials: "DL",
    classKey: "muay-thai",
    session: "Sesi 2",
    time: "21.10",
    status: "Approved",
    admin: "Rani",
    note: "—",
  },
];
