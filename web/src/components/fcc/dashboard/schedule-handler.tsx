"use client";

import { useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CellToCardCalendarExpansion, type CellToCardCalendarEvent, type CellToCardLegendItem, type CalendarEventAccent, type CalendarEventStatus } from "@/components/ui/cell-to-card-calendar-expansion";
import { apiPostJson } from "@/lib/dashboard-client";
import { addDaysIso, formatDateId, formatDateLongId, parseIsoDate, toIsoDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { DashboardCard } from "./ui";
import { Field, Notice, SelectField, fieldClassName } from "./page-ui";

export type AdminScheduleClass = {
  id: string;
  jenis: string;
  status: string;
};

export type AdminScheduleSession = {
  id: string;
  classId: string;
  class: { id: string; jenis: string };
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  status: string;
  quotaUsed: number;
  quotaLeft: number;
};

type AdminScheduleSessionRef = {
  id: string;
  classId: string;
  class: { id: string; jenis: string };
  date: string;
  startTime: string;
  endTime: string;
  status: string;
};

export type AdminScheduleChange = {
  id: string;
  originalSessionId: string;
  originalSession: AdminScheduleSessionRef;
  type: "LIBUR" | "PINDAH_JADWAL";
  replacementSessionId: string | null;
  replacementSession: AdminScheduleSessionRef | null;
  reason: string;
  adminId: string;
  admin: { id: string; name: string };
  createdAt: string;
};

type NoticeState = { tone: "success" | "info" | "error"; text: string };

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const ACCENT_COLOR: Record<CalendarEventAccent, string> = {
  boxing: "#dc2626",
  "muay-thai": "#2563eb",
  attended: "#16a34a",
  mixed: "#7c3aed",
  holiday: "#64748b",
};

const CALENDAR_LEGEND: CellToCardLegendItem[] = [
  { label: "Boxing", accent: "boxing" },
  { label: "Muay Thai", accent: "muay-thai" },
  { label: "Campuran", accent: "mixed" },
  { label: "Libur (Minggu)", accent: "holiday" },
];

function classAccentKey(jenis: string): "boxing" | "muay-thai" | null {
  const value = jenis.toLowerCase();
  if (value.includes("boxing")) return "boxing";
  if (value.includes("muay") || value.includes("thai")) return "muay-thai";
  return null;
}

function defaultAccentForDate(date: Date): CalendarEventAccent {
  const weekday = date.getDay();
  if (weekday === 0) return "holiday";
  return weekday % 2 === 1 ? "muay-thai" : "boxing";
}

function classColor(jenis: string) {
  const key = classAccentKey(jenis);
  return key ? ACCENT_COLOR[key] : "var(--muted-foreground)";
}

function apiDateOnly(value: string) {
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : value;
}

function timeRange(startTime: string, endTime: string) {
  return `${startTime}–${endTime}`;
}

export function FccScheduleHandler({ classes, sessions, changes, todayIso, onRefresh }: { classes: AdminScheduleClass[]; sessions: AdminScheduleSession[]; changes: AdminScheduleChange[]; todayIso: string; onRefresh: () => Promise<void> }) {
  const todayDate = parseIsoDate(todayIso) ?? new Date();
  const [cursor, setCursor] = useState<{ year: number; month: number } | null>(null);
  const view = cursor ?? { year: todayDate.getFullYear(), month: todayDate.getMonth() };

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [changeType, setChangeType] = useState<"LIBUR" | "PINDAH_JADWAL">("LIBUR");
  const [reason, setReason] = useState("");
  const [replacementClassId, setReplacementClassId] = useState("");
  const [replacementDate, setReplacementDate] = useState("");
  const [replacementStart, setReplacementStart] = useState("");
  const [replacementEnd, setReplacementEnd] = useState("");
  const [sheetNotice, setSheetNotice] = useState<NoticeState | null>(null);
  const [pageNotice, setPageNotice] = useState<NoticeState | null>(null);
  const [saving, setSaving] = useState(false);

  const changeByOriginal = new Map(changes.map((change) => [change.originalSessionId, change]));
  const changeByReplacement = new Map(changes.filter((change) => change.replacementSessionId).map((change) => [change.replacementSessionId as string, change]));

  const sortedSessions = [...sessions].sort((a, b) => apiDateOnly(a.date).localeCompare(apiDateOnly(b.date)) || a.startTime.localeCompare(b.startTime));

  const monthSessions = sortedSessions.filter((session) => {
    const date = parseIsoDate(apiDateOnly(session.date));
    return date && date.getFullYear() === view.year && date.getMonth() === view.month;
  });

  const daySessions = sheetDate ? sortedSessions.filter((session) => apiDateOnly(session.date) === sheetDate) : [];

  const activeClasses = classes.filter((item) => item.status === "ACTIVE");

  function shiftMonth(delta: number) {
    const next = new Date(view.year, view.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  }

  function openSheetForDate(dateIso: string) {
    const list = sortedSessions.filter((session) => apiDateOnly(session.date) === dateIso);
    const firstAvailable = list.find((session) => !changeByOriginal.has(session.id)) ?? list[0];
    const defaultClassId = activeClasses.find((item) => item.id === firstAvailable?.classId)?.id ?? activeClasses[0]?.id ?? firstAvailable?.classId ?? "";

    setSheetDate(dateIso);
    setSelectedSessionId(firstAvailable && !changeByOriginal.has(firstAvailable.id) ? firstAvailable.id : "");
    setChangeType("LIBUR");
    setReason("");
    setReplacementClassId(defaultClassId);
    setReplacementDate(addDaysIso(dateIso, 1));
    setReplacementStart(firstAvailable?.startTime ?? "18:00");
    setReplacementEnd(firstAvailable?.endTime ?? "20:00");
    setSheetNotice(null);
    setPageNotice(null);
    setSheetOpen(true);
  }

  function selectOriginalSession(sessionId: string) {
    const next = sortedSessions.find((session) => session.id === sessionId);
    if (!next) return;
    setSelectedSessionId(sessionId);
    setReplacementClassId(activeClasses.find((item) => item.id === next.classId)?.id ?? activeClasses[0]?.id ?? next.classId);
    setReplacementDate(sheetDate ? addDaysIso(sheetDate, 1) : addDaysIso(apiDateOnly(next.date), 1));
    setReplacementStart(next.startTime);
    setReplacementEnd(next.endTime);
    setSheetNotice(null);
  }

  async function saveScheduleChange() {
    if (saving) return;

    const original = daySessions.find((session) => session.id === selectedSessionId);
    if (!original) {
      setSheetNotice({ tone: "error", text: "Pilih sesi asli yang akan diubah." });
      return;
    }
    if (changeByOriginal.has(original.id)) {
      setSheetNotice({ tone: "error", text: "Sesi ini sudah memiliki perubahan jadwal." });
      return;
    }

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 3) {
      setSheetNotice({ tone: "error", text: "Alasan perubahan minimal 3 karakter." });
      return;
    }

    const payload: Record<string, unknown> = {
      originalSessionId: original.id,
      type: changeType,
      reason: trimmedReason,
    };

    if (changeType === "PINDAH_JADWAL") {
      if (!replacementClassId) {
        setSheetNotice({ tone: "error", text: "Pilih kelas pengganti." });
        return;
      }
      if (!parseIsoDate(replacementDate)) {
        setSheetNotice({ tone: "error", text: "Isi tanggal pengganti dengan benar." });
        return;
      }
      if (!TIME_PATTERN.test(replacementStart) || !TIME_PATTERN.test(replacementEnd)) {
        setSheetNotice({ tone: "error", text: "Isi jam mulai dan jam selesai pengganti." });
        return;
      }
      if (replacementStart >= replacementEnd) {
        setSheetNotice({ tone: "error", text: "Jam selesai harus setelah jam mulai." });
        return;
      }
      if (apiDateOnly(original.date) === replacementDate && original.classId === replacementClassId && original.startTime === replacementStart && original.endTime === replacementEnd) {
        setSheetNotice({
          tone: "error",
          text: "Jadwal pengganti harus berbeda dari sesi asli.",
        });
        return;
      }
      payload.replacement = {
        classId: replacementClassId,
        date: replacementDate,
        startTime: replacementStart,
        endTime: replacementEnd,
      };
    }

    setSaving(true);
    setSheetNotice(null);
    try {
      await apiPostJson("/api/admin/schedule-changes", payload);
      let refreshFailed = false;
      try {
        await onRefresh();
      } catch {
        refreshFailed = true;
      }
      setSheetOpen(false);
      setPageNotice(
        refreshFailed ?
          {
            tone: "info",
            text: "Perubahan jadwal tersimpan, tetapi kalender gagal dimuat ulang. Muat ulang halaman untuk melihat data terbaru.",
          }
        : {
            tone: "success",
            text: "Perubahan jadwal tersimpan dan tercatat di audit log.",
          },
      );
    } catch (err: unknown) {
      setSheetNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan perubahan jadwal.",
      });
    } finally {
      setSaving(false);
    }
  }

  const events: CellToCardCalendarEvent[] = [];
  const sessionsByDate = new Map<string, AdminScheduleSession[]>();
  for (const session of monthSessions) {
    const key = apiDateOnly(session.date);
    const list = sessionsByDate.get(key);
    if (list) list.push(session);
    else sessionsByDate.set(key, [session]);
  }

  for (const [dateIso, list] of sessionsByDate) {
    const date = parseIsoDate(dateIso);
    if (!date) continue;

    const ordered = [...list].sort((a, b) => a.startTime.localeCompare(b.startTime));
    const classNames = Array.from(new Set(ordered.map((session) => session.class.jenis)));
    const keys = new Set(ordered.map((session) => classAccentKey(session.class.jenis)).filter((key): key is "boxing" | "muay-thai" => key !== null));
    const hasChange = ordered.some((session) => changeByOriginal.has(session.id) || changeByReplacement.has(session.id));
    const accent: CalendarEventAccent =
      date.getDay() === 0 ? "holiday"
      : hasChange || classNames.length > 1 ? "mixed"
      : keys.size === 1 ? Array.from(keys)[0]
      : defaultAccentForDate(date);
    const status: CalendarEventStatus =
      dateIso < todayIso ? "present"
      : dateIso > todayIso ? "upcoming"
      : "today";

    const details = ordered.map((session) => {
      let line = `${session.class.jenis} ${timeRange(session.startTime, session.endTime)} (${session.quotaUsed}/${session.capacity} peserta)`;
      const change = changeByOriginal.get(session.id);
      if (change?.type === "LIBUR") {
        line += " · LIBUR";
      } else if (change?.type === "PINDAH_JADWAL") {
        const replacement = change.replacementSession;
        line += replacement ? ` · PINDAH ke ${formatDateId(apiDateOnly(replacement.date))} ${timeRange(replacement.startTime, replacement.endTime)} (${replacement.class.jenis})` : " · PINDAH JADWAL";
      }
      if (changeByReplacement.has(session.id)) line += " · Sesi pengganti";
      return line;
    });

    events.push({
      date: date.getDate(),
      title: classNames.length > 1 ? "Campuran" : (classNames[0] ?? "Jadwal kelas"),
      description: details.join(" · "),
      badge: `${ordered.length} sesi${classNames.length > 1 ? " · Campuran" : ""}${hasChange ? " · Ada perubahan" : ""}`,
      status,
      accent,
      weekLabel: hasChange ? "Perubahan jadwal" : "Jadwal kelas",
      action: {
        label: "Kelola jadwal",
        onClick: () => openSheetForDate(dateIso),
      },
    });
  }

  const todayDay = view.year === todayDate.getFullYear() && view.month === todayDate.getMonth() ? todayDate.getDate() : undefined;

  const daysInViewMonth = new Date(view.year, view.month + 1, 0).getDate();
  const dayAccents: Record<number, CalendarEventAccent> = {};
  for (let day = 1; day <= daysInViewMonth; day += 1) {
    dayAccents[day] = defaultAccentForDate(new Date(view.year, view.month, day));
  }

  const dayChanges = sheetDate ? changes.filter((change) => apiDateOnly(change.originalSession.date) === sheetDate) : [];

  return (
    <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#dc2626] via-[#7c3aed] to-[#2563eb] text-white shadow-[0_8px_20px_rgba(124,58,237,0.25)]">
          <CalendarDays className="size-5" />
        </span>
        <h3 className="bg-gradient-to-r from-[#dc2626] via-[#7c3aed] to-[#2563eb] bg-clip-text text-2xl font-semibold tracking-tight text-transparent">Penanganan jadwal</h3>
      </div>

      {pageNotice ?
        <div className="mt-4">
          <Notice tone={pageNotice.tone}>{pageNotice.text}</Notice>
        </div>
      : null}

      <div className="mt-4">
        <CellToCardCalendarExpansion
          year={view.year}
          month={view.month}
          today={todayDay}
          dayAccents={dayAccents}
          events={events}
          onEmptyDateClick={(day) => openSheetForDate(toIsoDate(new Date(view.year, view.month, day)))}
          eyebrow="Jadwal kelas"
          legend={CALENDAR_LEGEND}
          onPreviousMonth={() => shiftMonth(-1)}
          onNextMonth={() => shiftMonth(1)}
        />
        {events.length === 0 ?
          <p className="mt-3 text-center text-xs text-muted-foreground">Belum ada sesi pada bulan ini.</p>
        : null}
      </div>

      <div className="mt-5 border-t border-border/60 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-medium">Perubahan jadwal terbaru</h4>
          <span className="text-xs text-muted-foreground">{changes.length} tercatat</span>
        </div>
        {changes.length === 0 ?
          <p className="mt-2 text-sm text-muted-foreground">Belum ada perubahan jadwal.</p>
        : <ul className="mt-3 grid max-h-80 gap-2.5 overflow-y-auto pr-1">
            {changes.map((change) => {
              const originalDate = apiDateOnly(change.originalSession.date);
              const replacementDateValue = change.replacementSession ? apiDateOnly(change.replacementSession.date) : null;
              return (
                <li key={change.id} className="min-w-0 rounded-2xl border border-border/60 bg-white p-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: classColor(change.originalSession.class.jenis) }}>
                      <span className="size-2 rounded-full" style={{ backgroundColor: classColor(change.originalSession.class.jenis) }} />
                      {change.type === "LIBUR" ? "Libur" : "Pindah jadwal"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateLongId(originalDate)} · {timeRange(change.originalSession.startTime, change.originalSession.endTime)} · {change.originalSession.class.jenis}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{change.reason}</p>
                  {change.type === "PINDAH_JADWAL" && change.replacementSession && replacementDateValue ?
                    <p className="mt-1 text-xs text-muted-foreground">
                      Pengganti: {formatDateLongId(replacementDateValue)} · {timeRange(change.replacementSession.startTime, change.replacementSession.endTime)} · {change.replacementSession.class.jenis}
                    </p>
                  : null}
                </li>
              );
            })}
          </ul>
        }
      </div>

      <Sheet
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!saving) setSheetOpen(open);
        }}>
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto overscroll-contain rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-foreground shadow-[0_24px_70px_rgba(8,18,74,0.28)]">
          <SheetHeader className="gap-0 p-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <SheetTitle className="text-xl font-semibold tracking-tight">Kelola jadwal</SheetTitle>
                <SheetDescription className="mt-1 text-sm text-muted-foreground">{sheetDate ? formatDateLongId(sheetDate) : ""}</SheetDescription>
              </div>
              <SheetClose
                render={
                  <button type="button" aria-label="Tutup form perubahan jadwal" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]">
                    <X className="size-5" />
                  </button>
                }
              />
            </div>
          </SheetHeader>

          <div className="mt-5 space-y-3">
            {daySessions.length === 0 ?
              <Notice tone="info">Tidak ada sesi pada tanggal ini.</Notice>
            : null}

            <Field label="Sesi asli">
              <SelectField
                value={selectedSessionId}
                onChange={selectOriginalSession}
                label="Pilih sesi asli"
                placeholder="Pilih sesi"
                options={daySessions.map((session) => {
                  const changed = changeByOriginal.has(session.id);
                  return {
                    value: session.id,
                    disabled: changed,
                    label: `${session.class.jenis} · ${timeRange(session.startTime, session.endTime)}${changed ? " (sudah diubah)" : ""}`,
                  };
                })}
              />
            </Field>

            {daySessions.length > 0 && dayChanges.length > 0 ?
              <p className="text-xs text-muted-foreground">{dayChanges.length} sesi pada tanggal ini sudah memiliki perubahan jadwal.</p>
            : null}

            <Field label="Jenis perubahan">
              <div className="flex gap-2">
                {(
                  [
                    { value: "LIBUR", label: "Libur" },
                    { value: "PINDAH_JADWAL", label: "Pindah jadwal" },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={changeType === option.value}
                    onClick={() => {
                      setChangeType(option.value);
                      setSheetNotice(null);
                    }}
                    className={cn(
                      "h-11 flex-1 rounded-full text-sm font-medium transition-colors",
                      changeType === option.value ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground",
                    )}>
                    {option.label}
                  </button>
                ))}
              </div>
            </Field>

            {changeType === "PINDAH_JADWAL" ?
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Tanggal pengganti">
                    <input type="date" value={replacementDate} onChange={(event) => setReplacementDate(event.target.value)} className={fieldClassName} />
                  </Field>
                  <Field label="Kelas pengganti">
                    <SelectField
                      value={replacementClassId}
                      onChange={setReplacementClassId}
                      label="Pilih kelas pengganti"
                      placeholder="Pilih kelas"
                      options={activeClasses.map((item) => ({
                        value: item.id,
                        label: item.jenis,
                      }))}
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Jam mulai pengganti">
                    <input type="time" value={replacementStart} onChange={(event) => setReplacementStart(event.target.value)} className={fieldClassName} />
                  </Field>
                  <Field label="Jam selesai pengganti">
                    <input type="time" value={replacementEnd} onChange={(event) => setReplacementEnd(event.target.value)} className={fieldClassName} />
                  </Field>
                </div>
              </>
            : null}

            <Field label="Alasan perubahan (wajib)">
              <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} maxLength={500} placeholder="Contoh: Coach berhalangan, sesi dipindahkan" className={cn(fieldClassName, "h-auto py-3")} />
            </Field>

            {sheetNotice ?
              <Notice tone={sheetNotice.tone}>{sheetNotice.text}</Notice>
            : null}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
              <Button type="button" variant="outline" className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium" onClick={() => setSheetOpen(false)}>
                Batal
              </Button>
              <Button type="button" disabled={saving || !selectedSessionId} className="h-12 flex-1 rounded-full text-sm font-medium" onClick={saveScheduleChange}>
                {saving ? "Menyimpan..." : "Simpan perubahan"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Perubahan jadwal belum mengubah kuota, absensi, atau memindahkan peserta otomatis (menunggu Q20).</p>
          </div>
        </SheetContent>
      </Sheet>
    </DashboardCard>
  );
}
