"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Filter, History, Plus, X } from "lucide-react";
import gsap from "gsap";
import { AnimatedDropdown } from "@/components/ui/animated-dropdown";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { dashboardToday, type ClassKey } from "@/lib/data/dashboard";
import {
  memberRecords,
  memberSummary,
  type MemberCategory,
  type MemberRecord,
  type MemberStatus,
} from "@/lib/data/member";
import {
  calculateRenewalPeriod,
  formatDateId,
  parseDisplayDateId,
  toIsoDate,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import {
  AvatarInitials,
  Badge,
  DashboardCard,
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

type ClassFilter = "all" | ClassKey;

const classFilters: { id: ClassFilter; label: string }[] = [
  { id: "all", label: "Semua kelas" },
  { id: "boxing", label: "Boxing" },
  { id: "muay-thai", label: "Muay Thai" },
];

const statusTone: Record<MemberStatus, BadgeTone> = {
  Aktif: "active",
  "Akan berakhir": "ending",
  "Tidak aktif": "inactive",
  Pending: "ending",
};

const packageOptions = [
  { value: "1", label: "1 Bulan" },
  { value: "3", label: "3 Bulan" },
  { value: "6", label: "6 Bulan" },
];

type MemberNotice = {
  tone: "success" | "info" | "error";
  text: string;
} | null;

type AddMemberForm = {
  name: string;
  email: string;
  phone: string;
  birthDate: string;
  gender: string;
  category: MemberCategory;
  classKey: ClassKey;
  packageMonths: string;
};

const emptyAddForm: AddMemberForm = {
  name: "",
  email: "",
  phone: "",
  birthDate: "",
  gender: "",
  category: "Umum",
  classKey: "boxing",
  packageMonths: "3",
};

export function FccMemberPage() {
  const rootRef = useRef<HTMLElement>(null);
  const [members, setMembers] = useState<MemberRecord[]>(memberRecords);
  const [classFilter, setClassFilter] = useState<ClassFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(memberRecords[0].id);
  const [notice, setNotice] = useState<MemberNotice>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<AddMemberForm>(emptyAddForm);
  const [addError, setAddError] = useState<string | null>(null);
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewPackage, setRenewPackage] = useState("3");
  const [renewNominal, setRenewNominal] = useState("");
  const [renewError, setRenewError] = useState<string | null>(null);

  const addedPendingCount = useMemo(
    () =>
      members.filter(
        (member) =>
          member.status === "Pending" &&
          !memberRecords.some((record) => record.id === member.id),
      ).length,
    [members],
  );

  const addedCount = members.length - memberRecords.length;

  useEffect(() => {
    const root = rootRef.current;
    if (
      !root ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-member-animate]",
        { y: 16, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.5,
          ease: "power3.out",
          stagger: 0.08,
          clearProps: "transform,opacity,visibility",
        },
      );
      gsap.fromTo(
        "[data-member-row]",
        { x: -10, autoAlpha: 0 },
        {
          x: 0,
          autoAlpha: 1,
          duration: 0.35,
          ease: "power2.out",
          stagger: 0.04,
          delay: 0.15,
          clearProps: "transform,opacity,visibility",
        },
      );
    }, root);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const detail = rootRef.current?.querySelector("[data-member-detail]");
    if (
      !detail ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    gsap.fromTo(
      detail,
      { y: 10, autoAlpha: 0.4 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.3,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      },
    );
  }, [selectedId]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return members.filter(
      (member) =>
        (classFilter === "all" || member.classKey === classFilter) &&
        (!normalized || member.name.toLowerCase().includes(normalized)),
    );
  }, [classFilter, members, query]);

  const selected =
    filtered.find((member) => member.id === selectedId) ??
    filtered[0] ??
    members.find((member) => member.id === selectedId) ??
    members[0];

  function selectMember(id: string) {
    setSelectedId(id);
    setNotice(null);
  }

  function openAddMember() {
    setAddForm(emptyAddForm);
    setAddError(null);
    setAddOpen(true);
  }

  function saveNewMember() {
    const name = addForm.name.trim();
    const email = addForm.email.trim();
    const phone = addForm.phone.trim();

    if (!name || !email || !phone || !addForm.birthDate || !addForm.gender) {
      setAddError("Lengkapi nama, email, telepon, tanggal lahir, dan jenis kelamin.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAddError("Format email belum benar.");
      return;
    }

    const initials =
      name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("") || "M";
    const months = Number(addForm.packageMonths);
    const id = `member-${Date.now()}`;
    const newMember: MemberRecord = {
      id,
      name,
      initials,
      category: addForm.category,
      classKey: addForm.classKey,
      periodStart: "—",
      periodEnd: "—",
      status: "Pending",
      whatsapp: phone,
      memberSince: formatDateId(dashboardToday.iso),
      email,
      birthDate: formatDateId(addForm.birthDate),
      gender: addForm.gender,
      packageLabel: `${months} Bulan`,
      history: [
        {
          label: `Pendaftaran ${months} Bulan dibuat admin`,
          detail: `${formatDateId(dashboardToday.iso)} · menunggu persetujuan dan pembayaran`,
        },
      ],
    };

    setMembers((current) => [newMember, ...current]);
    setClassFilter("all");
    setQuery("");
    setSelectedId(id);
    setAddOpen(false);
    setAddForm(emptyAddForm);
    setAddError(null);
    setNotice({
      tone: "success",
      text: `${name} ditambahkan dengan status Pending. Membership aktif setelah disetujui dan pembayaran dikonfirmasi.`,
    });
  }

  function openRenew() {
    if (!selected || selected.status === "Pending") return;
    setRenewPackage("3");
    setRenewNominal("");
    setRenewError(null);
    setRenewOpen(true);
  }

  function saveRenewal() {
    if (!selected) return;

    const nominal = Number(renewNominal);
    if (!Number.isFinite(nominal) || nominal <= 0) {
      setRenewError("Isi nominal pembayaran tunai lebih dari nol.");
      return;
    }

    const currentEnd = parseDisplayDateId(selected.periodEnd);
    if (!currentEnd) {
      setRenewError("Tanggal akhir masa aktif tidak valid.");
      return;
    }

    const months = Number(renewPackage);
    const period = calculateRenewalPeriod(toIsoDate(currentEnd), months);
    const sameYear = period.startIso.slice(0, 4) === period.endIso.slice(0, 4);
    const startLabel = sameYear
      ? formatDateId(period.startIso).replace(/\s+\d{4}$/, "")
      : formatDateId(period.startIso);
    const endLabel = formatDateId(period.endIso);

    setMembers((current) =>
      current.map((member) =>
        member.id === selected.id
          ? {
              ...member,
              status: "Aktif",
              periodStart: startLabel,
              periodEnd: endLabel,
              daysLeft: undefined,
              history: [
                {
                  label: `Perpanjang ${startLabel} – ${endLabel}`,
                  detail: `Dikonfirmasi admin Anda · Rp ${nominal.toLocaleString("id-ID")}`,
                },
                ...member.history,
              ],
            }
          : member,
      ),
    );
    setRenewOpen(false);
    setRenewNominal("");
    setRenewError(null);
    setNotice({
      tone: "success",
      text: `Pembayaran Rp ${nominal.toLocaleString("id-ID")} dikonfirmasi. Masa aktif baru ${startLabel} – ${endLabel}.`,
    });
  }

  return (
    <section ref={rootRef} className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <div data-member-animate>
        <PageHeader
          title="Member"
          subtitle={`${memberSummary.active} aktif · ${memberSummary.expiring} akan berakhir · ${memberSummary.inactive} tidak aktif · ${memberSummary.pending + addedPendingCount} pendaftaran menunggu · data contoh`}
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

      <div className="grid min-w-0 gap-4 xl:grid-cols-[1.65fr_0.85fr]">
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
              <AnimatedDropdown
                id="member-class-filter"
                value={classFilter}
                options={classFilters.map((filter) => ({
                  value: filter.id,
                  label: filter.label,
                }))}
                placeholder="Filter kelas"
                onChange={(value) => setClassFilter(value as ClassFilter)}
                leadingIcon={Filter}
                emptyValue="all"
                iconOnlyWhenEmpty
                ariaLabel="Filter kelas"
                triggerClassName="h-12 border border-border bg-card text-sm font-medium text-foreground hover:bg-accent"
              />
            </div>
          </div>

          {filtered.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-xs text-muted-foreground">
                    <th className="pb-3 pr-3 font-medium">Nama</th>
                    <th className="pb-3 pr-3 font-medium">Kategori</th>
                    <th className="pb-3 pr-3 font-medium">Kelas</th>
                    <th className="pb-3 pr-3 font-medium">Masa aktif</th>
                    <th className="pb-3 pr-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((member) => (
                    <tr
                      key={member.id}
                      data-member-row
                      className={cn(
                        "border-b border-border/40 last:border-0",
                        selected.id === member.id && "bg-foreground/[0.035]",
                      )}
                    >
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() => selectMember(member.id)}
                          className="flex items-center gap-3 text-left"
                        >
                          <AvatarInitials
                            initials={member.initials}
                            classKey={member.classKey}
                          />
                          <span className="font-medium hover:underline">
                            {member.name}
                          </span>
                        </button>
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {member.category}
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {member.classKey === "boxing" ? "Boxing" : "Muay Thai"}
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {member.status === "Pending"
                          ? "Menunggu persetujuan"
                          : `${member.periodStart} – ${member.periodEnd}`}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge tone={statusTone[member.status]}>
                          {member.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          className="h-8 rounded-full border-0 bg-foreground/[0.04] px-4 text-xs font-medium"
                          onClick={() => {
                            selectMember(member.id);
                            if (
                              member.status !== "Aktif" &&
                              member.status !== "Pending"
                            ) {
                              setNotice({
                                tone: "info",
                                text: "Pilih Perpanjang membership di panel detail untuk mengisi paket dan nominal pembayaran.",
                              });
                            }
                          }}
                        >
                          {member.status === "Aktif" ||
                          member.status === "Pending"
                            ? "Detail"
                            : "Perpanjang"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
              Tidak ada member yang cocok dengan filter ini.
            </div>
          )}

          <p className="mt-4 text-xs text-muted-foreground">
            Menampilkan {filtered.length} dari {memberSummary.total + addedCount}{" "}
            (data contoh)
          </p>
          </DashboardCard>
        </div>

        <div data-member-detail className="min-w-0 self-start">
          <MemberDetail
            member={selected}
            notice={notice}
            onRenew={openRenew}
          />
        </div>
      </div>

      <PageBottomSpace />

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-w-[520px] rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-foreground shadow-[0_24px_70px_rgba(8,18,74,0.28)]"
        >
          <SheetHeader className="gap-0 p-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle className="text-xl font-semibold tracking-tight">
                  Tambah Membership
                </SheetTitle>
                <SheetDescription className="mt-1 text-sm text-muted-foreground">
                  Data member baru berstatus Pending sampai disetujui dan
                  pembayaran dikonfirmasi.
                </SheetDescription>
              </div>
              <SheetClose
                render={
                  <button
                    type="button"
                    aria-label="Tutup form tambah membership"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]"
                  />
                }
              >
                <X className="size-5" />
              </SheetClose>
            </div>
          </SheetHeader>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Field label="Nama lengkap">
              <input
                value={addForm.name}
                onChange={(event) =>
                  setAddForm((form) => ({ ...form, name: event.target.value }))
                }
                placeholder="Contoh: Karina Widyadhari"
                className={fieldClassName}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={addForm.email}
                onChange={(event) =>
                  setAddForm((form) => ({ ...form, email: event.target.value }))
                }
                placeholder="nama@email.com"
                className={fieldClassName}
              />
            </Field>
            <Field label="Nomor telepon">
              <input
                type="tel"
                value={addForm.phone}
                onChange={(event) =>
                  setAddForm((form) => ({ ...form, phone: event.target.value }))
                }
                placeholder="0812-3456-7890"
                className={fieldClassName}
              />
            </Field>
            <Field label="Tanggal lahir">
              <input
                type="date"
                value={addForm.birthDate}
                onChange={(event) =>
                  setAddForm((form) => ({
                    ...form,
                    birthDate: event.target.value,
                  }))
                }
                className={fieldClassName}
              />
            </Field>
            <Field label="Jenis kelamin">
              <SelectField
                value={addForm.gender}
                onChange={(value) =>
                  setAddForm((form) => ({ ...form, gender: value }))
                }
                label="Pilih jenis kelamin"
              >
                <option value="">Pilih jenis kelamin</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </SelectField>
            </Field>
            <Field label="Kategori">
              <SelectField
                value={addForm.category}
                onChange={(value) =>
                  setAddForm((form) => ({
                    ...form,
                    category: value as MemberCategory,
                  }))
                }
                label="Pilih kategori"
              >
                <option value="Umum">Umum</option>
                <option value="Pelajar">Pelajar</option>
              </SelectField>
            </Field>
            <Field label="Kelas">
              <SelectField
                value={addForm.classKey}
                onChange={(value) =>
                  setAddForm((form) => ({
                    ...form,
                    classKey: value as ClassKey,
                  }))
                }
                label="Pilih kelas"
              >
                <option value="boxing">Boxing</option>
                <option value="muay-thai">Muay Thai</option>
              </SelectField>
            </Field>
            <Field label="Paket membership">
              <SelectField
                value={addForm.packageMonths}
                onChange={(value) =>
                  setAddForm((form) => ({ ...form, packageMonths: value }))
                }
                label="Pilih paket membership"
              >
                {packageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectField>
            </Field>
          </div>

          {addError ? (
            <div className="mt-3">
              <Notice tone="error">{addError}</Notice>
            </div>
          ) : null}

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium"
              onClick={() => setAddOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              className="h-12 flex-1 rounded-full text-sm font-medium"
              onClick={saveNewMember}
            >
              Simpan sebagai Pending
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={renewOpen} onOpenChange={setRenewOpen}>
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-w-[440px] rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-foreground shadow-[0_24px_70px_rgba(8,18,74,0.28)]"
        >
          <SheetHeader className="gap-0 p-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle className="text-xl font-semibold tracking-tight">
                  Perpanjang membership
                </SheetTitle>
                <SheetDescription className="mt-1 text-sm text-muted-foreground">
                  {selected?.name} · masa aktif saat ini sampai{" "}
                  {selected?.periodEnd}
                </SheetDescription>
              </div>
              <SheetClose
                render={
                  <button
                    type="button"
                    aria-label="Tutup perpanjangan"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]"
                  />
                }
              >
                <X className="size-5" />
              </SheetClose>
            </div>
          </SheetHeader>

          <div className="mt-5 space-y-3">
            <Field label="Paket perpanjangan">
              <SelectField
                value={renewPackage}
                onChange={setRenewPackage}
                label="Pilih paket perpanjangan"
              >
                {packageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SelectField>
            </Field>
            <Field label="Nominal diterima (Rp)">
              <input
                type="number"
                min={0}
                value={renewNominal}
                onChange={(event) => setRenewNominal(event.target.value)}
                placeholder="Diisi admin setelah pembayaran tunai diterima"
                className={fieldClassName}
              />
            </Field>
            <p className="text-xs text-muted-foreground">
              Periode baru memakai bulan kalender dan mulai setelah tanggal akhir
              periode lama (Q2/Q3). Nominal diisi manual oleh Admin (Q18).
            </p>
            {renewError ? <Notice tone="error">{renewError}</Notice> : null}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium"
                onClick={() => setRenewOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="button"
                className="h-12 flex-1 rounded-full text-sm font-medium"
                onClick={saveRenewal}
              >
                Konfirmasi pembayaran
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
}

function MemberDetail({
  member,
  notice,
  onRenew,
}: {
  member: MemberRecord;
  notice: MemberNotice;
  onRenew: () => void;
}) {
  const isPending = member.status === "Pending";

  return (
    <DashboardCard className="min-w-0 self-start rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
      <div className="flex items-start gap-4">
        <AvatarInitials
          initials={member.initials}
          classKey={member.classKey}
          className="size-14 text-base"
        />
        <div className="min-w-0">
          <h3 className="truncate text-xl font-medium">{member.name}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">Member FCC</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone={statusTone[member.status]}>{member.status}</Badge>
        <Badge tone="neutral">{member.category}</Badge>
        <Badge tone={member.classKey === "boxing" ? "boxing" : "muaythai"}>
          {member.classKey === "boxing" ? "Boxing" : "Muay Thai"}
        </Badge>
      </div>

      <dl className="mt-5 space-y-2 text-sm">
        <DetailRow label="WhatsApp" value={member.whatsapp} />
        {member.email ? <DetailRow label="Email" value={member.email} /> : null}
        {member.birthDate ? (
          <DetailRow label="Tanggal lahir" value={member.birthDate} />
        ) : null}
        {member.gender ? (
          <DetailRow label="Jenis kelamin" value={member.gender} />
        ) : null}
        {member.packageLabel ? (
          <DetailRow label="Paket" value={member.packageLabel} />
        ) : null}
        <DetailRow
          label="Masa aktif"
          value={
            isPending
              ? "Menunggu persetujuan & pembayaran"
              : `${member.periodStart} – ${member.periodEnd}`
          }
        />
        {member.daysLeft !== undefined ? (
          <DetailRow label="Sisa" value={`${member.daysLeft} hari`} />
        ) : null}
        <DetailRow label="Member sejak" value={member.memberSince} />
      </dl>

      <Button
        type="button"
        disabled={isPending}
        className="mt-5 h-12 w-full rounded-full text-sm font-medium"
        onClick={onRenew}
      >
        {isPending
          ? "Menunggu persetujuan & pembayaran"
          : "Perpanjang membership"}
      </Button>

      {notice ? (
        <div className="mt-3">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      ) : null}

      <div className="mt-5 border-t border-border/60 pt-4">
        <p className="text-sm font-medium">Riwayat perpanjangan</p>
        <ul className="mt-3 space-y-3">
          {member.history.map((item, index) => (
            <li key={`${item.label}-${index}`} className="flex gap-2 text-sm">
              <History className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="font-medium">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </DashboardCard>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 pb-2 last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
