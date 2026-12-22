"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Breakdown1 } from "@/components/dashboardblocks/breakdown/breakdown-01";
import { CountUp } from "@/components/unlumen-ui/count-up";
import { AvatarInitials, Badge, DashboardCard, EmptyState, ErrorState, SegmentedPills } from "./ui";
import { ExportButton, Field, FilterPill, Notice, PageBottomSpace, PageHeader, SelectField, fieldClassName } from "./page-ui";
import { apiGet, apiPatchJson } from "@/lib/dashboard-client";

type DbClass = { id: string; jenis: string; status: string; _count: { members: number; sessions: number } };
type DbAttendance = {
  id: string;
  status: string;
  waktu: Date | null;
  member: { id: string; name: string; email: string; phone: string };
  session: { id: string; date: Date; startTime: string; endTime: string; class: { id: string; jenis: string } };
  admin: { id: string; name: string } | null;
};
type DbAttendanceApi = Omit<DbAttendance, "waktu" | "session"> & {
  waktu: string | null;
  session: Omit<DbAttendance["session"], "date"> & { date: string };
};
type DbVisit = { id: string; status: string; createdAt: Date; classId: string; class: { id: string; jenis: string } };
type DbVisitApi = Omit<DbVisit, "createdAt"> & { createdAt: string };

function classKey(jenis: string): "boxing" | "muay-thai" | null {
  const j = jenis.toLowerCase();
  if (j.includes("boxing")) return "boxing";
  if (j.includes("muay") || j.includes("thai")) return "muay-thai";
  return null;
}

function classColor(jenis: string) {
  const k = classKey(jenis);
  return (
    k === "boxing" ? "var(--fcc-boxing)"
    : k === "muay-thai" ? "var(--fcc-muaythai)"
    : "var(--muted-foreground)"
  );
}

function dayLabel(d: Date) {
  const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}`;
}

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}

function utcAddDays(date: Date, days: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
}

export function FccClassesPage() {
  const [classes, setClasses] = useState<DbClass[]>([]);
  const [classId, setClassId] = useState("");
  const [range, setRange] = useState<"day" | "weekly" | "all">("weekly");
  const [recap, setRecap] = useState<DbAttendance[]>([]);
  const [correctionMemberId, setCorrectionMemberId] = useState("");
  const [correctionStatus, setCorrectionStatus] = useState<"Approved" | "Rejected">("Approved");
  const [correctionReason, setCorrectionReason] = useState("");
  const [correctionNotice, setCorrectionNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [savingCorrection, setSavingCorrection] = useState(false);
  const [visits, setVisits] = useState<DbVisit[]>([]);
  const [nowState, setNowState] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;
    apiGet<DbClass[]>(`/api/admin/classes`)
      .then((cs) => {
        if (active) {
          setClasses(cs);
          setClassId((current) =>
            cs.some((item) => item.id === current) ? current : (cs[0]?.id ?? ""),
          );
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Gagal memuat data kelas.");
          setLoading(false);
        }
      })
      .finally(() => {
        if (active) setNowState(new Date());
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!classId) return;
    let active = true;
    apiGet<DbAttendanceApi[]>(`/api/admin/attendance?classId=${encodeURIComponent(classId)}`)
      .then((a) => {
        if (active) {
          setRecap(
            a.map((row) => ({
              ...row,
              waktu: row.waktu ? new Date(row.waktu) : null,
              session: { ...row.session, date: new Date(row.session.date) },
            })),
          );
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Gagal memuat absensi.");
        }
      });
    apiGet<DbVisitApi[]>(`/api/admin/visits`)
      .then((v) => {
        if (active) {
          setVisits(
            v
              .filter((x) => x.classId === classId)
              .map((row) => ({ ...row, createdAt: new Date(row.createdAt) })),
          );
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Gagal memuat data visit.");
        }
      });
    return () => {
      active = false;
    };
  }, [classId, reloadKey]);

  const cls = classes.find((c) => c.id === classId);
  const now = nowState ?? new Date(0);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayIso = iso(today);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));

  const classAttendances = recap.filter((a) => a.session.class.id === classId);
  const classVisits = visits;

  const inMonth = (d: Date) => d >= monthStart && d < monthEnd;
  const attendanceMonth = classAttendances.filter((a) => a.status === "APPROVED" && inMonth(a.session.date)).length;

  const daily = (() => {
    const out: { label: string; member: number; visit: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = utcAddDays(today, -i);
      const m = classAttendances.filter((a) => a.status === "APPROVED" && iso(a.session.date) === iso(d)).length;
      const v = classVisits.filter((x) => x.status === "APPROVED" && iso(x.createdAt) === iso(d)).length;
      out.push({ label: dayLabel(d), member: m, visit: v });
    }
    return out;
  })();

  const weekly = (() => {
    const out: { label: string; member: number; visit: number }[] = [];
    for (let i = 3; i >= 0; i -= 1) {
      const end = utcAddDays(today, -i * 7);
      const start = utcAddDays(end, -6);
      const m = classAttendances.filter((a) => a.status === "APPROVED" && a.session.date >= start && a.session.date <= end).length;
      const v = classVisits.filter((x) => x.status === "APPROVED" && x.createdAt >= start && x.createdAt <= end).length;
      out.push({ label: `M${4 - i}`, member: m, visit: v });
    }
    return out;
  })();

  const monthly = (() => {
    const out: { label: string; member: number; visit: number }[] = [];
    for (let i = 0; i < 6; i += 1) {
      const ms = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (5 - i), 1));
      const me = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (4 - i), 1));
      const m = classAttendances.filter((a) => a.status === "APPROVED" && a.session.date >= ms && a.session.date < me).length;
      const v = classVisits.filter((x) => x.status === "APPROVED" && x.createdAt >= ms && x.createdAt < me).length;
      out.push({ label: new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(ms), member: m, visit: v });
    }
    return out;
  })();

  const data =
    range === "day" ? daily
    : range === "weekly" ? weekly
    : monthly;

  const todayRecap = classAttendances.filter((a) => iso(a.session.date) === todayIso);

  function openCorrection(row: DbAttendance) {
    setCorrectionMemberId(row.id);
    setCorrectionStatus(row.status === "REJECTED" ? "Rejected" : "Approved");
    setCorrectionReason("");
    setCorrectionNotice(null);
    setCorrectionOpen(true);
  }

  async function saveCorrection() {
    if (savingCorrection) return;
    if (!correctionMemberId || !correctionReason.trim()) {
      setCorrectionNotice({ tone: "error", text: "Pilih member dan isi alasan koreksi." });
      return;
    }
    setSavingCorrection(true);
    try {
      const result = await apiPatchJson<{
        attendance: { status: string; admin: { id: string; name: string } | null };
      }>(`/api/admin/attendance/${correctionMemberId}`, {
        decision: correctionStatus === "Approved" ? "APPROVED" : "REJECTED",
        reason: correctionReason.trim(),
      });
      setCorrectionNotice({ tone: "success", text: "Koreksi tersimpan dan tercatat di audit log." });
      setCorrectionReason("");
      const row = recap.find((r) => r.id === correctionMemberId);
      if (row) {
        row.status = result.attendance.status;
        row.admin = result.attendance.admin;
      }
    } catch (err: unknown) {
      setCorrectionNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan koreksi.",
      });
    } finally {
      setSavingCorrection(false);
    }
  }

  if (loading || !nowState) return <SkeletonPage2 />;
  if (loadError) {
    return (
      <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
        <PageHeader title="Kelas dan sesi" subtitle="Data kelas dari database" />
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <ErrorState title={loadError} description="Periksa koneksi lalu coba lagi." />
          <Button
            type="button"
            className="mt-4 h-12 w-full rounded-full text-sm font-medium"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setReloadKey((key) => key + 1);
            }}
          >
            Coba lagi
          </Button>
        </DashboardCard>
      </section>
    );
  }
  if (!cls) {
    return (
      <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
        <PageHeader title="Kelas dan sesi" subtitle="Data kelas dari database" />
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <EmptyState
            title="Belum ada kelas"
            description="Kelas yang tersedia di database akan tampil di sini."
          />
        </DashboardCard>
      </section>
    );
  }

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader
        title="Kelas dan sesi"
        subtitle={cls.jenis}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Pilih kelas" className="flex gap-2">
              {classes.map((c) => (
                <FilterPill key={c.id} active={classId === c.id} onClick={() => setClassId(c.id)}>
                  <span className="size-2 rounded-full" style={{ backgroundColor: classColor(c.jenis) }} />
                  {c.jenis}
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
            <p className="text-xs text-muted-foreground sm:text-sm">Member kelas {cls.jenis}</p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-4xl">
              <CountUp to={cls._count.members} separator="." />
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">member terdaftar</p>
          </div>
          <div className="min-w-0 border-l border-border/60 pl-4">
            <p className="text-xs text-muted-foreground sm:text-sm">Absensi bulan ini</p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-4xl">
              <CountUp to={attendanceMonth} separator="." />
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">
              rata-rata <CountUp to={Math.round(attendanceMonth / 4)} separator="." className="tabular-nums" /> per minggu
            </p>
          </div>
        </div>
      </DashboardCard>

      <Breakdown1
        title={`Absensi member dan visit: ${cls.jenis}`}
        description={
          range === "all" ? "Enam bulan terakhir"
          : range === "day" ?
            "7 hari terakhir"
          : "Bulan ini"
        }
        action={
          <SegmentedPills
            label="Periode absensi"
            value={range}
            onChange={setRange}
            options={[
              { value: "day", label: "Hari" },
              { value: "weekly", label: "Minggu" },
              { value: "all", label: "Semua bulan" },
            ]}
          />
        }
        formatter={(value) => String(value)}
        segments={data.map((p) => ({ label: p.label, value: p.member, color: classColor(cls.jenis) })).concat(data.map((p) => ({ label: p.label + " (visit)", value: p.visit, color: "var(--fcc-visit-general)" })))}
      />

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        <h3 className="text-xl font-medium">Rekap absensi hari ini</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {todayIso} · {cls.jenis}
        </p>

        {todayRecap.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Belum ada absensi hari ini"
              description="Absensi dan koreksi pada sesi hari ini akan tampil di sini."
            />
          </div>
        ) : (
          <>
            <div className="mt-4 hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border/60 text-xs text-muted-foreground">
                <th className="pb-3 pr-3 font-medium">Nama</th>
                <th className="pb-3 pr-3 font-medium">Sesi</th>
                <th className="pb-3 pr-3 font-medium">Waktu</th>
                <th className="pb-3 pr-3 font-medium">Status</th>
                <th className="pb-3 pr-3 font-medium">Admin</th>
                <th className="pb-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {todayRecap.map((row) => (
                <tr key={row.id} className="border-b border-border/40 last:border-0">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2.5">
                      <AvatarInitials
                        initials={
                          row.member.name
                            .split(/\s+/)
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase() || "M"
                        }
                        className="size-7"
                      />
                      <span className="font-medium">{row.member.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    {row.session.startTime}–{row.session.endTime}
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{row.waktu ? row.waktu.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" }) : "—"}</td>
                  <td className="py-2.5 pr-3">
                    <RecapBadge status={row.status} />
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{row.admin?.name ?? "—"}</td>
                  <td className="py-2.5 text-right">
                    <Button type="button" variant="outline" className="h-10 rounded-full border-0 bg-foreground/[0.04] px-4 text-xs font-medium hover:bg-foreground/[0.07]" onClick={() => openCorrection(row)}>
                      Koreksi
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="mt-4 grid gap-2.5 lg:hidden">
          {todayRecap.map((row) => (
            <li key={row.id} className="min-w-0 rounded-2xl border border-border/60 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <AvatarInitials
                    initials={
                      row.member.name
                        .split(/\s+/)
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase() || "M"
                    }
                    className="size-7"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{row.member.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {row.session.startTime}–{row.session.endTime}
                    </p>
                  </div>
                </div>
                <RecapBadge status={row.status} />
              </div>
              <Button type="button" variant="outline" className="mt-3 h-11 w-full rounded-full border-0 bg-foreground/[0.04] px-4 text-sm font-medium hover:bg-foreground/[0.07]" onClick={() => openCorrection(row)}>
                Koreksi absensi
              </Button>
            </li>
          ))}
        </ul>
          </>
        )}
      </DashboardCard>

      <Sheet open={correctionOpen} onOpenChange={setCorrectionOpen}>
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-[440px] overflow-y-auto overscroll-contain rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-foreground shadow-[0_24px_70px_rgba(8,18,74,0.28)]">
          <SheetHeader className="gap-0 p-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <SheetTitle className="text-xl font-semibold tracking-tight">Koreksi absensi</SheetTitle>
                <SheetDescription className="mt-1 text-sm text-muted-foreground">
                  {todayIso} · {cls.jenis}
                </SheetDescription>
              </div>
              <SheetClose
                render={
                  <button type="button" aria-label="Tutup form koreksi absensi" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]">
                    <X className="size-5" />
                  </button>
                }
              />
            </div>
          </SheetHeader>

          <div className="mt-5 space-y-3">
            <Field label="Nama member">
              <SelectField
                value={correctionMemberId}
                onChange={setCorrectionMemberId}
                label="Pilih member yang dikoreksi"
                options={todayRecap.map((r) => ({ value: r.id, label: `${r.member.name} · ${r.session.startTime}–${r.session.endTime}` }))}
              />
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
                      correctionStatus === status ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground",
                    )}>
                    {status}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Alasan koreksi (wajib)">
              <textarea value={correctionReason} onChange={(e) => setCorrectionReason(e.target.value)} rows={3} placeholder="Contoh: QR terscan setelah sesi dimulai, member hadir" className={cn(fieldClassName, "h-auto py-3")} />
            </Field>
            {correctionNotice ?
              <Notice tone={correctionNotice.tone}>{correctionNotice.text}</Notice>
            : null}
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
              <Button type="button" variant="outline" className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium" onClick={() => setCorrectionOpen(false)}>
                Batal
              </Button>
              <Button type="button" disabled={savingCorrection} className="h-12 flex-1 rounded-full text-sm font-medium" onClick={saveCorrection}>
                {savingCorrection ? "Menyimpan..." : "Simpan koreksi"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Setiap koreksi dicatat di audit log beserta alasan dan admin yang mengubah.</p>
          </div>
        </SheetContent>
      </Sheet>

      <PageBottomSpace />
    </section>
  );
}

function RecapBadge({ status }: { status: string }) {
  if (status === "APPROVED") return <Badge tone="active">Disetujui</Badge>;
  if (status === "REJECTED") return <Badge className="border-fcc-negative/20 bg-fcc-negative/10 text-fcc-negative">Ditolak</Badge>;
  return <Badge tone="ending">Pending</Badge>;
}

function SkeletonPage2() {
  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <DashboardCard className="min-h-64 animate-pulse">
        <div className="space-y-4">
          <div className="h-5 w-1/3 rounded bg-muted" />
          <div className="h-10 w-1/2 rounded bg-muted" />
          <div className="h-24 rounded bg-muted" />
        </div>
      </DashboardCard>
    </section>
  );
}
