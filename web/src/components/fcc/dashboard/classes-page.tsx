"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  attendanceRecap,
  classOverviews,
  scheduleChanges as initialScheduleChanges,
  type RecapStatus,
  type ScheduleChange,
  type ScheduleChangeType,
} from "@/lib/data/classes";
import { dashboardToday, type ClassKey } from "@/lib/data/dashboard";
import {
  addDaysIso,
  formatDateId,
  formatDateLongId,
  parseIsoDate,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import { ClassAttendanceBarChart } from "./charts";
import {
  AvatarInitials,
  Badge,
  DashboardCard,
  EmptyState,
  ProgressBar,
  SegmentedPills,
} from "./ui";
import {
  ChartLegendItem,
  ExportButton,
  Field,
  FilterPill,
  Notice,
  PageBottomSpace,
  PageHeader,
  SelectField,
  fieldClassName,
} from "./page-ui";

const classStyle = {
  boxing: {
    label: "Boxing",
    color: "var(--fcc-boxing)",
    tone: "boxing" as const,
  },
  "muay-thai": {
    label: "Muay Thai",
    color: "var(--fcc-muaythai)",
    tone: "muaythai" as const,
  },
};

export function FccClassesPage() {
  const [classKey, setClassKey] = useState<ClassKey>("boxing");
  const [range, setRange] = useState<"this-month" | "all">("this-month");
  const [sessionOverrides, setSessionOverrides] = useState<
    Record<string, number>
  >({});
  const [selectedSessionId, setSelectedSessionId] = useState("boxing-1");
  const [date, setDate] = useState(dashboardToday.iso);
  const [capacity, setCapacity] = useState("20");
  const [sessionNotice, setSessionNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const tomorrowIso = addDaysIso(dashboardToday.iso, 1);
  const [scheduleChangeList, setScheduleChangeList] =
    useState<ScheduleChange[]>(initialScheduleChanges);
  const [changeDate, setChangeDate] = useState(dashboardToday.iso);
  const [changeSessionLabel, setChangeSessionLabel] = useState("Sesi 1");
  const [changeType, setChangeType] = useState<ScheduleChangeType>("LIBUR");
  const [replacementDate, setReplacementDate] = useState(tomorrowIso);
  const [replacementClassKey, setReplacementClassKey] =
    useState<ClassKey>("boxing");
  const [replacementSession, setReplacementSession] = useState("Sesi 1");
  const [changeReason, setChangeReason] = useState("");
  const [changeNotice, setChangeNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [recapRows, setRecapRows] = useState(attendanceRecap);
  const [correctionMemberId, setCorrectionMemberId] = useState("recap-nadia");
  const [correctionStatus, setCorrectionStatus] =
    useState<Exclude<RecapStatus, "Pending">>("Approved");
  const [correctionReason, setCorrectionReason] = useState("");
  const [correctionNotice, setCorrectionNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const overview = classOverviews[classKey];
  const selectedSession =
    overview.sessions.find((session) => session.id === selectedSessionId) ??
    overview.sessions[0];
  const classRecap = useMemo(
    () => recapRows.filter((row) => row.classKey === classKey),
    [classKey, recapRows],
  );

  function changeClass(next: ClassKey) {
    const firstSession = classOverviews[next].sessions[0];
    setClassKey(next);
    setSelectedSessionId(firstSession.id);
    setCapacity(
      String(sessionOverrides[firstSession.id] ?? firstSession.capacity),
    );
    setSessionNotice(null);
    setChangeSessionLabel(firstSession.label);
    setReplacementClassKey(next);
    setReplacementSession(firstSession.label);
    setChangeNotice(null);
    const firstRecap = recapRows.find((row) => row.classKey === next);
    setCorrectionMemberId(firstRecap?.id ?? "");
    setCorrectionReason("");
    setCorrectionNotice(null);
  }

  function changeSession(id: string) {
    const session = overview.sessions.find((item) => item.id === id);
    if (!session) return;
    setSelectedSessionId(id);
    setCapacity(String(sessionOverrides[id] ?? session.capacity));
    setSessionNotice(null);
  }

  function saveSession() {
    const value = Number(capacity);
    if (!Number.isFinite(value) || value < 1 || value > 20) {
      setSessionNotice({
        tone: "error",
        text: "Kapasitas harus antara 1 dan 20.",
      });
      return;
    }
    if (value < selectedSession.filled) {
      setSessionNotice({
        tone: "error",
        text: `Kapasitas tidak boleh kurang dari ${selectedSession.filled} peserta yang sudah terisi.`,
      });
      return;
    }

    setSessionOverrides((current) => ({
      ...current,
      [selectedSession.id]: value,
    }));
    setSessionNotice({
      tone: "success",
      text: `Kapasitas ${selectedSession.label} ${overview.label} disimpan (data contoh).`,
    });
  }

  function saveScheduleChange() {
    if (!parseIsoDate(changeDate)) {
      setChangeNotice({
        tone: "error",
        text: "Tanggal sesi tidak valid.",
      });
      return;
    }
    const reason = changeReason.trim();
    if (!reason) {
      setChangeNotice({
        tone: "error",
        text: "Alasan perubahan wajib diisi.",
      });
      return;
    }
    if (changeType === "PINDAH JADWAL") {
      if (!parseIsoDate(replacementDate)) {
        setChangeNotice({
          tone: "error",
          text: "Tanggal pengganti wajib diisi.",
        });
        return;
      }
      if (
        replacementDate === changeDate &&
        replacementClassKey === classKey &&
        replacementSession === changeSessionLabel
      ) {
        setChangeNotice({
          tone: "error",
          text: "Tanggal, kelas, dan sesi pengganti harus berbeda dari sesi asli.",
        });
        return;
      }
    }
    if (
      scheduleChangeList.some(
        (change) =>
          change.date === changeDate &&
          change.classKey === classKey &&
          change.sessionLabel === changeSessionLabel,
      )
    ) {
      setChangeNotice({
        tone: "error",
        text: `Sesi ${changeSessionLabel} ${overview.label} pada ${formatDateId(changeDate)} sudah ditandai.`,
      });
      return;
    }

    const newChange: ScheduleChange = {
      id: `chg-${Date.now()}`,
      date: changeDate,
      classKey,
      sessionLabel: changeSessionLabel,
      type: changeType,
      ...(changeType === "PINDAH JADWAL"
        ? {
            replacementDate,
            replacementClassKey,
            replacementSessionLabel: replacementSession,
          }
        : {}),
      reason,
      createdLabel: `${dashboardToday.label} · ${new Date().toLocaleTimeString(
        "id-ID",
        { hour: "2-digit", minute: "2-digit" },
      )}`,
    };

    setScheduleChangeList((current) => [newChange, ...current]);
    setChangeReason("");
    setChangeNotice({
      tone: "success",
      text: `Sesi ${changeSessionLabel} ${overview.label} tanggal ${formatDateId(changeDate)} ditandai ${changeType}${
        changeType === "PINDAH JADWAL"
          ? ` (pengganti ${formatDateLongId(replacementDate)} · ${classStyle[replacementClassKey].label} · ${replacementSession})`
          : ""
      } (data contoh).`,
    });
  }

  function saveCorrection() {
    if (!correctionMemberId) {
      setCorrectionNotice({
        tone: "error",
        text: "Pilih member yang akan dikoreksi.",
      });
      return;
    }
    if (!correctionReason.trim()) {
      setCorrectionNotice({
        tone: "error",
        text: "Alasan koreksi wajib diisi.",
      });
      return;
    }

    setRecapRows((current) =>
      current.map((row) =>
        row.id === correctionMemberId
          ? {
              ...row,
              status: correctionStatus,
              admin: "Anda",
              note: correctionReason.trim(),
            }
          : row,
      ),
    );
    setCorrectionNotice({
      tone: "success",
      text: "Koreksi disimpan (data contoh, belum tercatat di audit log).",
    });
    setCorrectionReason("");
  }

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader
        title="Kelas dan sesi"
        subtitle="Sesi 1 pukul 19.00–21.00 · Sesi 2 pukul 21.00–23.00 · maksimal 20 per sesi · data contoh"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-2">
              {(Object.keys(classOverviews) as ClassKey[]).map((key) => (
                <FilterPill
                  key={key}
                  active={classKey === key}
                  onClick={() => changeClass(key)}
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: classStyle[key].color }}
                  />
                  {classStyle[key].label}
                </FilterPill>
              ))}
            </div>
            <ExportButton label="Unduh rekap (PDF/CSV)" />
          </div>
        }
      />

      <DashboardCard className="min-w-0 rounded-[1.5rem] border-0 p-4 shadow-fcc sm:rounded-[1.75rem] sm:p-5 md:p-6">
        <div className="grid grid-cols-2">
          <div className="min-w-0 pr-4">
            <p className="text-xs text-muted-foreground sm:text-sm">
              Member kelas {overview.label}
            </p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight sm:mt-2 sm:text-4xl">
              {overview.members}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">
              member aktif
            </p>
          </div>
          <div className="min-w-0 border-l border-border/60 pl-4">
            <p className="text-xs text-muted-foreground sm:text-sm">
              Absensi November
            </p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight sm:mt-2 sm:text-4xl">
              {overview.attendanceMonth}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">
              rata-rata {overview.averageWeekly} per minggu
            </p>
          </div>
        </div>
      </DashboardCard>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-xl font-medium">Perubahan jadwal</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Penanda LIBUR / PINDAH JADWAL yang tampil di dashboard Admin
                dan kalender member.
              </p>
            </div>
            <Badge tone="neutral" className="shrink-0">
              {scheduleChangeList.length} perubahan
            </Badge>
          </div>

          <div className="mt-4 space-y-3">
            {scheduleChangeList.length > 0 ? (
              scheduleChangeList.map((change) => (
                <ScheduleChangeItem key={change.id} change={change} />
              ))
            ) : (
              <EmptyState
                title="Belum ada perubahan jadwal"
                description="Tandai sesi LIBUR atau PINDAH JADWAL lewat form di samping."
              />
            )}
          </div>
        </DashboardCard>

        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-xl font-medium">
                Tandai sesi LIBUR / Pindah Jadwal
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Kelas aktif: {overview.label}. Pilih sesi hari ini, besok, atau
                tanggal lain.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { value: dashboardToday.iso, label: `Hari ini · ${formatDateId(dashboardToday.iso)}` },
              { value: tomorrowIso, label: `Besok · ${formatDateId(tomorrowIso)}` },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={changeDate === option.value}
                onClick={() => {
                  setChangeDate(option.value);
                  setChangeNotice(null);
                }}
                className={cn(
                  "inline-flex h-10 items-center rounded-full px-4 text-sm font-medium transition-colors",
                  changeDate === option.value
                    ? "bg-primary text-primary-foreground"
                    : "bg-foreground/[0.04] text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Tanggal sesi">
              <input
                type="date"
                value={changeDate}
                onChange={(event) => {
                  setChangeDate(event.target.value);
                  setChangeNotice(null);
                }}
                className={fieldClassName}
              />
            </Field>
            <Field label="Sesi asli">
              <SelectField
                value={changeSessionLabel}
                onChange={(value) => {
                  setChangeSessionLabel(value);
                  setChangeNotice(null);
                }}
                label="Pilih sesi asli"
              >
                {overview.sessions.map((session) => (
                  <option key={session.id} value={session.label}>
                    {session.label} · {session.time}
                  </option>
                ))}
              </SelectField>
            </Field>
          </div>

          <div className="mt-3">
            <Field label="Jenis perubahan">
              <div className="flex gap-2">
                {(["LIBUR", "PINDAH JADWAL"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={changeType === type}
                    onClick={() => {
                      setChangeType(type);
                      setChangeNotice(null);
                    }}
                    className={cn(
                      "h-12 flex-1 rounded-2xl px-3 text-sm font-medium transition-colors",
                      changeType === type
                        ? "bg-primary text-primary-foreground"
                        : "bg-foreground/[0.04] text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          {changeType === "PINDAH JADWAL" ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Field label="Tanggal pengganti">
                <input
                  type="date"
                  value={replacementDate}
                  onChange={(event) => setReplacementDate(event.target.value)}
                  className={fieldClassName}
                />
              </Field>
              <Field label="Kelas pengganti">
                <SelectField
                  value={replacementClassKey}
                  onChange={(value) =>
                    setReplacementClassKey(value as ClassKey)
                  }
                  label="Pilih kelas pengganti"
                >
                  <option value="boxing">Boxing</option>
                  <option value="muay-thai">Muay Thai</option>
                </SelectField>
              </Field>
              <Field label="Sesi pengganti">
                <SelectField
                  value={replacementSession}
                  onChange={setReplacementSession}
                  label="Pilih sesi pengganti"
                >
                  {classOverviews[replacementClassKey].sessions.map(
                    (session) => (
                      <option key={session.id} value={session.label}>
                        {session.label} · {session.time}
                      </option>
                    ),
                  )}
                </SelectField>
              </Field>
            </div>
          ) : null}

          <div className="mt-3">
            <Field label="Alasan (wajib)">
              <textarea
                value={changeReason}
                onChange={(event) => setChangeReason(event.target.value)}
                rows={2}
                placeholder="Contoh: Coach ada kegiatan"
                className={cn(fieldClassName, "h-auto py-3")}
              />
            </Field>
          </div>

          <Button
            type="button"
            className="mt-3 h-12 w-full rounded-full text-sm font-medium"
            onClick={saveScheduleChange}
          >
            Simpan perubahan jadwal
          </Button>

          {changeNotice ? (
            <div className="mt-3">
              <Notice tone={changeNotice.tone}>{changeNotice.text}</Notice>
            </div>
          ) : null}

          <p className="mt-2 text-xs text-muted-foreground">
            Penanda ini tidak mengubah kuota atau absensi sesi asli (aturan
            menunggu Q20).
          </p>
        </DashboardCard>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <h3 className="text-xl font-medium">
            Sesi hari ini: {overview.label}
          </h3>

          <div className="mt-4 space-y-3">
            {overview.sessions.map((session) => {
              const cap =
                sessionOverrides[session.id] ?? session.capacity;
              const isFull = session.filled >= cap;
              const sessionChange = scheduleChangeList.find(
                (change) =>
                  change.date === dashboardToday.iso &&
                  change.classKey === classKey &&
                  change.sessionLabel === session.label,
              );

              return (
                <div
                  key={session.id}
                  className="rounded-2xl bg-foreground/[0.03] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{session.label}</p>
                      <p className="text-sm text-muted-foreground">
                        {session.time}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {sessionChange ? (
                        <ScheduleTypeBadge type={sessionChange.type} />
                      ) : null}
                      {session.pending > 0 ? (
                        <Badge tone="ending">
                          {session.pending} menunggu verifikasi
                        </Badge>
                      ) : null}
                      {isFull ? <Badge tone="neutral">Penuh</Badge> : null}
                      <span className="text-sm text-muted-foreground">
                        {session.filled}/{cap} terisi
                      </span>
                    </div>
                  </div>
                  <ProgressBar
                    className="mt-3"
                    value={session.filled}
                    max={cap}
                    tone={classKey === "boxing" ? "boxing" : "muaythai"}
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    {isFull
                      ? "Kuota sudah terpakai. Kuota kembali jika QR ditolak atau kedaluwarsa."
                      : `Sisa ${Math.max(0, cap - session.filled)} tempat`}
                  </p>
                  {sessionChange ? (
                    <p
                      className={cn(
                        "mt-3 rounded-xl px-3 py-2 text-xs",
                        sessionChange.type === "LIBUR"
                          ? "bg-fcc-negative/10 text-fcc-negative"
                          : "bg-fcc-ending/10 text-fcc-ending",
                      )}
                    >
                      {sessionChange.type === "LIBUR"
                        ? "Sesi ini LIBUR"
                        : `Pindah ke ${changeReplacementLabel(sessionChange)}`}
                      {" · "}
                      {sessionChange.reason}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-5 border-t border-border/60 pt-4">
            <p className="text-sm font-medium">Tambah atau ubah sesi</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Field label="Tanggal">
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className={fieldClassName}
                />
              </Field>
              <Field label="Sesi">
                <SelectField
                  value={selectedSession.id}
                  onChange={changeSession}
                  label="Pilih sesi"
                >
                  {overview.sessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.label} · {session.time}
                    </option>
                  ))}
                </SelectField>
              </Field>
              <Field label="Kapasitas">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={capacity}
                  onChange={(event) => setCapacity(event.target.value)}
                  className={fieldClassName}
                />
              </Field>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Default 20. Tidak bisa lebih dari 20.
            </p>
            <Button
              type="button"
              className="mt-3 h-12 w-full rounded-full text-sm font-medium"
              onClick={saveSession}
            >
              Simpan sesi
            </Button>
            {sessionNotice ? (
              <div className="mt-3">
                <Notice tone={sessionNotice.tone}>{sessionNotice.text}</Notice>
              </div>
            ) : null}
          </div>
        </DashboardCard>

        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-medium">
                Absensi member dan visit: {overview.label}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {range === "this-month"
                  ? "November 2026"
                  : "Juni–November 2026"}
              </p>
            </div>
            <SegmentedPills
              label="Periode absensi"
              value={range}
              onChange={setRange}
              options={[
                { value: "this-month", label: "Bulan ini" },
                { value: "all", label: "Semua bulan" },
              ]}
            />
          </div>
          <div className="mt-4">
            <ClassAttendanceBarChart
              data={range === "this-month" ? overview.weekly : overview.monthly}
              color={classStyle[classKey].color}
              name={overview.label}
            />
          </div>
          <div className="mt-4 flex min-w-0 flex-wrap items-center justify-center gap-5">
            <ChartLegendItem
              color={classStyle[classKey].color}
              label={`Member ${overview.label}`}
            />
            <ChartLegendItem color="var(--fcc-visit-general)" label="Visit" />
          </div>
        </DashboardCard>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <h3 className="text-xl font-medium">Rekap absensi hari ini</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {dashboardToday.label} · {overview.label}
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 text-xs text-muted-foreground">
                  <th className="pb-3 pr-3 font-medium">Nama</th>
                  <th className="pb-3 pr-3 font-medium">Sesi</th>
                  <th className="pb-3 pr-3 font-medium">Waktu</th>
                  <th className="pb-3 pr-3 font-medium">Status</th>
                  <th className="pb-3 pr-3 font-medium">Admin</th>
                  <th className="pb-3 pr-3 font-medium">Catatan</th>
                  <th className="pb-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {classRecap.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border/40 last:border-0"
                  >
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <AvatarInitials
                          initials={row.initials}
                          classKey={row.classKey}
                        />
                        <span className="font-medium">{row.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {row.session}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {row.time}
                    </td>
                    <td className="py-2.5 pr-3">
                      <RecapBadge status={row.status} />
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {row.admin ?? "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {row.note}
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-8 rounded-full border-0 bg-foreground/[0.04] px-4 text-xs font-medium"
                        onClick={() => {
                          setCorrectionMemberId(row.id);
                          setCorrectionReason("");
                          setCorrectionNotice(null);
                        }}
                      >
                        Koreksi
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DashboardCard>

        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <h3 className="text-xl font-medium">Koreksi absensi</h3>

          <div className="mt-4 space-y-3">
            <Field label="Nama member">
              <SelectField
                value={correctionMemberId}
                onChange={setCorrectionMemberId}
                label="Pilih member yang dikoreksi"
              >
                {classRecap.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name} · {row.session}
                  </option>
                ))}
              </SelectField>
            </Field>

            <Field label="Ubah status menjadi">
              <div className="flex gap-2">
                {(["Approved", "Rejected"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={correctionStatus === status}
                    onClick={() => setCorrectionStatus(status)}
                    className={cn(
                      "h-11 flex-1 rounded-full text-sm font-medium transition-colors",
                      correctionStatus === status
                        ? "bg-primary text-primary-foreground"
                        : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground",
                    )}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Alasan koreksi (wajib)">
              <textarea
                value={correctionReason}
                onChange={(event) => setCorrectionReason(event.target.value)}
                rows={3}
                placeholder="Contoh: QR terscan setelah sesi dimulai, member hadir"
                className={cn(fieldClassName, "h-auto py-3")}
              />
            </Field>

            <Button
              type="button"
              disabled={!correctionReason.trim() || !correctionMemberId}
              className="h-12 w-full rounded-full text-sm font-medium"
              onClick={saveCorrection}
            >
              Simpan koreksi
            </Button>

            {correctionNotice ? (
              <Notice tone={correctionNotice.tone}>
                {correctionNotice.text}
              </Notice>
            ) : null}

            <p className="text-xs text-muted-foreground">
              Setiap koreksi dicatat di audit log beserta alasan dan admin yang
              mengubah.
            </p>
          </div>
        </DashboardCard>
      </div>

      <PageBottomSpace />
    </section>
  );
}


function ScheduleTypeBadge({ type }: { type: ScheduleChangeType }) {
  return type === "LIBUR" ? (
    <Badge className="border-fcc-negative/20 bg-fcc-negative/10 text-fcc-negative">
      LIBUR
    </Badge>
  ) : (
    <Badge tone="ending">PINDAH JADWAL</Badge>
  );
}

function changeReplacementLabel(change: ScheduleChange) {
  if (change.type !== "PINDAH JADWAL" || !change.replacementDate) return "—";
  const classLabel =
    change.replacementClassKey === "boxing"
      ? "Boxing"
      : change.replacementClassKey === "muay-thai"
        ? "Muay Thai"
        : "—";
  return `${formatDateLongId(change.replacementDate)} · ${classLabel} · ${change.replacementSessionLabel ?? "—"}`;
}

function ScheduleChangeItem({ change }: { change: ScheduleChange }) {
  const originalClass = classStyle[change.classKey];
  const replacementClass = change.replacementClassKey
    ? classStyle[change.replacementClassKey]
    : null;

  return (
    <div className="rounded-2xl bg-foreground/[0.03] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <ScheduleTypeBadge type={change.type} />
        <Badge tone={originalClass.tone}>{originalClass.label}</Badge>
        <span className="text-sm font-medium">
          {formatDateLongId(change.date)} · {change.sessionLabel}
        </span>
      </div>
      {change.type === "PINDAH JADWAL" && change.replacementDate ? (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
          <span>
            Pindah ke{" "}
            <span className="font-medium">
              {formatDateLongId(change.replacementDate)}
            </span>{" "}
            · {replacementClass?.label ?? "—"} ·{" "}
            {change.replacementSessionLabel ?? "—"}
          </span>
        </p>
      ) : null}
      <p className="mt-1.5 text-sm text-muted-foreground">
        Alasan: {change.reason}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Dibuat {change.createdLabel}
      </p>
    </div>
  );
}

function RecapBadge({ status }: { status: RecapStatus }) {
  if (status === "Approved") {
    return <Badge tone="active">Approved</Badge>;
  }
  if (status === "Rejected") {
    return (
      <Badge className="border-fcc-negative/20 bg-fcc-negative/10 text-fcc-negative">
        Rejected
      </Badge>
    );
  }
  return <Badge tone="ending">Pending</Badge>;
}
