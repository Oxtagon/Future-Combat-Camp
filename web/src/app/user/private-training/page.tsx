"use client";

import { useState } from "react";
import { UserPageShell, UserTopBar, UserToast } from "@/components/fcc/user/user-shell";
import { UserRenewalSkeleton } from "@/components/fcc/user/user-page-skeletons";
import { useUserPageLoading } from "@/hooks/use-user-page-loading";
import { formatDateLongId, parseIsoDate } from "@/lib/date";
import { userMembershipClasses } from "@/lib/data/user";
import { cn } from "@/lib/utils";

const timeOptions = ["10.00–11.00", "16.00–17.00", "18.00–19.00"];

export default function UserPrivateTrainingPage() {
  const [date, setDate] = useState("");
  const [time, setTime] = useState(timeOptions[0]);
  const [classKey, setClassKey] = useState("muay-thai");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const isLoading = useUserPageLoading();

  if (isLoading) {
    return (
      <UserPageShell>
        <UserRenewalSkeleton />
      </UserPageShell>
    );
  }

  const classNameLabel =
    userMembershipClasses.find((option) => option.id === classKey)?.name ??
    classKey;

  function submitRequest() {
    if (!parseIsoDate(date)) {
      setError("Pilih tanggal Private Training dulu.");
      return;
    }
    if (!time) {
      setError("Pilih waktu Private Training dulu.");
      return;
    }

    setError(null);
    setSubmitted(true);
    setNotice(
      "Pengajuan Private Training dikirim. Tunggu persetujuan admin.",
    );
  }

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
        <h2 className="text-xl font-extrabold tracking-tight">
          Detail pengajuan
        </h2>

        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold text-[#33405e]">
              Tanggal
            </span>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="h-12 w-full rounded-2xl border border-[#dfe7f5] bg-white px-4 text-sm text-[#101633] outline-none focus:border-[#2046e9]"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-bold text-[#33405e]">
              Waktu
            </span>
            <select
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="h-12 w-full rounded-2xl border border-[#dfe7f5] bg-white px-4 text-sm text-[#101633] outline-none focus:border-[#2046e9]"
            >
              {timeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="mb-1.5 block text-sm font-bold text-[#33405e]">
              Jenis kelas
            </span>
            <div className="grid grid-cols-2 gap-3">
              {userMembershipClasses.map((option) => {
                const active = classKey === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setClassKey(option.id)}
                    className={cn(
                      "rounded-[1.4rem] border px-3 py-3 text-center text-sm font-bold transition-colors",
                      active
                        ? "border-[#2046e9] bg-[#f1f5ff] text-[#2046e9]"
                        : "border-[#dfe7f5] bg-white text-[#33405e] hover:bg-[#f8faff]",
                    )}
                  >
                    {option.name}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-bold text-[#33405e]">
              Keterangan tambahan
            </span>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              placeholder="Contoh: fokus footwork dan pad work ringan"
              className="w-full rounded-2xl border border-[#dfe7f5] bg-white px-4 py-3 text-sm text-[#101633] outline-none focus:border-[#2046e9]"
            />
          </label>
        </div>

        {error ? (
          <p className="mt-3 rounded-2xl bg-[#fff1f2] px-4 py-3 text-sm font-medium text-[#b52835]">
            {error}
          </p>
        ) : null}

        {submitted ? (
          <div className="mt-4 rounded-[1.4rem] border border-[#efd394] bg-[#fff5dc] p-4 text-[#6b4f12]">
            <p className="text-sm font-extrabold">
              Menunggu persetujuan admin
            </p>
            <p className="mt-1 text-[13px] leading-5">
              {formatDateLongId(date)} · {time} · {classNameLabel}
              {notes.trim() ? ` · ${notes.trim()}` : ""} (data contoh). Biaya
              dan kuota mengikuti kebijakan camp setelah keputusan admin.
            </p>
          </div>
        ) : null}

        <button
          type="button"
          onClick={submitRequest}
          className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl bg-[#2046e9] text-base font-bold text-white shadow-[0_12px_26px_rgba(32,70,233,0.28)] transition-transform active:translate-y-px"
        >
          {submitted ? "Kirim ulang pengajuan" : "Kirim pengajuan"}
        </button>
      </section>

      <UserToast message={notice} onClose={() => setNotice(null)} />
    </UserPageShell>
  );
}
