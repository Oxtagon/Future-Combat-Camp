const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const MONTH_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const DAY_LONG = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

const MONTH_LOOKUP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  agt: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  des: 11,
  dec: 11,
};

export function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Parses display dates such as "11 Des 2026" or "1 Des 2026". */
export function parseDisplayDateId(value: string): Date | null {
  const match = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(value.trim());
  if (!match) return null;

  const month = MONTH_LOOKUP[match[2].toLowerCase().slice(0, 3)];
  const day = Number(match[1]);
  const year = Number(match[3]);
  if (month === undefined) return null;

  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function formatDateId(value: string | Date): string {
  const date = typeof value === "string" ? parseIsoDate(value) : value;
  if (!date) return typeof value === "string" ? value : "";

  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateLongId(value: string | Date): string {
  const date = typeof value === "string" ? parseIsoDate(value) : value;
  if (!date) return typeof value === "string" ? value : "";

  return `${DAY_LONG[date.getDay()]}, ${formatDateId(date)}`;
}

export function formatPeriodId(startIso: string, endIso: string): string {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return `${startIso} – ${endIso}`;

  const startLabel =
    start.getFullYear() === end.getFullYear()
      ? `${start.getDate()} ${MONTH_SHORT[start.getMonth()]}`
      : formatDateId(start);

  return `${startLabel} – ${formatDateId(end)}`;
}

export function addDaysIso(value: string, days: number): string {
  const date = parseIsoDate(value);
  if (!date) return value;

  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** Adds calendar months while clamping to the last day of the target month. */
export function addMonthsClamped(value: string, months: number): string {
  const date = parseIsoDate(value);
  if (!date) return value;

  const day = date.getDate();
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0,
  ).getDate();
  target.setDate(Math.min(day, lastDay));

  return toIsoDate(target);
}

/**
 * Q2/Q3: new period starts after the current end date and lasts the selected
 * number of calendar months.
 */
export function calculateRenewalPeriod(
  currentEndIso: string,
  months: number,
): { startIso: string; endIso: string; label: string } {
  const startIso = addDaysIso(currentEndIso, 1);
  const endIso = addMonthsClamped(currentEndIso, months);

  return {
    startIso,
    endIso,
    label: formatPeriodId(startIso, endIso),
  };
}

export { MONTH_LONG };
