"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { attendanceRecap, classOverviews, type RecapStatus } from "@/lib/data/classes";
import { dashboardToday, type ClassKey } from "@/lib/data/dashboard";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Breakdown1 } from "@/components/dashboardblocks/breakdown/breakdown-01";
import { CountUp } from "@/components/unlumen-ui/count-up";
import { AvatarInitials, Badge, DashboardCard, SegmentedPills } from "./ui";
import { ExportButton, Field, FilterPill, Notice, PageBottomSpace, PageHeader, SelectField, fieldClassName } from "./page-ui";

const classStyle = {
  boxing: {
    label: "Boxing",
    color: "var(--fcc-boxing)",
  },
  "muay-thai": {
    label: "Muay Thai",
    color: "var(--fcc-muaythai)",
  },
};

export function FccClassesPage() {
  const [classKey, setClassKey] = useState<ClassKey>("boxing");
  const [range, setRange] = useState<"day" | "weekly" | "all">("weekly");

  const [recapRows, setRecapRows] = useState(attendanceRecap);
  const [correctionMemberId, setCorrectionMemberId] = useState("recap-nadia");
  const [correctionStatus, setCorrectionStatus] = useState<Exclude<RecapStatus, "Pending">>("Approved");
  const [correctionReason, setCorrectionReason] = useState("");
  const [correctionNotice, setCorrectionNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [correctionOpen, setCorrectionOpen] = useState(false);

  const overview = classOverviews[classKey];
  const classRecap = useMemo(() => recapRows.filter((row) => row.classKey === classKey), [classKey, recapRows]);
  const attendanceData =
    range === "day" ? overview.daily : range === "weekly" ? overview.weekly : overview.monthly;
  const attendanceSegments = [
    {
      label: `Member ${overview.label}`,
      value: attendanceData.reduce((sum, point) => sum + point.member, 0),
      color: classStyle[classKey].color,
    },
    {
      label: "Visit",
      value: attendanceData.reduce((sum, point) => sum + point.visit, 0),
      color: "var(--fcc-visit-general)",
    },
  ];

  function openCorrection(memberId: string) {
    const row = classRecap.find((item) => item.id === memberId);
    if (row) {
      setCorrectionMemberId(row.id);
      setCorrectionStatus(row.status === "Rejected" ? "Rejected" : "Approved");
    }
    setCorrectionReason("");
    setCorrectionNotice(null);
    setCorrectionOpen(true);
  }

  function changeClass(next: ClassKey) {
    setClassKey(next);
    const firstRecap = recapRows.find((row) => row.classKey === next);
    setCorrectionMemberId(firstRecap?.id ?? "");
    setCorrectionReason("");
    setCorrectionNotice(null);
    setCorrectionOpen(false);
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
        row.id === correctionMemberId ?
          {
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
            <div role="group" aria-label="Pilih kelas" className="flex gap-2">
              {(Object.keys(classOverviews) as ClassKey[]).map((key) => (
                <FilterPill key={key} active={classKey === key} onClick={() => changeClass(key)}>
                  <span className="size-2 rounded-full" style={{ backgroundColor: classStyle[key].color }} />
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
            <p className="text-xs text-muted-foreground sm:text-sm">Member kelas {overview.label}</p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-4xl">
              <CountUp to={overview.members} separator="." />
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">member aktif</p>
          </div>
          <div className="min-w-0 border-l border-border/60 pl-4">
            <p className="text-xs text-muted-foreground sm:text-sm">Absensi November</p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-4xl">
              <CountUp to={overview.attendanceMonth} separator="." />
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">
              rata-rata <CountUp to={overview.averageWeekly} separator="." className="tabular-nums" /> per minggu
            </p>
          </div>
        </div>
      </DashboardCard>

      <Breakdown1
        title={`Absensi member dan visit: ${overview.label}`}
        description={
          range === "all" ?
            "Juni–November 2026"
          : range === "day" ?
            "7 hari terakhir"
          : "November 2026"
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
        formatter={(value) => formatNumber(value)}
        segments={attendanceSegments}
      />

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        <h3 className="text-xl font-medium">Rekap absensi hari ini</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {dashboardToday.label} · {overview.label}
        </p>

        <div className="mt-4 hidden overflow-x-auto lg:block">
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
                <tr key={row.id} className="border-b border-border/40 last:border-0">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2.5">
                      <AvatarInitials initials={row.initials} classKey={row.classKey} />
                      <span className="font-medium">{row.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{row.session}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{row.time}</td>
                  <td className="py-2.5 pr-3">
                    <RecapBadge status={row.status} />
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{row.admin ?? "—"}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{row.note}</td>
                  <td className="py-2.5 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      aria-label={`Koreksi absensi ${row.name}`}
                      className="h-10 rounded-full border-0 bg-foreground/[0.04] px-4 text-xs font-medium hover:bg-foreground/[0.07]"
                      onClick={() => openCorrection(row.id)}>
                      Koreksi
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="mt-4 grid gap-2.5 lg:hidden">
          {classRecap.map((row) => (
            <li key={row.id} className="min-w-0 rounded-2xl border border-border/60 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <AvatarInitials initials={row.initials} classKey={row.classKey} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{row.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {row.session} · {row.time}
                    </p>
                  </div>
                </div>
                <RecapBadge status={row.status} />
              </div>

              <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-xs">
                <dt className="text-muted-foreground">Admin</dt>
                <dd className="break-words text-right font-medium">{row.admin ?? "—"}</dd>
                <dt className="text-muted-foreground">Catatan</dt>
                <dd className="break-words text-right">{row.note}</dd>
              </dl>

              <Button
                type="button"
                variant="outline"
                aria-label={`Koreksi absensi ${row.name}`}
                className="mt-3 h-11 w-full rounded-full border-0 bg-foreground/[0.04] px-4 text-sm font-medium hover:bg-foreground/[0.07]"
                onClick={() => openCorrection(row.id)}>
                Koreksi absensi
              </Button>
            </li>
          ))}
        </ul>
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
                  {dashboardToday.label} · {overview.label}
                </SheetDescription>
              </div>
              <SheetClose
                render={
                  <button type="button" aria-label="Tutup form koreksi absensi" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]" />
                }>
                <X className="size-5" />
              </SheetClose>
            </div>
          </SheetHeader>

          <div className="mt-5 space-y-3">
            <Field label="Nama member">
              <SelectField
                value={correctionMemberId}
                onChange={setCorrectionMemberId}
                label="Pilih member yang dikoreksi"
                options={classRecap.map((row) => ({
                  value: row.id,
                  label: `${row.name} · ${row.session}`,
                }))}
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
              <textarea value={correctionReason} onChange={(event) => setCorrectionReason(event.target.value)} rows={3} placeholder="Contoh: QR terscan setelah sesi dimulai, member hadir" className={cn(fieldClassName, "h-auto py-3")} />
            </Field>

            {correctionNotice ?
              <Notice tone={correctionNotice.tone}>{correctionNotice.text}</Notice>
            : null}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
              <Button type="button" variant="outline" className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium" onClick={() => setCorrectionOpen(false)}>
                Batal
              </Button>
              <Button type="button" className="h-12 flex-1 rounded-full text-sm font-medium" onClick={saveCorrection}>
                Simpan koreksi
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

function RecapBadge({ status }: { status: RecapStatus }) {
  if (status === "Approved") {
    return <Badge tone="active">Approved</Badge>;
  }
  if (status === "Rejected") {
    return <Badge className="border-fcc-negative/20 bg-fcc-negative/10 text-fcc-negative">Rejected</Badge>;
  }
  return <Badge tone="ending">Pending</Badge>;
}
