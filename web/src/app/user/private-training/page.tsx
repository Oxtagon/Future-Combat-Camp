"use client";

import { useEffect, useState, type FormEvent } from "react";
import { UserPageShell, UserTopBar, UserToast } from "@/components/fcc/user/user-shell";
import { UserRenewalSkeleton } from "@/components/fcc/user/user-page-skeletons";
import { PublicDateField, PublicSelect } from "@/components/fcc/user/public-form";
import { UserEmptyState, UserPageError } from "@/components/fcc/user/user-states";
import { apiGet, apiPostJson } from "@/lib/dashboard-client";
import { formatDateId, parseIsoDate } from "@/lib/date";
import {
  apiDateOnly,
  approvalStatusView,
  formatDateTimeId,
  formatPrivateTrainingTime,
  type MemberClassOption,
  type MemberPrivateTraining,
  type MemberPrivateTrainingMutation,
  type MemberProfile,
} from "@/lib/member";
import { cn } from "@/lib/utils";

const timeOptions = [
  { value: "10:00", label: "10.00–11.00" },
  { value: "16:00", label: "16.00–17.00" },
  { value: "18:00", label: "18.00–19.00" },
] as const;

type PrivateTrainingData = {
  profile: MemberProfile;
  classes: MemberClassOption[];
  requests: MemberPrivateTraining[];
};

const statusToneClass = {
  pending: "bg-[#fff5dc] text-[#7a5b00]",
  approved: "bg-[#e9f9ef] text-[#176d3f]",
  rejected: "bg-[#fff1f2] text-[#b52835]",
} as const;

export default function UserPrivateTrainingPage() {
  const [data, setData] = useState<PrivateTrainingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [date, setDate] = useState("");
  const [time, setTime] = useState<string>(timeOptions[0].value);
  const [classId, setClassId] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] =
    useState<MemberPrivateTraining | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiGet<MemberProfile>("/api/member/me"),
      apiGet<MemberClassOption[]>("/api/public/classes"),
      apiGet<MemberPrivateTraining[]>("/api/member/private-trainings"),
    ])
      .then(([profile, classes, requests]) => {
        if (cancelled) return;
        const activeClasses = classes.filter(
          (item) => item.status === "ACTIVE",
        );
        const defaultClass =
          activeClasses.find((item) => item.id === profile.classId)?.id ??
          activeClasses[0]?.id ??
          "";
        setData({ profile, classes: activeClasses, requests });
        setClassId(defaultClass);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat halaman Private Training.",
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

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!parseIsoDate(date)) {
      setFormError("Pilih tanggal Private Training dulu.");
      return;
    }
    if (!time) {
      setFormError("Pilih waktu Private Training dulu.");
      return;
    }
    if (!classId) {
      setFormError("Pilih jenis kelas dulu.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const result = await apiPostJson<MemberPrivateTrainingMutation>(
        "/api/member/private-trainings",
        {
          date,
          time,
          classId,
          notes: notes.trim(),
        },
      );
      setData((current) =>
        current
          ? {
              ...current,
              requests: [
                result.privateTraining,
                ...current.requests.filter(
                  (item) => item.id !== result.privateTraining.id,
                ),
              ],
            }
          : current,
      );
      setLastSubmitted(result.privateTraining);
      setNotice(
        result.idempotent
          ? "Pengajuan yang sama masih menunggu persetujuan admin."
          : "Pengajuan Private Training dikirim. Tunggu persetujuan admin.",
      );
    } catch (submitFailure) {
      setFormError(
        submitFailure instanceof Error
          ? submitFailure.message
          : "Gagal mengirim pengajuan Private Training.",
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

  if (error || !data) {
    return (
      <UserPageShell>
        <UserPageError
          message={error ?? "Gagal memuat halaman Private Training."}
          onRetry={retryLoad}
        />
      </UserPageShell>
    );
  }

  const { classes, requests } = data;

  return (
    <UserPageShell>
      <UserTopBar title="Private Training" />

      <section className="px-4 pb-9 pt-1">
        <div className="rounded-[2rem] border border-white/20 bg-white/10 p-5 text-white shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/65">
            Latihan personal
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight">
            Ajukan sesi Private Training
          </h2>
          <p className="mt-2 text-sm font-medium text-white/80">
            Pilih tanggal, waktu, dan jenis kelas. Admin akan menyetujui atau
            menolak dengan alasan.
          </p>
        </div>
      </section>

      <section className="relative z-10 flex-1 rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6 text-[#101633]">
        <form onSubmit={(event) => void submitRequest(event)} noValidate>
          <h2 className="text-xl font-extrabold tracking-tight">
            Detail pengajuan
          </h2>

          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="private-training-date"
                className="mb-1.5 block text-sm font-bold text-[#33405e]"
              >
                Tanggal
              </label>
              <PublicDateField
                id="private-training-date"
                value={date}
                onChange={setDate}
                description="Geser roda untuk memilih tanggal"
              />
            </div>

            <div>
              <label
                htmlFor="private-training-time"
                className="mb-1.5 block text-sm font-bold text-[#33405e]"
              >
                Waktu
              </label>
              <PublicSelect
                id="private-training-time"
                name="time"
                defaultValue={time}
                onChange={setTime}
              >
                {timeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </PublicSelect>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-bold text-[#33405e]">
                Jenis kelas
              </span>
              {classes.length === 0 ? (
                <UserEmptyState
                  title="Belum ada kelas aktif"
                  description="Hubungi admin untuk informasi kelas yang tersedia."
                />
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {classes.map((option) => {
                    const active = classId === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setClassId(option.id)}
                        className={cn(
                          "rounded-[1.4rem] border px-3 py-3 text-center text-sm font-bold transition-colors",
                          active
                            ? "border-[#2046e9] bg-[#f1f5ff] text-[#2046e9]"
                            : "border-[#dfe7f5] bg-white text-[#33405e] hover:bg-[#f8faff]",
                        )}
                      >
                        {option.jenis}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-[#33405e]">
                Keterangan tambahan
              </span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Contoh: fokus footwork dan pad work ringan"
                className="w-full rounded-2xl border border-[#dfe7f5] bg-white px-4 py-3 text-sm text-[#101633] outline-none focus:border-[#2046e9]"
              />
            </label>
          </div>

          {formError ? (
            <p
              role="alert"
              className="mt-3 rounded-2xl bg-[#fff1f2] px-4 py-3 text-sm font-medium text-[#b52835]"
            >
              {formError}
            </p>
          ) : null}

          {lastSubmitted ? (
            <div className="mt-4 rounded-[1.4rem] border border-[#efd394] bg-[#fff5dc] p-4 text-[#6b4f12]">
              <p className="text-sm font-extrabold">
                Menunggu persetujuan admin
              </p>
              <p className="mt-1 text-[13px] leading-5">
                {formatDateId(apiDateOnly(lastSubmitted.date))} -{" "}
                {formatPrivateTrainingTime(lastSubmitted.time)} -{" "}
                {lastSubmitted.class.jenis}
                {lastSubmitted.notes ? ` - ${lastSubmitted.notes}` : ""}. Biaya
                dan kuota mengikuti kebijakan camp setelah keputusan admin.
              </p>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting || classes.length === 0 || !classId}
            className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl bg-[#2046e9] text-base font-bold text-white shadow-[0_12px_26px_rgba(32,70,233,0.28)] transition-transform active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Mengirim pengajuan..." : "Kirim pengajuan"}
          </button>
          <p className="mt-2 text-center text-[11px] leading-4 text-[#7d88a0]">
            Pengajuan akan tersimpan dengan status menunggu sampai admin
            memutuskan.
          </p>
        </form>

        <div className="mt-8 border-t border-[#edf1f8] pt-6">
          <h2 className="text-xl font-extrabold tracking-tight">
            Riwayat pengajuan
          </h2>
          <p className="mt-1 text-sm font-medium text-[#6f7c95]">
            Status pengajuan Private Training kamu.
          </p>

          {requests.length === 0 ? (
            <UserEmptyState
              className="mt-4"
              title="Belum ada pengajuan"
              description="Pengajuan Private Training yang kamu kirim akan tampil di sini."
            />
          ) : (
            <div className="mt-4 space-y-3">
              {requests.map((request) => {
                const statusView = approvalStatusView(request.status);

                return (
                  <article
                    key={request.id}
                    className="rounded-[1.4rem] border border-[#dfe7f5] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold">
                          {formatDateId(apiDateOnly(request.date))} -{" "}
                          {formatPrivateTrainingTime(request.time)}
                        </p>
                        <p className="mt-1 text-xs text-[#73809c]">
                          {request.class.jenis} - Diajukan{" "}
                          {formatDateTimeId(request.submittedAt)}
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

                    {request.notes ? (
                      <p className="mt-2 text-xs leading-5 text-[#33405e]">
                        Keterangan: {request.notes}
                      </p>
                    ) : null}
                    {request.status === "PENDING" ? (
                      <p className="mt-2 text-xs leading-5 text-[#6f7c95]">
                        Menunggu persetujuan admin. Biaya dan kuota mengikuti
                        kebijakan camp setelah keputusan admin.
                      </p>
                    ) : null}
                    {request.status === "APPROVED" && request.decidedAt ? (
                      <p className="mt-2 text-xs leading-5 text-[#176d3f]">
                        Disetujui {formatDateTimeId(request.decidedAt)}
                        {request.admin
                          ? ` oleh ${request.admin.name}`
                          : " admin"}
                        .
                      </p>
                    ) : null}
                    {request.status === "REJECTED" &&
                    request.rejectionReason ? (
                      <p className="mt-2 text-xs leading-5 text-[#b52835]">
                        Alasan: {request.rejectionReason}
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
