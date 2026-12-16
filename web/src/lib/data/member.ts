import type { ClassKey } from "./dashboard";
import dummy from "./dummy.json";

export type MemberStatus =
  | "Aktif"
  | "Akan berakhir"
  | "Tidak aktif"
  | "Pending";
export type MemberCategory = "Umum" | "Pelajar";

export type MemberRecord = {
  id: string;
  name: string;
  initials: string;
  category: MemberCategory;
  classKey: ClassKey;
  periodStart: string;
  periodEnd: string;
  status: MemberStatus;
  whatsapp: string;
  memberSince: string;
  daysLeft?: number;
  history: { label: string; detail: string }[];
  email?: string;
  birthDate?: string;
  gender?: string;
  packageLabel?: string;
};

export const memberSummary = {
  total: 167,
  active: 122,
  expiring: 14,
  inactive: 31,
  pending: 5,
};

const karina: MemberRecord = {
  id: dummy.user.id,
  name: dummy.user.name,
  initials: dummy.user.initial,
  category: dummy.user.category as MemberCategory,
  classKey: dummy.user.classKey as ClassKey,
  periodStart: dummy.user.periodStart,
  periodEnd: dummy.user.membershipEnds,
  status: "Aktif",
  whatsapp: dummy.user.whatsapp,
  memberSince: dummy.user.memberSince,
  daysLeft: dummy.user.remainingDays,
  history: dummy.user.history,
};

export const memberRecords: MemberRecord[] = [
  ...(dummy.members as MemberRecord[]),
  karina,
];
