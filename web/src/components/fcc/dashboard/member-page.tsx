"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Filter, History, Info, Minus, Plus, X } from "lucide-react";
import gsap from "gsap";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/unlumen-ui/count-up";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDateId } from "@/lib/date";
import {
  approvalStatusView,
  buildSubmissionHistory,
  type MemberLeaveRequest,
  type MemberPrivateTraining,
  type MemberRenewal,
  type SubmissionHistoryEntry,
} from "@/lib/member";
import { cn } from "@/lib/utils";
import {
  AvatarInitials,
  Badge,
  DashboardCard,
  EmptyState,
  ErrorState,
  type BadgeTone,
} from "./ui";
import {
  ExportButton,
  Field,
  Notice,
  PageBottomSpace,
  PageHeader,
  SearchField,
  SelectField,
  fieldClassName,
} from "./page-ui";
import { apiGet, apiPatchJson, apiPostJson } from "@/lib/dashboard-client";

type DbGender = "laki-laki" | "perempuan";
type DbCategory = "UMUM" | "PELAJAR";

type MemberRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  birthDate: Date | null;
  gender: DbGender | null;
  category: DbCategory;
  classId: string | null;
  registeredAt: Date;
  status: "PENDING" | "APPROVED" | "REJECTED";
  trainingSessions: number;
  class: { id: string; jenis: string } | null;
  account: { id: string; email: string | null; username: string | null; status: string } | null;
  memberships: { id: string; startDate: Date; endDate: Date; status: string }[];
};

type ClassRow = { id: string; jenis: string; status: string };

type MemberRowApi = Omit<MemberRow, "birthDate" | "registeredAt" | "memberships"> & {
  birthDate: string | null;
  registeredAt: string;
  memberships: { id: string; startDate: string; endDate: string; status: string }[];
};

type AdminLeaveRow = MemberLeaveRequest & { memberId: string };
type AdminRenewalRow = MemberRenewal & { memberId: string };
type AdminPrivateTrainingRow = MemberPrivateTraining & { memberId: string };

const submissionStatusTone: Record<SubmissionHistoryEntry["status"], BadgeTone> = {
  PENDING: "ending",
  APPROVED: "active",
  REJECTED: "expense",
};

function parseMemberRow(row: MemberRowApi): MemberRow {
  return {
    ...row,
    birthDate: row.birthDate ? new Date(row.birthDate) : null,
    registeredAt: new Date(row.registeredAt),
    memberships: row.memberships.map((membership) => ({
      ...membership,
      startDate: new Date(membership.startDate),
      endDate: new Date(membership.endDate),
    })),
  };
}

type MemberStatus = "Aktif" | "Akan berakhir" | "Tidak aktif" | "Pending";

const GENDER_LABEL: Record<DbGender, string> = {
  "laki-laki": "Laki-laki",
  perempuan: "Perempuan",
};

const CATEGORY_LABEL: Record<DbCategory, string> = {
  UMUM: "Umum",
  PELAJAR: "Pelajar",
};

function classKeyFromJenis(jenis: string): "boxing" | "muay-thai" | null {
  const j = jenis.toLowerCase();
  if (j.includes("boxing")) return "boxing";
  if (j.includes("muay") || j.includes("thai")) return "muay-thai";
  return null;
}

function classStyleColor(jenis: string) {
  const k = classKeyFromJenis(jenis);
  return k === "boxing" ? "var(--fcc-boxing)" : k === "muay-thai" ? "var(--fcc-muaythai)" : "var(--muted-foreground)";
}

const statusTone: Record<MemberStatus, BadgeTone> = {
  Aktif: "active",
  "Akan berakhir": "ending",
  "Tidak aktif": "inactive",
  Pending: "ending",
};

function derivedStatus(row: MemberRow, today: Date): MemberStatus {
  if (row.status === "PENDING") return "Pending";
  if (row.status === "REJECTED") return "Tidak aktif";
  const active = row.memberships.some(
    (m) => m.status === "ACTIVE" && m.startDate <= today && m.endDate >= today,
  );
  if (!active) return "Tidak aktif";
  const end = new Date(row.memberships
    .filter((m) => m.status === "ACTIVE" && m.startDate <= today && m.endDate >= today)
    .sort((a, b) => b.endDate.getTime() - a.endDate.getTime())[0]?.endDate ?? today);
  const daysLeft = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return daysLeft <= 7 ? "Akan berakhir" : "Aktif";
}

type NoticeTone = "success" | "info" | "error";

export function FccMemberPage() {
  const rootRef = useRef<HTMLElement>(null);
  const [today, setToday] = useState<Date | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [classFilter, setClassFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [notice, setNotice] = useState<{ tone: NoticeTone; text: string } | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "", email: "", phone: "", birthDate: "", gender: "laki-laki",
    category: "UMUM" as DbCategory, classId: "", password: "",
  });
  const [addError, setAddError] = useState<string | null>(null);
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewPackage, setRenewPackage] = useState("3");
  const [renewNominal, setRenewNominal] = useState("");
  const [renewError, setRenewError] = useState<string | null>(null);
  const [savingRenew, setSavingRenew] = useState(false);
  const [sessionBusyId, setSessionBusyId] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [savingAdd, setSavingAdd] = useState(false);
  const [leaves, setLeaves] = useState<AdminLeaveRow[]>([]);
  const [renewals, setRenewals] = useState<AdminRenewalRow[]>([]);
  const [privateTrainings, setPrivateTrainings] = useState<AdminPrivateTrainingRow[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<MemberRowApi[]>(`/api/admin/members`),
      apiGet<ClassRow[]>(`/api/admin/classes`),
      apiGet<AdminLeaveRow[]>(`/api/admin/leave-requests`),
      apiGet<AdminRenewalRow[]>(`/api/admin/renewals`),
      apiGet<AdminPrivateTrainingRow[]>(`/api/admin/private-trainings`),
    ])
      .then(([ms, cs, leaveRows, renewalRows, trainingRows]) => {
        if (active) {
          const parsed = ms.map(parseMemberRow);
          setMembers(parsed);
          setClasses(cs);
          setLeaves(leaveRows);
          setRenewals(renewalRows);
          setPrivateTrainings(trainingRows);
          if (parsed[0]) setSelectedId(parsed[0].id);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Gagal memuat data member.");
          setLoading(false);
        }
      })
      .finally(() => {
        if (active) setToday(new Date());
      });
    return () => { active = false; };
  }, [reloadKey]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-member-animate]", { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: "power3.out", stagger: 0.08, clearProps: "transform,opacity,visibility" });
      gsap.fromTo("[data-member-row]", { x: -10, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.35, ease: "power2.out", stagger: 0.04, delay: 0.15, clearProps: "transform,opacity,visibility" });
    }, root);
    return () => ctx.revert();
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return members.filter((m) => {
      const classMatch = classFilter === "all" || m.classId === classFilter;
      const textMatch = !normalized || m.name.toLowerCase().includes(normalized);
      return classMatch && textMatch;
    });
  }, [classFilter, members, query]);

  const summary = useMemo(() => {
    let active = 0, expiring = 0, inactive = 0, pending = 0;
    if (!today) return { active, expiring, inactive, pending, total: members.length };
    for (const m of members) {
      const s = derivedStatus(m, today);
      if (s === "Pending") pending += 1;
      else if (s === "Aktif") active += 1;
      else if (s === "Akan berakhir") expiring += 1;
      else inactive += 1;
    }
    return { active, expiring, inactive, pending, total: members.length };
  }, [members, today]);

  const selected = members.find((m) => m.id === selectedId) ?? members[0] ?? null;

  const selectedSubmissions = useMemo(() => {
    if (!selected) return [];
    return buildSubmissionHistory(
      leaves.filter((row) => row.memberId === selected.id),
      renewals.filter((row) => row.memberId === selected.id),
      privateTrainings.filter((row) => row.memberId === selected.id),
    );
  }, [leaves, privateTrainings, renewals, selected]);

  const classOptions = classes.filter((c) => c.status === "ACTIVE");

  function openMemberDetail(member: MemberRow) {
    setSelectedId(member.id);
    setSessionError(null);
    setDetailOpen(true);
  }

  function openRenew() {
    if (!selected || selected.status !== "APPROVED") return;
    setDetailOpen(false);
    setRenewPackage("3");
    setRenewNominal("");
    setRenewError(null);
    setRenewOpen(true);
  }

  async function saveRenewal() {
    if (!selected || savingRenew) return;
    const nominal = Number(renewNominal);
    if (!Number.isFinite(nominal) || nominal <= 0) {
      setRenewError("Isi nominal pembayaran tunai lebih dari nol.");
      return;
    }
    setSavingRenew(true);
    setRenewError(null);
    try {
      const result = await apiPostJson<{
        membership: { startDate: string; endDate: string };
      }>(`/api/admin/members/${selected.id}/membership`, {
        packageMonths: Number(renewPackage),
        amount: nominal,
      });
      await refreshMembers();
      setRenewOpen(false);
      setRenewNominal("");
      setDetailOpen(true);
      setNotice({
        tone: "success",
        text: `Pembayaran Rp ${nominal.toLocaleString("id-ID")} dikonfirmasi. Masa aktif baru ${formatDateId(new Date(result.membership.startDate))} – ${formatDateId(new Date(result.membership.endDate))}.`,
      });
    } catch (err) {
      setRenewError(err instanceof Error ? err.message : "Gagal memperpanjang membership.");
    } finally {
      setSavingRenew(false);
    }
  }

  async function adjustSessions(member: MemberRow, delta: number) {
    if (sessionBusyId) return;
    setSessionBusyId(member.id);
    setSessionError(null);
    try {
      const updated = parseMemberRow(
        await apiPatchJson<MemberRowApi>(`/api/admin/members/${member.id}/sessions`, { delta }),
      );
      setMembers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setSessionError(err instanceof Error ? err.message : "Gagal mengubah sesi latihan.");
    } finally {
      setSessionBusyId(null);
    }
  }

  function openAddMember() {
    setAddForm({
      name: "", email: "", phone: "", birthDate: "", gender: "laki-laki",
      category: "UMUM", classId: classOptions[0]?.id ?? "", password: "",
    });
    setAddError(null);
    setAddOpen(true);
  }

  async function saveNewMember() {
    if (savingAdd) return;
    const f = addForm;
    if (!f.name.trim() || !f.email.trim() || !f.phone.trim() || !f.birthDate || !f.classId || !f.password) {
      setAddError("Lengkapi nama, email, telepon, tanggal lahir, jenis kelamin, kelas, dan kata sandi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
      setAddError("Format email belum benar.");
      return;
    }
    setSavingAdd(true);
    try {
      await apiPostJson(`/api/admin/members`, {
        name: f.name.trim(),
        email: f.email.trim(),
        phone: f.phone.trim(),
        birthDate: f.birthDate,
        gender: f.gender,
        category: f.category,
        classId: f.classId,
        password: f.password,
      });
      setAddOpen(false);
      setAddForm({
        name: "", email: "", phone: "", birthDate: "", gender: "laki-laki",
        category: "UMUM", classId: classOptions[0]?.id ?? "", password: "",
      });
      setNotice({ tone: "success", text: "Member baru dibuat dengan status Pending. Setujui di halaman Verifikasi." });
      await refreshMembers();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Gagal membuat member.");
    } finally {
      setSavingAdd(false);
    }
  }

  async function refreshMembers() {
    const [ms, leaveRows, renewalRows, trainingRows] = await Promise.all([
      apiGet<MemberRowApi[]>(`/api/admin/members`),
      apiGet<AdminLeaveRow[]>(`/api/admin/leave-requests`),
      apiGet<AdminRenewalRow[]>(`/api/admin/renewals`),
      apiGet<AdminPrivateTrainingRow[]>(`/api/admin/private-trainings`),
    ]);
    setMembers(ms.map(parseMemberRow));
    setLeaves(leaveRows);
    setRenewals(renewalRows);
    setPrivateTrainings(trainingRows);
    if (ms[0] && !selectedId) setSelectedId(ms[0].id);
  }

  if (loading || !today) return <SkeletonPage />;

  if (loadError) {
    return (
      <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
        <PageHeader title="Member" subtitle="Data member dari database" />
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

  return (
    <section ref={rootRef} className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <div data-member-animate>
        <PageHeader
          title="Member"
          subtitle={
            <>
              <CountUp to={summary.active} separator="." /> aktif ·{" "}
              <CountUp to={summary.expiring} separator="." /> akan berakhir
              · <CountUp to={summary.inactive} separator="." /> tidak aktif
              · <CountUp to={summary.pending} separator="." /> pendaftaran menunggu
            </>
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                className="h-12 rounded-full px-5 text-sm font-medium"
                onClick={openAddMember}
              >
                <Plus className="size-4" />
                Tambah Membership
              </Button>
              <ExportButton label="Unduh daftar (PDF/CSV)" />
            </div>
          }
        />
      </div>

      {notice ? (
        <div data-member-animate>
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      ) : null}

      <div data-member-animate className="min-w-0">
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Cari nama member"
              label="Cari nama member"
            />
            <div className={cn("shrink-0", classFilter !== "all" && "lg:w-52")}>
              <SelectField
                value={classFilter}
                onChange={setClassFilter}
                label="Filter kelas"
                options={[
                  { value: "all", label: "Semua kelas" },
                  ...classOptions.map((c) => ({ value: c.id, label: c.jenis })),
                ]}
                placeholder="Filter kelas"
                leadingIcon={Filter}
                emptyValue="all"
                iconOnlyWhenEmpty
                triggerClassName="h-12 border border-border bg-card text-sm font-medium text-foreground hover:bg-accent"
              />
            </div>
          </div>

          {filtered.length > 0 ? (
            <>
              <div className="mt-4 hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border/60 text-xs text-muted-foreground">
                      <th className="pb-3 pr-3 font-medium">Nama</th>
                      <th className="pb-3 pr-3 font-medium">Kategori</th>
                      <th className="pb-3 pr-3 font-medium">Kelas</th>
                      <th className="pb-3 pr-3 font-medium">Sesi latihan</th>
                      <th className="pb-3 pr-3 font-medium">Masa aktif</th>
                      <th className="pb-3 pr-3 font-medium">Status</th>
                      <th className="pb-3 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((member) => {
                      const s = derivedStatus(member, today);
                      const latest = member.memberships
                        .filter((m) => m.status === "ACTIVE")
                        .sort((a, b) => b.endDate.getTime() - a.endDate.getTime())[0];
                      return (
                        <tr
                          key={member.id}
                          data-member-row
                          className={cn("border-b border-border/40 last:border-0", selectedId === member.id && "bg-foreground/[0.035]")}
                        >
                          <td className="py-2.5 pr-3">
                            <button
                              type="button"
                              onClick={() => openMemberDetail(member)}
                              className="flex items-center gap-3 text-left"
                            >
                              <AvatarInitials
                                initials={member.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "M"}
                                className="size-8"
                              />
                              <span className="font-medium hover:underline">{member.name}</span>
                            </button>
                          </td>
                          <td className="py-2.5 pr-3 text-muted-foreground">{CATEGORY_LABEL[member.category]}</td>
                          <td className="py-2.5 pr-3 text-muted-foreground">
                            {member.class ? member.class.jenis : "—"}
                          </td>
                          <td className="py-2.5 pr-3 text-muted-foreground tabular-nums">
                            {member.trainingSessions}
                          </td>
                          <td className="py-2.5 pr-3 text-muted-foreground">
                            {member.status === "PENDING" ? "Menunggu persetujuan" : latest ? `${formatDateId(latest.startDate)} – ${formatDateId(latest.endDate)}` : "—"}
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge tone={statusTone[s]}>{s}</Badge>
                          </td>
                          <td className="py-2.5 text-right">
                            <Button
                              type="button"
                              variant="outline"
                              className="h-8 rounded-full border-0 bg-foreground/[0.04] px-4 text-xs font-medium"
                              onClick={() => openMemberDetail(member)}
                            >
                              Detail
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="mt-4 grid gap-2.5 lg:hidden">
                {filtered.map((member) => {
                  const s = derivedStatus(member, today);
                  return (
                    <li key={member.id} data-member-row className="min-w-0 rounded-2xl border border-border/60 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => openMemberDetail(member)}
                          className="flex min-w-0 items-center gap-3 text-left"
                        >
                          <AvatarInitials
                            initials={member.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "M"}
                            className="size-8"
                          />
                          <div className="min-w-0">
                            <span className="block truncate text-sm font-medium hover:underline">{member.name}</span>
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                              {CATEGORY_LABEL[member.category]} · {member.class ? member.class.jenis : "—"} · {member.trainingSessions} sesi
                            </span>
                          </div>
                        </button>
                        <Button type="button" variant="outline" size="icon" aria-label={`Lihat detail ${member.name}`} title="Lihat detail member" onClick={() => openMemberDetail(member)} className="size-11 shrink-0 rounded-full border-0 bg-foreground/[0.04] hover:bg-foreground/[0.07]">
                          <Info className="size-4" />
                        </Button>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/40 pt-3">
                        <p className="min-w-0 truncate text-xs text-muted-foreground">
                          {member.status === "PENDING" ? "Menunggu persetujuan" : "—"}
                        </p>
                        <Badge tone={statusTone[s]} className="shrink-0">{s}</Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : members.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="Belum ada member"
                description="Member yang ditambahkan Admin atau mendaftar lewat halaman publik akan tampil di sini."
              />
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
              Tidak ada member yang cocok dengan filter ini.
            </div>
          )}

          <p className="mt-4 text-xs text-muted-foreground">
            Menampilkan <CountUp to={filtered.length} separator="." /> dari{" "}
            <CountUp to={summary.total} separator="." />
          </p>
        </DashboardCard>
      </div>

      <PageBottomSpace />

      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[calc(100svh-2rem)] w-full max-w-[520px] overflow-y-auto overscroll-contain rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5"
        >
          <SheetHeader className="gap-0 p-0 pr-10">
            <SheetTitle className="text-xl font-medium">Detail member</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted-foreground">Data member dan membership</SheetDescription>
          </SheetHeader>
          {selected ? (
            <MemberDetail
              member={selected}
              today={today}
              notice={notice}
              submissions={selectedSubmissions}
              onRenew={openRenew}
              onAdjustSessions={(delta) => void adjustSessions(selected, delta)}
              sessionBusy={sessionBusyId === selected.id}
              sessionError={sessionError}
            />
          ) : null}
        </SheetContent>
      </Sheet>

      <Sheet open={renewOpen} onOpenChange={setRenewOpen}>
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-w-[520px] rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-foreground shadow-[0_24px_70px_rgba(8,18,74,0.28)]"
        >
          <SheetHeader className="gap-0 p-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle className="text-xl font-semibold tracking-tight">Perpanjang Membership</SheetTitle>
                <SheetDescription className="mt-1 text-sm text-muted-foreground">
                  {selected?.name} · pilih paket dan isi nominal pembayaran tunai.
                </SheetDescription>
              </div>
              <SheetClose render={<button type="button" aria-label="Tutup perpanjangan" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]"><X className="size-5" /></button>} />
            </div>
          </SheetHeader>

          <div className="mt-5 space-y-3">
            <Field label="Paket perpanjangan">
              <SelectField
                value={renewPackage}
                onChange={setRenewPackage}
                label="Pilih paket perpanjangan"
                options={[
                  { value: "1", label: "1 Bulan" },
                  { value: "3", label: "3 Bulan" },
                  { value: "6", label: "6 Bulan" },
                ]}
              />
            </Field>
            <Field label="Nominal diterima (Rp)">
              <input
                type="number"
                min={1}
                value={renewNominal}
                onChange={(event) => setRenewNominal(event.target.value)}
                placeholder="Diisi admin setelah pembayaran tunai diterima"
                className={fieldClassName}
              />
            </Field>
            <p className="text-xs text-muted-foreground">
              Periode baru memakai bulan kalender dan mulai setelah tanggal akhir periode lama (Q2/Q3). Pembayaran tunai di camp dicatat sebagai pemasukan.
            </p>
            {renewError ? <Notice tone="error">{renewError}</Notice> : null}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium"
                onClick={() => {
                  setRenewOpen(false);
                  setDetailOpen(true);
                }}
              >
                Batal
              </Button>
              <Button
                type="button"
                disabled={savingRenew}
                className="h-12 flex-1 rounded-full text-sm font-medium"
                onClick={() => void saveRenewal()}
              >
                {savingRenew ? "Menyimpan..." : "Simpan perpanjangan"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-w-[520px] rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-foreground shadow-[0_24px_70px_rgba(8,18,74,0.28)]"
        >
          <SheetHeader className="gap-0 p-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle className="text-xl font-semibold tracking-tight">Tambah Membership</SheetTitle>
                <SheetDescription className="mt-1 text-sm text-muted-foreground">Data member baru berstatus Pending sampai disetujui dan pembayaran dikonfirmasi.</SheetDescription>
              </div>
              <SheetClose render={<button type="button" aria-label="Tutup form tambah membership" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]"><X className="size-5" /></button>} />
            </div>
          </SheetHeader>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Field label="Nama lengkap">
              <input value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} placeholder="Contoh: Karina Widyadhari" className={fieldClassName} />
            </Field>
            <Field label="Email">
              <input type="email" value={addForm.email} onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} placeholder="nama@email.com" className={fieldClassName} />
            </Field>
            <Field label="Nomor telepon">
              <input type="tel" value={addForm.phone} onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })} placeholder="0812-3456-7890" className={fieldClassName} />
            </Field>
            <Field label="Tanggal lahir">
              <input type="date" value={addForm.birthDate} onChange={(e) => setAddForm({ ...addForm, birthDate: e.target.value })} className={fieldClassName} />
            </Field>
            <Field label="Jenis kelamin">
              <SelectField value={addForm.gender} onChange={(v) => setAddForm({ ...addForm, gender: v as DbGender })} label="Pilih jenis kelamin" options={[
                { value: "laki-laki", label: "Laki-laki" },
                { value: "perempuan", label: "Perempuan" },
              ]} />
            </Field>
            <Field label="Kategori">
              <SelectField value={addForm.category} onChange={(v) => setAddForm({ ...addForm, category: v as DbCategory })} label="Pilih kategori" options={[
                { value: "UMUM", label: "Umum" },
                { value: "PELAJAR", label: "Pelajar" },
              ]} />
            </Field>
            <Field label="Kelas">
              <SelectField value={addForm.classId} onChange={(v) => setAddForm({ ...addForm, classId: v })} label="Pilih kelas" options={classOptions.map((c) => ({ value: c.id, label: c.jenis }))} />
            </Field>
            <Field label="Kata sandi awal">
              <input type="password" value={addForm.password} onChange={(e) => setAddForm({ ...addForm, password: e.target.value })} placeholder="Minimal 8 karakter" className={fieldClassName} />
            </Field>
          </div>

          {addError ? <div className="mt-3"><Notice tone="error">{addError}</Notice></div> : null}

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
            <Button type="button" variant="outline" className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium" onClick={() => setAddOpen(false)}>Batal</Button>
            <Button type="button" disabled={savingAdd} className="h-12 flex-1 rounded-full text-sm font-medium" onClick={saveNewMember}>
              {savingAdd ? "Menyimpan..." : "Simpan sebagai Pending"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
}

function SkeletonPage() {
  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <div className="min-h-64 animate-pulse rounded-3xl bg-muted" />
    </section>
  );
}

function MemberDetail({
  member,
  today,
  notice,
  submissions,
  onRenew,
  onAdjustSessions,
  sessionBusy,
  sessionError,
}: {
  member: MemberRow;
  today: Date;
  notice: { tone: NoticeTone; text: string } | null;
  submissions: SubmissionHistoryEntry[];
  onRenew: () => void;
  onAdjustSessions: (delta: number) => void;
  sessionBusy: boolean;
  sessionError: string | null;
}) {
  const latest = member.memberships
    .filter((m) => m.status === "ACTIVE")
    .sort((a, b) => b.endDate.getTime() - a.endDate.getTime())[0];
  const s = derivedStatus(member, today);
  const initials = member.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "M";

  return (
    <div className="min-w-0">
      <div className="flex items-start gap-4">
        <AvatarInitials initials={initials} className="size-14 text-base" />
        <div className="min-w-0">
          <h3 className="truncate text-xl font-medium">{member.name}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">Member FCC</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone={statusTone[s]}>{s}</Badge>
        <Badge tone="neutral">{CATEGORY_LABEL[member.category]}</Badge>
        <span
          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-[11px] font-medium"
          style={{ color: classStyleColor(member.class?.jenis ?? "") }}
        >
          {member.class?.jenis ?? "—"}
        </span>
      </div>

      {notice ? <div className="mt-4"><Notice tone={notice.tone}>{notice.text}</Notice></div> : null}

      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border/60 p-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">Sesi latihan</p>
          <p className="text-xs text-muted-foreground">Atur jumlah sesi latihan member.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Kurangi sesi latihan ${member.name}`}
            disabled={sessionBusy || member.trainingSessions <= 0}
            onClick={() => onAdjustSessions(-1)}
            className="size-10 rounded-full border-border bg-card"
          >
            <Minus className="size-4" />
          </Button>
          <span className="min-w-8 text-center text-lg font-semibold tabular-nums">{member.trainingSessions}</span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Tambah sesi latihan ${member.name}`}
            disabled={sessionBusy}
            onClick={() => onAdjustSessions(1)}
            className="size-10 rounded-full border-border bg-card"
          >
            <Plus className="size-4" />
          </Button>
        </div>
      </div>
      {sessionError ? <div className="mt-2"><Notice tone="error">{sessionError}</Notice></div> : null}

      <dl className="mt-5 space-y-2 text-sm">
        <DetailRow label="WhatsApp" value={member.phone ?? "—"} />
        {member.email ? <DetailRow label="Email" value={member.email} /> : null}
        {member.birthDate ? <DetailRow label="Tanggal lahir" value={formatDateId(member.birthDate)} /> : null}
        {member.gender ? <DetailRow label="Jenis kelamin" value={GENDER_LABEL[member.gender]} /> : null}
        <DetailRow label="Masa aktif" value={member.status === "PENDING" ? "Menunggu persetujuan & pembayaran" : latest ? `${formatDateId(latest.startDate)} – ${formatDateId(latest.endDate)}` : "—"} />
        <DetailRow label="Member sejak" value={formatDateId(member.registeredAt)} />
      </dl>

      {member.status === "APPROVED" ? (
        <Button
          type="button"
          onClick={onRenew}
          className="mt-5 h-12 w-full rounded-full text-sm font-medium"
        >
          Perpanjang Membership
        </Button>
      ) : null}
      <Link
        href="/dashboard/verifikasi"
        className={cn(
          "inline-flex h-12 w-full items-center justify-center rounded-full px-4 text-sm font-medium",
          member.status === "APPROVED"
            ? "mt-2 border border-border bg-card text-foreground"
            : "mt-5 bg-primary text-primary-foreground",
        )}
      >
        Buka pusat verifikasi
      </Link>
      <p className="mt-2 text-xs text-muted-foreground">
        {s === "Pending"
          ? "Setujui pendaftaran dan konfirmasi pembayaran di halaman Verifikasi."
          : "Perpanjangan diajukan Member lalu disetujui dan dicatat pembayarannya di halaman Verifikasi."}
      </p>

      <div className="mt-5 border-t border-border/60 pt-4">
        <p className="text-sm font-medium">Riwayat perpanjangan</p>
        <ul className="mt-3 space-y-3">
          {[...member.memberships]
            .sort((a, b) => b.startDate.getTime() - a.startDate.getTime())
            .map((m, index) => (
              <li key={`m-${index}`} className="flex gap-2 text-sm">
                <History className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-medium">Masa aktif {formatDateId(m.startDate)} – {formatDateId(m.endDate)}</p>
                  <p className="text-xs text-muted-foreground">Status {m.status === "ACTIVE" ? "Aktif" : m.status}</p>
                </div>
              </li>
            ))}
        </ul>
      </div>

      <div className="mt-5 border-t border-border/60 pt-4">
        <p className="text-sm font-medium">Riwayat pengajuan</p>
        {submissions.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Belum ada pengajuan izin latihan, perpanjangan, atau Private Training.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {submissions.map((entry) => {
              const statusView = approvalStatusView(entry.status);
              return (
                <li key={entry.key} className="rounded-xl border border-border/50 p-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {entry.kindLabel}
                      </p>
                      <p className="mt-0.5 font-medium">{entry.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{entry.meta}</p>
                    </div>
                    <Badge tone={submissionStatusTone[entry.status]}>{statusView.label}</Badge>
                  </div>
                  {entry.detail ? (
                    <p className="mt-2 text-xs text-muted-foreground">{entry.detail}</p>
                  ) : null}
                  {entry.note ? (
                    <p className="mt-1 text-xs text-muted-foreground">{entry.note}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 pb-2 last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium break-words">{value}</dd>
    </div>
  );
}
