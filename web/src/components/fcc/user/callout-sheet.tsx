"use client";

import { useState, type FormEvent } from "react";
import { Check, Swords, X } from "lucide-react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { apiPatchJson, apiPostJson } from "@/lib/dashboard-client";
import {
  calloutKindLabel,
  calloutStatusView,
  formatDateTimeId,
  type CalloutKind,
  type CalloutTargetKind,
  type MemberCallout,
  type MemberCalloutMutation,
  type MemberCalloutsResponse,
} from "@/lib/member";
import { cn } from "@/lib/utils";

const statusToneClass = {
  pending: "bg-[#fff5dc] text-[#7a5b00]",
  approved: "bg-[#e9f9ef] text-[#176d3f]",
  rejected: "bg-[#fff1f2] text-[#b52835]",
} as const;

export function CalloutSheet({
  open,
  onOpenChange,
  currentMemberId,
  callouts,
  opponents,
  coaches,
  onCalloutsChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentMemberId: string;
  callouts: MemberCallout[];
  opponents: MemberCalloutsResponse["opponents"];
  coaches: MemberCalloutsResponse["coaches"];
  onCalloutsChange: (callouts: MemberCallout[]) => void;
}) {
  const [kind, setKind] = useState<CalloutKind>("TANTANGAN");
  const [targetType, setTargetType] = useState<CalloutTargetKind>("MEMBER");
  const [targetId, setTargetId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const candidateOptions =
    targetType === "COACH"
      ? coaches.map((coach) => ({ id: coach.id, label: coach.name }))
      : opponents.map((member) => ({
          id: member.id,
          label: `${member.name} · ${member.class.jenis}`,
        }));
  const incoming = callouts.filter(
    (callout) =>
      callout.opponent?.id === currentMemberId &&
      callout.status === "PENDING_CONFIRMATION",
  );

  function replaceCallout(next: MemberCallout) {
    onCalloutsChange([next, ...callouts.filter((item) => item.id !== next.id)]);
  }

  async function submitCallout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!targetId) {
      setError("Pilih lawan terlebih dahulu.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const result = await apiPostJson<MemberCalloutMutation>(
        "/api/member/callouts",
        { type: kind, targetType, targetId },
      );
      replaceCallout(result.callout);
      setTargetId("");
      setNotice(
        result.idempotent
          ? "Callout yang sama masih berjalan."
          : targetType === "COACH"
            ? "Callout ke coach dikirim. Menunggu verifikasi admin."
            : "Callout dikirim. Menunggu konfirmasi lawan.",
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal mengirim callout.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmCallout(callout: MemberCallout) {
    if (busyId) return;
    setBusyId(callout.id);
    setError(null);
    setNotice(null);
    try {
      const result = await apiPatchJson<MemberCalloutMutation>(
        `/api/member/callouts/${encodeURIComponent(callout.id)}`,
        { action: "CONFIRM" },
      );
      replaceCallout(result.callout);
      setNotice("Callout dikonfirmasi. Menunggu verifikasi admin.");
    } catch (confirmError) {
      setError(
        confirmError instanceof Error
          ? confirmError.message
          : "Gagal mengonfirmasi callout.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function rejectCallout(callout: MemberCallout) {
    if (busyId) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setError("Isi alasan penolakan minimal 3 karakter.");
      return;
    }
    setBusyId(callout.id);
    setError(null);
    setNotice(null);
    try {
      const result = await apiPatchJson<MemberCalloutMutation>(
        `/api/member/callouts/${encodeURIComponent(callout.id)}`,
        { action: "REJECT", reason },
      );
      replaceCallout(result.callout);
      setRejectingId(null);
      setRejectReason("");
      setNotice("Respons dikirim. Menunggu verifikasi admin.");
    } catch (rejectError) {
      setError(
        rejectError instanceof Error
          ? rejectError.message
          : "Gagal menolak callout.",
      );
    } finally {
      setBusyId(null);
    }
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      setError(null);
      setNotice(null);
      setRejectingId(null);
      setRejectReason("");
    }
    onOpenChange(next);
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="center"
        showCloseButton={false}
        className="max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto overscroll-contain rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-[#101633] shadow-[0_24px_70px_rgba(8,18,74,0.35)]"
      >
        <SheetHeader className="gap-0 p-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="text-xl font-extrabold tracking-tight">
                Callout &amp; Sparing
              </SheetTitle>
              <SheetDescription className="mt-1 text-sm text-[#6d7994]">
                Tantang atau ajak sparing member lain maupun coach. Setuju
                atau tidak, admin yang memverifikasi.
              </SheetDescription>
            </div>
            <SheetClose
              render={
                <button
                  type="button"
                  aria-label="Tutup callout"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9]"
                />
              }
            >
              <X className="size-5" />
            </SheetClose>
          </div>
        </SheetHeader>

        {notice ? (
          <p className="mt-4 rounded-2xl bg-[#e9f9ef] px-4 py-3 text-sm font-medium text-[#176d3f]">
            {notice}
          </p>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-2xl bg-[#fff1f2] px-4 py-3 text-sm font-medium text-[#b52835]"
          >
            {error}
          </p>
        ) : null}

        {incoming.length > 0 ? (
          <section className="mt-5">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#2046e9]">
              Menunggu konfirmasi kamu
            </h3>
            <div className="mt-2 space-y-2">
              {incoming.map((callout) => (
                <article
                  key={callout.id}
                  className="rounded-2xl border border-[#c9d7fb] bg-[#eef3ff] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold">
                        {callout.challenger.name} · {callout.challenger.class.jenis}
                      </p>
                      <p className="mt-0.5 text-xs text-[#687591]">
                        {calloutKindLabel(callout.type)} ·{" "}
                        {formatDateTimeId(callout.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#fff5dc] px-2.5 py-1 text-[10px] font-bold text-[#7a5b00]">
                      Menunggu konfirmasi
                    </span>
                  </div>

                  {rejectingId === callout.id ? (
                    <div className="mt-3 space-y-2">
                      <textarea
                        value={rejectReason}
                        onChange={(event) => setRejectReason(event.target.value)}
                        rows={2}
                        maxLength={500}
                        placeholder="Alasan menolak (minimal 3 karakter)"
                        className="w-full rounded-2xl border border-[#dce4f5] bg-white px-3 py-2 text-sm outline-none focus:border-[#2046e9]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === callout.id}
                          onClick={() => void rejectCallout(callout)}
                          className="h-10 flex-1 rounded-full bg-[#b52835] text-xs font-bold text-white disabled:opacity-60"
                        >
                          {busyId === callout.id ? "Mengirim..." : "Kirim jawaban"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === callout.id}
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason("");
                            setError(null);
                          }}
                          className="h-10 flex-1 rounded-full border border-[#dce4f5] bg-white text-xs font-bold text-[#33405e]"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === callout.id}
                        onClick={() => void confirmCallout(callout)}
                        className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2046e9] text-xs font-bold text-white shadow-[0_8px_18px_rgba(32,70,233,0.22)] disabled:opacity-60"
                      >
                        <Check className="size-3.5" />
                        {busyId === callout.id ? "Memproses..." : "Setuju"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === callout.id}
                        onClick={() => {
                          setRejectingId(callout.id);
                          setRejectReason("");
                          setError(null);
                        }}
                        className="h-10 flex-1 rounded-full border border-[#dce4f5] bg-white text-xs font-bold text-[#33405e]"
                      >
                        Tidak setuju
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <form onSubmit={(event) => void submitCallout(event)} className="mt-5">
          <div className="rounded-2xl border border-[#dfe7f5] bg-[#f8faff] p-4">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-[#2046e9] text-white">
                <Swords className="size-4" />
              </span>
              <p className="text-sm font-extrabold">Buat callout</p>
            </div>

            <div className="mt-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#687591]">
                Jenis
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-full border border-[#dce4f5] bg-white p-1">
                {(["TANTANGAN", "SPARING"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={kind === option}
                    onClick={() => setKind(option)}
                    className={cn(
                      "rounded-full px-3 py-2 text-xs font-bold transition-colors",
                      kind === option
                        ? "bg-[#2046e9] text-white"
                        : "text-[#33405e] hover:bg-[#f0f3ff]",
                    )}
                  >
                    {calloutKindLabel(option)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#687591]">
                Lawan
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-full border border-[#dce4f5] bg-white p-1">
                {(["MEMBER", "COACH"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={targetType === option}
                    onClick={() => {
                      setTargetType(option);
                      setTargetId("");
                      setError(null);
                    }}
                    className={cn(
                      "rounded-full px-3 py-2 text-xs font-bold transition-colors",
                      targetType === option
                        ? "bg-[#101633] text-white"
                        : "text-[#33405e] hover:bg-[#f0f3ff]",
                    )}
                  >
                    {option === "COACH" ? "Coach" : "Member"}
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-3 block">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#687591]">
                Pilih {targetType === "COACH" ? "coach" : "member"}
              </span>
              <select
                value={targetId}
                onChange={(event) => setTargetId(event.target.value)}
                disabled={candidateOptions.length === 0}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#dce4f5] bg-white px-3 text-sm outline-none focus:border-[#2046e9] disabled:opacity-60"
              >
                <option value="">
                  {candidateOptions.length === 0
                    ? `Belum ada ${targetType === "COACH" ? "coach" : "member lain"}`
                    : `Pilih ${targetType === "COACH" ? "coach" : "member"}`}
                </option>
                {candidateOptions.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.label}
                  </option>
                ))}
              </select>
            </label>

            <p className="mt-2 text-[11px] leading-4 text-[#687591]">
              {targetType === "COACH"
                ? "Callout ke coach langsung diverifikasi admin."
                : "Lawan merespons setuju atau tidak, lalu admin memverifikasi."}
            </p>

            <button
              type="submit"
              disabled={submitting || candidateOptions.length === 0 || !targetId}
              className="mt-3 h-11 w-full rounded-full bg-[#2046e9] text-sm font-bold text-white shadow-[0_12px_26px_rgba(32,70,233,0.28)] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting ? "Mengirim..." : "Kirim callout"}
            </button>
          </div>
        </form>

        <section className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#687591]">
            Riwayat callout
          </h3>
          {callouts.length === 0 ? (
            <p className="mt-2 rounded-2xl bg-[#f5f7ff] px-4 py-5 text-center text-sm text-[#6d7994]">
              Belum ada callout.
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {callouts.map((callout) => {
                const outgoing = callout.challenger.id === currentMemberId;
                const targetName =
                  callout.coach?.name ?? callout.opponent?.name ?? "Lawan";
                const statusView =
                  callout.status === "PENDING_CONFIRMATION" && !outgoing
                    ? { label: "Menunggu konfirmasi kamu", tone: "pending" as const }
                    : calloutStatusView(callout.status);
                return (
                  <article
                    key={callout.id}
                    className="rounded-2xl border border-[#dfe7f5] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold">
                          {outgoing
                            ? `Kamu → ${targetName}`
                            : `${callout.challenger.name} → Kamu`}
                        </p>
                        <p className="mt-0.5 text-xs text-[#687591]">
                          {calloutKindLabel(callout.type)} ·{" "}
                          {callout.coach ? "Coach" : "Member"} ·{" "}
                          {formatDateTimeId(callout.createdAt)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold",
                          statusToneClass[statusView.tone],
                        )}
                      >
                        {statusView.label}
                      </span>
                    </div>
                    {callout.opponentResponse === "DECLINED" &&
                    callout.opponentReason ? (
                      <p className="mt-2 text-xs leading-5 text-[#b52835]">
                        Lawan tidak setuju: {callout.opponentReason}
                      </p>
                    ) : null}
                    {callout.rejectionReason ? (
                      <p className="mt-2 text-xs leading-5 text-[#b52835]">
                        Alasan: {callout.rejectionReason}
                      </p>
                    ) : null}
                    {callout.admin ? (
                      <p className="mt-1 text-xs text-[#687591]">
                        Diverifikasi {callout.admin.name}.
                      </p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}
