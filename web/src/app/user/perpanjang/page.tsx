"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Banknote, CreditCard } from "lucide-react";
import { UserPageShell, UserTopBar, UserToast } from "@/components/fcc/user/user-shell";
import { UserRenewalSkeleton } from "@/components/fcc/user/user-page-skeletons";
import { UserEmptyState, UserPageError } from "@/components/fcc/user/user-states";
import { apiGet, apiPostJson } from "@/lib/dashboard-client";
import { formatDateId } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import {
  MEMBERSHIP_MONTHLY_RATES,
  apiDateOnly,
  approvalStatusView,
  categoryLabel,
  daysUntil,
  formatDateTimeId,
  getActiveMembership,
  membershipPackageOptions,
  upcomingWeekdayLabels,
  type MemberClassOption,
  type MemberProfile,
  type MemberRenewal,
  type MemberRenewalMutation,
  type MemberScheduleResponse,
} from "@/lib/member";
import { cn } from "@/lib/utils";

type RenewalData = {
  profile: MemberProfile;
  schedule: MemberScheduleResponse;
  classes: MemberClassOption[];
  renewals: MemberRenewal[];
};

const statusToneClass = {
  pending: "bg-[#fff5dc] text-[#7a5b00]",
  approved: "bg-[#e9f9ef] text-[#176d3f]",
  rejected: "bg-[#fff1f2] text-[#b52835]",
} as const;

// PRD FR-07: kelas hanya Boxing dan Muay Thai.
const RENEWAL_CLASS_NAMES = new Set(["boxing", "muay thai"]);

const PAYMENT_METHODS = [
  {
    id: "tunai",
    label: "Tunai di camp",
    description: "Bayar di camp, diverifikasi admin",
    icon: Banknote,
  },
  {
    id: "online",
    label: "Bayar online",
    description: "Bayar via QRIS atau transfer",
    icon: CreditCard,
  },
] as const;

type PaymentMethod = (typeof PAYMENT_METHODS)[number]["id"];

export default function UserRenewalPage() {
  const [data, setData] = useState<RenewalData | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedPackage, setSelectedPackage] = useState(3);
  const [selectedClass, setSelectedClass] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tunai");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<MemberRenewal | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiGet<MemberProfile>("/api/member/me"),
      apiGet<MemberScheduleResponse>("/api/member/schedule"),
      apiGet<MemberClassOption[]>("/api/public/classes"),
      apiGet<MemberRenewal[]>("/api/member/renewals"),
    ])
      .then(([profile, schedule, classes, renewals]) => {
        if (cancelled) return;
        const activeClasses = classes.filter(
          (item) =>
            item.status === "ACTIVE" &&
            RENEWAL_CLASS_NAMES.has(item.jenis.trim().toLowerCase()),
        );
        const defaultClass =
          activeClasses.find((item) => item.id === profile.classId)?.id ??
          activeClasses[0]?.id ??
          "";
        setData({ profile, schedule, classes: activeClasses, renewals });
        setNow(new Date());
        setSelectedClass(defaultClass);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat halaman perpanjangan.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function retryLoad() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  async function submitRenewal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!selectedClass) {
      setSubmitError("Pilih kelas perpanjangan dulu.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await apiPostJson<MemberRenewalMutation>(
        "/api/member/renewals",
        { packageMonths: selectedPackage, classId: selectedClass },
      );
      setData((current) =>
        current
          ? {
              ...current,
              renewals: [
                result.renewal,
                ...current.renewals.filter(
                  (item) => item.id !== result.renewal.id,
                ),
              ],
            }
          : current,
      );
      setLastSubmitted(result.renewal);
      setNotice(
        result.idempotent
          ? "Pengajuan yang sama masih menunggu verifikasi admin."
          : paymentMethod === "online"
            ? "Pengajuan perpanjangan dikirim. Selesaikan pembayaran online, lalu tunggu verifikasi admin."
            : "Pengajuan perpanjangan dikirim. Bayar tunai di camp, lalu tunggu verifikasi admin.",
      );
    } catch (submitFailure) {
      setSubmitError(
        submitFailure instanceof Error
          ? submitFailure.message
          : "Gagal mengirim pengajuan perpanjangan.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <UserPageShell>
        <UserRenewalSkeleton />
      </UserPageShell>
    );
  }

  if (error || !data || !now) {
    return (
      <UserPageShell>
        <UserPageError
          message={error ?? "Gagal memuat halaman perpanjangan."}
          onRetry={retryLoad}
        />
      </UserPageShell>
    );
  }

  const { profile, schedule, classes, renewals } = data;
  const activeMembership = getActiveMembership(profile, now);
  const remainingDays = activeMembership
    ? daysUntil(activeMembership.endDate, now)
    : null;
  const packages = membershipPackageOptions(profile.category);
  const selectedPackageData =
    packages.find((option) => option.months === selectedPackage) ??
    packages[0];
  const monthlyRate = MEMBERSHIP_MONTHLY_RATES[profile.category];
  const category = categoryLabel(profile.category);
  const paymentInstruction =
    paymentMethod === "online"
      ? "Selesaikan pembayaran online"
      : "Bayar tunai di camp";

  return (
    <UserPageShell>
      <UserTopBar title="Perpanjang Member" />

      <section className="px-4 pb-9 pt-1">
        <div className="rounded-[2rem] border border-white/20 bg-white/10 p-5 text-white shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/65">
            Status member
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight">
            {activeMembership
              ? `Aktif sampai ${formatDateId(apiDateOnly(activeMembership.endDate))}`
              : "Belum ada membership aktif"}
          </h2>
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-white/80">
              {activeMembership
                ? `Sisa ${remainingDays ?? 0} hari`
                : "Ajukan perpanjangan untuk mengaktifkan kembali"}
            </p>
            <span className="rounded-full bg-white px-4 py-1.5 text-sm font-bold text-[#2046e9]">
              {profile.class.jenis}
            </span>
          </div>
        </div>
      </section>

      <section className="relative z-10 flex-1 rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6 text-[#101633]">
        <form onSubmit={(event) => void submitRenewal(event)} noValidate>
          <h2 className="text-xl font-extrabold tracking-tight">Pilih paket</h2>
          <p className="mt-1 text-sm font-medium text-[#6f7c95]">
            Kategori {category} - {formatRupiah(monthlyRate)}/bulan
          </p>

          <div className="mt-4 space-y-3">
            {packages.map((option) => {
              const active = selectedPackage === option.months;

              return (
                <button
                  key={option.months}
                  type="button"
                  onClick={() => setSelectedPackage(option.months)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-[1.4rem] border p-4 text-left transition-colors",
                    active
                      ? "border-[#2046e9] bg-[#f1f5ff] shadow-[inset_0_0_0_1px_rgba(32,70,233,0.08)]"
                      : "border-[#dfe7f5] bg-white hover:bg-[#f8faff]",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block text-base font-bold">
                      {option.title}
                    </span>
                    <span className="mt-1 block text-[13px] leading-5 text-[#6f7c95]">
                      {option.months} bulan - mulai setelah periode lama
                    </span>
                  </span>
                  <span className="shrink-0 text-base font-extrabold">
                    {formatRupiah(option.price)}
                  </span>
                </button>
              );
            })}
          </div>

          <h2 className="mt-6 text-xl font-extrabold tracking-tight">Kelas</h2>

          {classes.length === 0 ? (
            <UserEmptyState
              className="mt-3"
              title="Belum ada kelas aktif"
              description="Hubungi admin untuk informasi kelas yang tersedia."
            />
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3">
              {classes.map((option) => {
                const active = selectedClass === option.id;
                const weekdayLabels = upcomingWeekdayLabels(
                  schedule.sessions.filter(
                    (session) => session.classId === option.id,
                  ),
                  now,
                );

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedClass(option.id)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-[1.4rem] border px-3 py-4 text-center transition-colors",
                      active
                        ? "border-[#2046e9] bg-[#f1f5ff]"
                        : "border-[#dfe7f5] bg-white hover:bg-[#f8faff]",
                    )}
                  >
                    <span
                      className={cn(
                        "block text-base font-bold",
                        active ? "text-[#2046e9]" : "text-[#33405e]",
                      )}
                    >
                      {option.jenis}
                    </span>
                    <span className="mt-1 block text-[13px] text-[#6f7c95]">
                      {weekdayLabels.length > 0
                        ? weekdayLabels.join(" - ")
                        : "Belum ada jadwal"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <h2 className="mt-6 text-xl font-extrabold tracking-tight">
            Metode pembayaran
          </h2>

          <div
            className="mt-3 space-y-2.5"
            role="group"
            aria-label="Metode pembayaran"
          >
            {PAYMENT_METHODS.map((method) => {
              const active = paymentMethod === method.id;
              const Icon = method.icon;

              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-[1.25rem] border p-3 text-left transition-colors",
                    active
                      ? "border-[#2046e9] bg-[#eef3ff] shadow-[inset_0_0_0_1px_rgba(32,70,233,0.12)]"
                      : "border-[#dfe7f5] bg-white hover:bg-[#f8faff]",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-[18px] shrink-0 items-center justify-center",
                      active ? "text-[#2046e9]" : "text-[#73809c]",
                    )}
                  >
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-[#101633]">
                      {method.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] font-medium text-[#73809c]">
                      {method.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#edf1f8] pt-5">
            <span className="text-base font-medium text-[#6d7994]">Total</span>
            <span className="text-xl font-extrabold">
              {formatRupiah(selectedPackageData.price)}
            </span>
          </div>

          {lastSubmitted ? (
            <div className="mt-4 rounded-[1.4rem] border border-[#efd394] bg-[#fff5dc] p-4 text-[#6b4f12]">
              <p className="text-sm font-extrabold">
                Menunggu verifikasi admin
              </p>
              <p className="mt-1 text-[13px] leading-5">
                Pengajuan {lastSubmitted.packageMonths} bulan -{" "}
                {lastSubmitted.class.jenis} terkirim. {paymentInstruction};
                masa aktif baru berubah setelah admin mengonfirmasi pembayaran.
              </p>
            </div>
          ) : null}

          {submitError ? (
            <p
              role="alert"
              className="mt-4 rounded-2xl bg-[#fff1f2] px-4 py-3 text-sm font-medium text-[#b52835]"
            >
              {submitError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || classes.length === 0 || !selectedClass}
            className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl bg-[#2046e9] text-base font-bold text-white shadow-[0_12px_26px_rgba(32,70,233,0.28)] transition-transform active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? "Mengirim pengajuan..."
              : paymentMethod === "online"
                ? "Ajukan perpanjangan online"
                : "Ajukan perpanjangan tunai"}
          </button>
          <p className="mt-2 text-center text-[11px] leading-4 text-[#7d88a0]">
            Periode baru memakai bulan kalender dan mulai setelah tanggal akhir
            periode lama (Q2/Q3). Total dihitung otomatis dari tarif kategori.
          </p>
        </form>

        <div className="mt-8 border-t border-[#edf1f8] pt-6">
          <h2 className="text-xl font-extrabold tracking-tight">
            Riwayat pengajuan
          </h2>
          <p className="mt-1 text-sm font-medium text-[#6f7c95]">
            Status pengajuan perpanjangan kamu.
          </p>

          {renewals.length === 0 ? (
            <UserEmptyState
              className="mt-4"
              title="Belum ada pengajuan"
              description="Pengajuan perpanjangan yang kamu kirim akan tampil di sini."
            />
          ) : (
            <div className="mt-4 space-y-3">
              {renewals.map((renewal) => {
                const statusView = approvalStatusView(renewal.status);

                return (
                  <article
                    key={renewal.id}
                    className="rounded-[1.4rem] border border-[#dfe7f5] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold">
                          {renewal.packageMonths} Bulan -{" "}
                          {renewal.class.jenis}
                        </p>
                        <p className="mt-1 text-xs text-[#73809c]">
                          Diajukan {formatDateTimeId(renewal.submittedAt)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-3 py-1 text-xs font-bold",
                          statusToneClass[statusView.tone],
                        )}
                      >
                        {statusView.label}
                      </span>
                    </div>

                    {renewal.status === "PENDING" ? (
                      <p className="mt-2 text-xs leading-5 text-[#6f7c95]">
                        Selesaikan pembayaran. Masa aktif baru berubah setelah
                        admin mengonfirmasi pembayaran.
                      </p>
                    ) : null}
                    {renewal.status === "APPROVED" && renewal.decidedAt ? (
                      <p className="mt-2 text-xs leading-5 text-[#176d3f]">
                        Dikonfirmasi {formatDateTimeId(renewal.decidedAt)}
                        {renewal.admin
                          ? ` oleh ${renewal.admin.name}`
                          : " admin"}
                        .
                      </p>
                    ) : null}
                    {renewal.status === "REJECTED" &&
                    renewal.rejectionReason ? (
                      <p className="mt-2 text-xs leading-5 text-[#b52835]">
                        Alasan: {renewal.rejectionReason}
                      </p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <UserToast message={notice} onClose={() => setNotice(null)} />
    </UserPageShell>
  );
}
