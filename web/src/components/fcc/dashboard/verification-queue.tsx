"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDateId } from "@/lib/date";
import { renewalAmount } from "@/lib/member";
import { apiGet, apiPatchJson } from "@/lib/dashboard-client";
import { AvatarInitials, Badge, DashboardCard, EmptyState, ErrorState } from "./ui";
import { Field, Notice, fieldClassName } from "./page-ui";
import { cn } from "@/lib/utils";

type PendingRegistration = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  birthDate: string;
  gender: string;
  category: "UMUM" | "PELAJAR";
  registeredAt: string;
  class: { id: string; jenis: string } | null;
};

type PendingRenewal = {
  id: string;
  packageMonths: number;
  status: string;
  submittedAt: string;
  member: { id: string; name: string; email: string | null; category: "UMUM" | "PELAJAR" };
  class: { id: string; jenis: string };
};

type PendingPrivateTraining = {
  id: string;
  date: string;
  time: string;
  notes: string | null;
  status: string;
  submittedAt: string;
  member: { id: string; name: string; email: string | null };
  class: { id: string; jenis: string };
};

type PendingLeaveRequest = {
  id: string;
  reason: string;
  status: string;
  submittedAt: string;
  member: { id: string; name: string; email: string | null };
  session: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    class: { id: string; jenis: string };
  };
};

type PendingCallout = {
  id: string;
  type: "TANTANGAN" | "SPARING";
  targetType: "MEMBER" | "COACH";
  status: string;
  opponentResponse: "ACCEPTED" | "DECLINED" | null;
  opponentRespondedAt: string | null;
  opponentReason: string | null;
  createdAt: string;
  challenger: { id: string; name: string; class: { jenis: string } };
  opponent: { id: string; name: string; class: { jenis: string } } | null;
  coach: { id: string; name: string } | null;
};

type Selected =
  | { kind: "registration"; item: PendingRegistration }
  | { kind: "renewal"; item: PendingRenewal }
  | { kind: "private-training"; item: PendingPrivateTraining }
  | { kind: "leave-request"; item: PendingLeaveRequest }
  | { kind: "callout"; item: PendingCallout };

type NoticeState = { tone: "success" | "error"; text: string } | null;

const KIND_TITLE: Record<Selected["kind"], string> = {
  registration: "Pendaftaran member",
  renewal: "Perpanjangan membership",
  "private-training": "Private Training",
  "leave-request": "Izin latihan",
  callout: "Callout",
};

const CALLOUT_TYPE_LABEL: Record<PendingCallout["type"], string> = {
  TANTANGAN: "Tantangan",
  SPARING: "Sparing",
};

const CATEGORY_LABEL: Record<PendingRegistration["category"], string> = {
  UMUM: "Umum",
  PELAJAR: "Pelajar",
};

const GENDER_LABEL: Record<string, string> = {
  "laki-laki": "Laki-laki",
  perempuan: "Perempuan",
};

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "M"
  );
}

function dateLabel(value: string) {
  return formatDateId(new Date(value));
}

function nameOf(selected: Selected) {
  if (selected.kind === "registration") return selected.item.name;
  if (selected.kind === "callout") return selected.item.challenger.name;
  return selected.item.member.name;
}

export function VerificationQueueSection() {
  const [registrations, setRegistrations] = useState<PendingRegistration[]>([]);
  const [renewals, setRenewals] = useState<PendingRenewal[]>([]);
  const [trainings, setTrainings] = useState<PendingPrivateTraining[]>([]);
  const [leaves, setLeaves] = useState<PendingLeaveRequest[]>([]);
  const [callouts, setCallouts] = useState<PendingCallout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [nominal, setNominal] = useState("");
  const [reason, setReason] = useState("");
  const [formNotice, setFormNotice] = useState<NoticeState>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<PendingRegistration[]>(`/api/admin/members?status=PENDING`),
      apiGet<PendingRenewal[]>(`/api/admin/renewals`),
      apiGet<PendingPrivateTraining[]>(`/api/admin/private-trainings`),
      apiGet<PendingLeaveRequest[]>(`/api/admin/leave-requests`),
      apiGet<PendingCallout[]>(`/api/admin/callouts`),
    ])
      .then(([members, renewalRows, trainingRows, leaveRows, calloutRows]) => {
        if (!active) return;
        setRegistrations(members);
        setRenewals(renewalRows.filter((row) => row.status === "PENDING"));
        setTrainings(trainingRows.filter((row) => row.status === "PENDING"));
        setLeaves(leaveRows.filter((row) => row.status === "PENDING"));
        setCallouts(calloutRows.filter((row) => row.status === "PENDING_ADMIN"));
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat antrean verifikasi.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function reload() {
    setLoading(true);
    setError(null);
    setNotice(null);
    setReloadKey((key) => key + 1);
  }

  function openItem(next: Selected) {
    setSelected(next);
    setNominal("");
    setReason("");
    setFormNotice(null);
  }

  async function decide(decision: "APPROVED" | "REJECTED") {
    if (!selected || busy) return;
    const needsPayment = selected.kind === "registration";
    const value = Number(nominal);

    if (decision === "APPROVED" && needsPayment && (!Number.isFinite(value) || value <= 0)) {
      setFormNotice({ tone: "error", text: "Nominal harus lebih dari nol." });
      return;
    }
    if (decision === "REJECTED" && reason.trim().length < 3) {
      setFormNotice({ tone: "error", text: "Isi alasan penolakan minimal 3 karakter." });
      return;
    }

    const body: Record<string, unknown> = { decision };
    if (decision === "REJECTED") body.reason = reason.trim();
    if (decision === "APPROVED" && needsPayment) {
      body.amount = value;
      body.paymentMethod = "Tunai di camp";
    }

    const endpoint =
      selected.kind === "registration"
        ? `/api/admin/members/${selected.item.id}`
        : selected.kind === "renewal"
          ? `/api/admin/renewals/${selected.item.id}`
          : selected.kind === "private-training"
            ? `/api/admin/private-trainings/${selected.item.id}`
            : selected.kind === "leave-request"
              ? `/api/admin/leave-requests/${selected.item.id}`
              : `/api/admin/callouts/${selected.item.id}`;

    setBusy(true);
    setFormNotice(null);
    try {
      await apiPatchJson(endpoint, body);
      const kind = KIND_TITLE[selected.kind];
      const who = nameOf(selected);
      setSelected(null);
      setNotice({
        tone: "success",
        text: `${kind} ${who} ${decision === "APPROVED" ? "disetujui" : "ditolak"}.`,
      });
      setReloadKey((key) => key + 1);
    } catch (err) {
      setFormNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan keputusan.",
      });
    } finally {
      setBusy(false);
    }
  }

  const total =
    registrations.length +
    renewals.length +
    trainings.length +
    leaves.length +
    callouts.length;
  const needsPayment = selected?.kind === "registration";
  const renewalTotal =
    selected?.kind === "renewal"
      ? renewalAmount(selected.item.member.category, selected.item.packageMonths)
      : 0;

  return (
    <>
      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-medium">Antrean verifikasi</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Pendaftaran, perpanjangan, Private Training, izin latihan, dan
              callout yang menunggu keputusan Admin.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={reload}
            disabled={loading}
            className="h-10 rounded-full border-border bg-card px-4 text-xs font-medium"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            Muat ulang
          </Button>
        </div>

        {notice ? (
          <div className="mt-3">
            <Notice tone={notice.tone}>{notice.text}</Notice>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-5 space-y-2">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-16 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : error ? (
          <div className="mt-5">
            <ErrorState title={error} description="Tekan Muat ulang untuk mencoba lagi." />
          </div>
        ) : total === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="Tidak ada antrean"
              description="Semua pendaftaran, perpanjangan, Private Training, izin latihan, dan callout sudah diputuskan."
            />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <QueueGroup title="Pendaftaran member" count={registrations.length}>
              {registrations.map((item) => (
                <QueueRow
                  key={item.id}
                  initials={initials(item.name)}
                  name={item.name}
                  meta={`${item.class?.jenis ?? "—"} · ${CATEGORY_LABEL[item.category]}`}
                  date={dateLabel(item.registeredAt)}
                  onOpen={() => openItem({ kind: "registration", item })}
                />
              ))}
            </QueueGroup>

            <QueueGroup title="Perpanjangan membership" count={renewals.length}>
              {renewals.map((item) => (
                <QueueRow
                  key={item.id}
                  initials={initials(item.member.name)}
                  name={item.member.name}
                  meta={`${item.class.jenis} · ${item.packageMonths} bulan`}
                  date={dateLabel(item.submittedAt)}
                  onOpen={() => openItem({ kind: "renewal", item })}
                />
              ))}
            </QueueGroup>

            <QueueGroup title="Private Training" count={trainings.length}>
              {trainings.map((item) => (
                <QueueRow
                  key={item.id}
                  initials={initials(item.member.name)}
                  name={item.member.name}
                  meta={`${item.class.jenis} · ${dateLabel(item.date)} ${item.time}`}
                  date={dateLabel(item.submittedAt)}
                  onOpen={() => openItem({ kind: "private-training", item })}
                />
              ))}
            </QueueGroup>

            <QueueGroup title="Izin latihan" count={leaves.length}>
              {leaves.map((item) => (
                <QueueRow
                  key={item.id}
                  initials={initials(item.member.name)}
                  name={item.member.name}
                  meta={`${item.session.class.jenis} · ${dateLabel(item.session.date)} ${item.session.startTime}–${item.session.endTime}`}
                  date={dateLabel(item.submittedAt)}
                  onOpen={() => openItem({ kind: "leave-request", item })}
                />
              ))}
            </QueueGroup>

            <QueueGroup title="Callout & sparing" count={callouts.length}>
              {callouts.map((item) => {
                const targetName = item.coach?.name ?? item.opponent?.name ?? "—";
                return (
                  <QueueRow
                    key={item.id}
                    initials={initials(item.challenger.name)}
                    name={`${item.challenger.name} → ${targetName}`}
                    meta={`${CALLOUT_TYPE_LABEL[item.type]} · ${item.targetType === "COACH" ? "Coach" : "Member"}`}
                    date={dateLabel(item.createdAt)}
                    onOpen={() => openItem({ kind: "callout", item })}
                  />
                );
              })}
            </QueueGroup>
          </div>
        )}
      </DashboardCard>

      <Sheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setSelected(null);
        }}
      >
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[calc(100svh-2rem)] w-full max-w-[480px] overflow-y-auto overscroll-contain rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5"
        >
          {selected ? (
            <>
              <SheetHeader className="gap-0 p-0">
                <SheetTitle className="text-xl font-medium">
                  {KIND_TITLE[selected.kind]}
                </SheetTitle>
                <SheetDescription className="mt-1 text-sm text-muted-foreground">
                  Tinjau data lalu setujui atau tolak pengajuan.
                </SheetDescription>
              </SheetHeader>

              <dl className="mt-4 space-y-2 text-sm">
                {selected.kind === "registration" ? (
                  <>
                    <DetailRow label="Nama" value={selected.item.name} />
                    <DetailRow label="Email" value={selected.item.email ?? "—"} />
                    <DetailRow label="Telepon" value={selected.item.phone ?? "—"} />
                    <DetailRow label="Kelas" value={selected.item.class?.jenis ?? "—"} />
                    <DetailRow label="Kategori" value={CATEGORY_LABEL[selected.item.category]} />
                    <DetailRow
                      label="Tanggal lahir"
                      value={dateLabel(selected.item.birthDate)}
                    />
                    <DetailRow
                      label="Jenis kelamin"
                      value={GENDER_LABEL[selected.item.gender] ?? selected.item.gender}
                    />
                    <DetailRow label="Terdaftar" value={dateLabel(selected.item.registeredAt)} />
                  </>
                ) : selected.kind === "renewal" ? (
                  <>
                    <DetailRow label="Member" value={selected.item.member.name} />
                    <DetailRow label="Email" value={selected.item.member.email ?? "—"} />
                    <DetailRow label="Kelas" value={selected.item.class.jenis} />
                    <DetailRow label="Paket" value={`${selected.item.packageMonths} bulan`} />
                    <DetailRow label="Diajukan" value={dateLabel(selected.item.submittedAt)} />
                  </>
                ) : selected.kind === "leave-request" ? (
                  <>
                    <DetailRow label="Member" value={selected.item.member.name} />
                    <DetailRow label="Email" value={selected.item.member.email ?? "—"} />
                    <DetailRow label="Kelas" value={selected.item.session.class.jenis} />
                    <DetailRow
                      label="Sesi"
                      value={`${dateLabel(selected.item.session.date)} · ${selected.item.session.startTime}–${selected.item.session.endTime}`}
                    />
                    <DetailRow label="Alasan izin" value={selected.item.reason} />
                    <DetailRow label="Diajukan" value={dateLabel(selected.item.submittedAt)} />
                  </>
                ) : selected.kind === "callout" ? (
                  <>
                    <DetailRow
                      label="Penantang"
                      value={`${selected.item.challenger.name} · ${selected.item.challenger.class.jenis}`}
                    />
                    <DetailRow
                      label="Lawan"
                      value={
                        selected.item.coach
                          ? `${selected.item.coach.name} · Coach`
                          : selected.item.opponent
                            ? `${selected.item.opponent.name} · ${selected.item.opponent.class.jenis}`
                            : "—"
                      }
                    />
                    <DetailRow
                      label="Jenis"
                      value={`${CALLOUT_TYPE_LABEL[selected.item.type]} · ${selected.item.targetType === "COACH" ? "Coach" : "Member"}`}
                    />
                    <DetailRow
                      label="Respons lawan"
                      value={
                        selected.item.targetType === "COACH"
                          ? "Langsung ke admin"
                          : selected.item.opponentResponse === "ACCEPTED"
                            ? `Setuju · ${selected.item.opponentRespondedAt ? dateLabel(selected.item.opponentRespondedAt) : "—"}`
                            : selected.item.opponentResponse === "DECLINED"
                              ? `Tidak setuju · ${selected.item.opponentRespondedAt ? dateLabel(selected.item.opponentRespondedAt) : "—"}`
                              : "Belum direspons"
                      }
                    />
                    {selected.item.opponentReason ? (
                      <DetailRow
                        label="Alasan lawan"
                        value={selected.item.opponentReason}
                      />
                    ) : null}
                    <DetailRow label="Diajukan" value={dateLabel(selected.item.createdAt)} />
                  </>
                ) : (
                  <>
                    <DetailRow label="Member" value={selected.item.member.name} />
                    <DetailRow label="Email" value={selected.item.member.email ?? "—"} />
                    <DetailRow label="Kelas" value={selected.item.class.jenis} />
                    <DetailRow
                      label="Tanggal"
                      value={`${dateLabel(selected.item.date)} · ${selected.item.time}`}
                    />
                    <DetailRow label="Catatan" value={selected.item.notes ?? "—"} />
                    <DetailRow label="Diajukan" value={dateLabel(selected.item.submittedAt)} />
                  </>
                )}
              </dl>

              <div className="mt-4 space-y-3">
                {selected.kind === "renewal" ? (
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                    Nominal otomatis:{" "}
                    <span className="font-medium text-foreground">
                      Rp {renewalTotal.toLocaleString("id-ID")}
                    </span>{" "}
                    · Tunai di camp. Keuangan dan masa aktif member diperbarui saat disetujui.
                  </p>
                ) : null}
                {selected.kind === "leave-request" ? (
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                    Izin disetujui hanya menandai sesi di kalender member. Tidak
                    mengubah absensi, kuota, atau membership.
                  </p>
                ) : null}
                {selected.kind === "callout" ? (
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                    Callout member masuk antrean admin setelah lawan menjawab
                    setuju atau tidak; callout ke coach langsung masuk antrean.
                    Keputusan dikirim sebagai notifikasi ke member terkait.
                  </p>
                ) : null}
                {needsPayment ? (
                  <>
                    <Field label="Nominal diterima (Rp)">
                      <input
                        type="number"
                        min={0}
                        value={nominal}
                        onChange={(event) => setNominal(event.target.value)}
                        placeholder="Diisi admin setelah pembayaran tunai diterima"
                        className={fieldClassName}
                      />
                    </Field>
                    <p className="text-xs text-muted-foreground">
                      Metode pembayaran: Tunai di camp.
                    </p>
                  </>
                ) : null}

                <Field label="Alasan (wajib jika menolak)">
                  <textarea
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    rows={2}
                    placeholder="Contoh: data tidak lengkap"
                    className={cn(fieldClassName, "h-auto py-3")}
                  />
                </Field>

                {formNotice ? <Notice tone={formNotice.tone}>{formNotice.text}</Notice> : null}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    disabled={busy || (needsPayment && Number(nominal) <= 0)}
                    onClick={() => void decide("APPROVED")}
                    className="h-12 flex-1 rounded-full text-sm font-medium"
                  >
                    {busy ? "Memproses..." : "Setujui"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || reason.trim().length < 3}
                    onClick={() => void decide("REJECTED")}
                    className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium"
                  >
                    Tolak
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Admin, waktu, dan alasan tercatat di audit log.
                </p>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function QueueGroup({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <h4 className="text-sm font-medium">{title}</h4>
        <Badge tone="ending">{count}</Badge>
      </div>
      {count === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">Tidak ada pengajuan menunggu.</p>
      ) : (
        <ul className="mt-2 space-y-2">{children}</ul>
      )}
    </div>
  );
}

function QueueRow({
  initials: initialsValue,
  name,
  meta,
  date,
  onOpen,
}: {
  initials: string;
  name: string;
  meta: string;
  date: string;
  onOpen: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-white p-3 text-left transition-colors hover:bg-foreground/[0.03]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <AvatarInitials initials={initialsValue} className="size-9" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{name}</span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
              {meta} · {date}
            </span>
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </button>
    </li>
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
