import { ApiError } from "./errors";

export type MemberCategory = "UMUM" | "PELAJAR";
export type ApprovalDecision = "APPROVED" | "REJECTED";

export const GENDERS = ["laki-laki", "perempuan"] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+0-9][0-9\s-]{6,19}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function requiredString(
  value: unknown,
  field: string,
  options: { min?: number; max?: number } = {},
): string {
  const min = options.min ?? 1;
  const max = options.max ?? 500;
  if (typeof value !== "string") {
    throw new ApiError(422, `${field} wajib diisi.`);
  }
  const text = value.trim();
  if (text.length < min) {
    throw new ApiError(422, `${field} minimal ${min} karakter.`);
  }
  if (text.length > max) {
    throw new ApiError(422, `${field} maksimal ${max} karakter.`);
  }
  return text;
}

export function optionalString(
  value: unknown,
  field: string,
  options: { max?: number } = {},
): string | null {
  if (value === undefined || value === null || value === "") return null;
  return requiredString(value, field, { min: 1, max: options.max ?? 500 });
}

export function requiredEmail(value: unknown, field = "Email"): string {
  const email = requiredString(value, field, { max: 254 }).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw new ApiError(422, `${field} tidak valid.`);
  }
  return email;
}

export function requiredPhone(value: unknown, field = "Nomor telepon"): string {
  const phone = requiredString(value, field, { max: 20 });
  if (!PHONE_PATTERN.test(phone)) {
    throw new ApiError(422, `${field} tidak valid.`);
  }
  return phone;
}

export function requiredDateOnly(value: unknown, field: string): Date {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    throw new ApiError(422, `${field} harus berformat YYYY-MM-DD.`);
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new ApiError(422, `${field} tidak valid.`);
  }
  return date;
}

export function requiredTime(value: unknown, field: string): string {
  const time = requiredString(value, field, { min: 5, max: 5 });
  if (!TIME_PATTERN.test(time)) {
    throw new ApiError(422, `${field} harus berformat HH:mm.`);
  }
  return time;
}

export function requiredInt(
  value: unknown,
  field: string,
  options: { min?: number; max?: number } = {},
): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new ApiError(422, `${field} harus berupa bilangan bulat.`);
  }
  if (options.min !== undefined && value < options.min) {
    throw new ApiError(422, `${field} minimal ${options.min}.`);
  }
  if (options.max !== undefined && value > options.max) {
    throw new ApiError(422, `${field} maksimal ${options.max}.`);
  }
  return value;
}

export function optionalInt(
  value: unknown,
  field: string,
  options: { min?: number; max?: number } = {},
): number | null {
  if (value === undefined || value === null || value === "") return null;
  return requiredInt(value, field, options);
}

export function requiredEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): T {
  if (typeof value !== "string") {
    throw new ApiError(422, `${field} wajib diisi.`);
  }
  const normalized = value.trim();
  const match = allowed.find((item) => item.toLowerCase() === normalized.toLowerCase());
  if (!match) {
    throw new ApiError(422, `${field} tidak valid.`);
  }
  return match;
}

export function optionalEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): T | null {
  if (value === undefined || value === null || value === "") return null;
  return requiredEnum(value, field, allowed);
}

export function requiredGender(value: unknown): string {
  return requiredEnum(value, "Jenis kelamin", GENDERS);
}

export function requiredCategory(value: unknown): MemberCategory {
  return requiredEnum(value, "Kategori", ["UMUM", "PELAJAR"] as const);
}

export function requiredDecision(value: unknown): ApprovalDecision {
  return requiredEnum(value, "Keputusan", ["APPROVED", "REJECTED"] as const);
}

export function requiredPassword(value: unknown, field = "Password"): string {
  const password = requiredString(value, field, { min: 8, max: 128 });
  return password;
}

export function parseDateOnlyValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function startOfUtcDay(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

export function addCalendarMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const targetFirst = new Date(Date.UTC(year, month + months, 1));
  const targetYear = targetFirst.getUTCFullYear();
  const targetMonth = targetFirst.getUTCMonth();
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, targetMonth, Math.min(day, lastDay)));
}

/** Satu bulan kalender inklusif: 1 Jan + 1 bulan berakhir 31 Jan. */
export function membershipPeriod(
  startDate: Date,
  months: number,
): { startDate: Date; endDate: Date } {
  const start = startOfUtcDay(startDate);
  return {
    startDate: start,
    endDate: addCalendarMonths(addDays(start, -1), months),
  };
}


