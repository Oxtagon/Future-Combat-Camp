"use client";

import { useMemo, useState } from "react";
import { ScanLine, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CameraQrScanner } from "./camera-scanner";
import { MockQr } from "@/components/fcc/user/mock-qr";
import {
  normalizeQrCode,
  useRotatingCode,
} from "@/hooks/use-rotating-code";
import {
  verificationItems,
  verificationTabs,
  type VerificationItem,
  type VerificationKind,
} from "@/lib/data/verification";
import {
  calculateRenewalPeriod,
  formatDateLongId,
} from "@/lib/date";
import { cn } from "@/lib/utils";
import {
  AvatarInitials,
  Badge,
  DashboardCard,
  EmptyState,
} from "./ui";
import {
  Field,
  Notice,
  PageBottomSpace,
  PageHeader,
  fieldClassName,
} from "./page-ui";

const kindLabel: Record<VerificationKind, string> = {
  registration: "Pendaftaran member",
  attendance: "Absensi",
  visit: "Visit",
  renewal: "Perpanjangan membership",
  "private-training": "Private Training",
};

const kindInfo: Record<VerificationKind, string> = {
  registration:
    "Data lengkap. Keanggotaan aktif setelah disetujui dan pembayaran dikonfirmasi.",
  attendance: "Membership aktif. Absensi dicatat setelah disetujui.",
  visit: "Data lengkap. Visit selesai setelah pembayaran dikonfirmasi.",
  renewal:
    "Pengajuan perpanjangan. Masa aktif dan cashflow baru berubah setelah pembayaran tunai dikonfirmasi Admin.",
  "private-training":
    "Pengajuan Private Training. Setujui atau tolak dengan alasan; belum ada perhitungan biaya otomatis.",
};

type NoticeState = { tone: "success" | "info" | "error"; text: string } | null;

const emptyCounts: Record<VerificationKind, number> = {
  registration: 0,
  attendance: 0,
  visit: 0,
  renewal: 0,
  "private-training": 0,
};

function needsNominal(kind: VerificationKind) {
  return kind === "registration" || kind === "visit" || kind === "renewal";
}

export function FccVerificationPage() {
  const [items, setItems] = useState(verificationItems);
  const [activeKind, setActiveKind] =
    useState<VerificationKind>("registration");
  const [selectedId, setSelectedId] = useState("reg-kevin");
  const [code, setCode] = useState("");
  const [searchNotice, setSearchNotice] = useState<NoticeState>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [nominal, setNominal] = useState("");
  const [reason, setReason] = useState("");
  const [actionNotice, setActionNotice] = useState<NoticeState>(null);

  const counts = useMemo(() => {
    return verificationTabs.reduce<Record<VerificationKind, number>>(
      (result, tab) => {
        result[tab.id] = items.filter((item) => item.kind === tab.id).length;
        return result;
      },
      { ...emptyCounts },
    );
  }, [items]);

  const selected =
    items.find((item) => item.id === selectedId) ?? null;

  const qrBaseCode = selected?.code ?? items[0]?.code ?? "ABS-K4R2N9";
  const {
    code: rotatingCode,
    secondsLeft,
    progress,
  } = useRotatingCode(qrBaseCode);

  function resetActionFields() {
    setNominal("");
    setReason("");
    setActionNotice(null);
  }

  function changeKind(kind: VerificationKind) {
    setActiveKind(kind);
    const first = items.find((item) => item.kind === kind);
    setSelectedId(first?.id ?? "");
    resetActionFields();
    setSearchNotice(null);
  }

  function selectItem(item: VerificationItem) {
    setSelectedId(item.id);
    resetActionFields();
  }

  function applyCodeSearch(rawValue: string) {
    const entered = rawValue.trim().toUpperCase();
    if (!entered) {
      setSearchNotice({ tone: "error", text: "Masukkan kode QR dulu." });
      return;
    }

    const normalized = normalizeQrCode(entered);
    const found = items.find((item) => item.code === normalized);
    if (!found) {
      setSearchNotice({
        tone: "error",
        text: `Kode ${normalized} tidak ditemukan pada antrean.`,
      });
      return;
    }

    setActiveKind(found.kind);
    setSelectedId(found.id);
    resetActionFields();
    setSearchNotice({
      tone: "success",
      text: `Kode ${normalized} ditemukan: ${found.name} (${kindLabel[found.kind]}).`,
    });
  }

  function searchCode() {
    applyCodeSearch(code);
  }

  function handleQrDetected(value: string) {
    setCameraOpen(false);
    setCode(value);
    applyCodeSearch(value);
  }

  function removeSelected(successText: string) {
    if (!selected) return;
    const currentKind = selected.kind;
    const remaining = items.filter((item) => item.id !== selected.id);
    const next =
      remaining.find((item) => item.kind === currentKind) ?? remaining[0];

    setItems(remaining);
    setSelectedId(next?.id ?? "");
    if (next && next.kind !== currentKind) {
      setActiveKind(next.kind);
    }
    setActionNotice({ tone: "success", text: successText });
    setNominal("");
    setReason("");
  }

  function approve() {
    if (!selected) return;
    const value = Number(nominal);
    if (needsNominal(selected.kind) && (!Number.isFinite(value) || value <= 0)) {
      setActionNotice({
        tone: "error",
        text: "Isi nominal pembayaran lebih dari nol untuk menyetujui.",
      });
      return;
    }

    if (
      selected.kind === "renewal" &&
      selected.currentPeriodEndIso &&
      selected.packageMonths
    ) {
      const period = calculateRenewalPeriod(
        selected.currentPeriodEndIso,
        selected.packageMonths,
      );
      removeSelected(
        `${selected.name} diperpanjang ${period.label}. Pembayaran Rp ${value.toLocaleString("id-ID")} dikonfirmasi (data contoh).`,
      );
      return;
    }

    if (selected.kind === "attendance") {
      removeSelected(
        `${selected.name} disetujui; absensi tercatat (data contoh).`,
      );
      return;
    }
    if (selected.kind === "private-training") {
      removeSelected(
        `${selected.name} disetujui untuk Private Training (data contoh).`,
      );
      return;
    }
    removeSelected(
      `${selected.name} dikonfirmasi dan disetujui (data contoh).`,
    );
  }

  function reject() {
    if (!selected) return;
    if (!reason.trim()) {
      setActionNotice({ tone: "error", text: "Alasan wajib diisi." });
      return;
    }

    removeSelected(`${selected.name} ditolak: ${reason.trim()} (data contoh).`);
  }

  const renewalPreview =
    selected?.kind === "renewal" &&
    selected.currentPeriodEndIso &&
    selected.packageMonths
      ? calculateRenewalPeriod(
          selected.currentPeriodEndIso,
          selected.packageMonths,
        )
      : null;

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader
        title="Verifikasi"
        subtitle="Pusat verifikasi pendaftaran, QR absensi, visit, perpanjangan, dan Private Training. Data contoh."
      />

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
          <div className="min-w-0">
            <Field label="Kode QR (pindai kamera, ketik, atau tempel)">
              <div className="flex flex-col gap-2 md:flex-row">
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") searchCode();
                  }}
                  placeholder="Contoh: ABS-7K2M9Q"
                  className={cn(fieldClassName, "flex-1")}
                />
                <Button
                  type="button"
                  className="h-12 shrink-0 rounded-full px-6 text-sm font-medium"
                  onClick={searchCode}
                >
                  <Search className="size-4" />
                  Cari kode
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 shrink-0 rounded-full border-border bg-card px-6 text-sm font-medium"
                  onClick={() => setCameraOpen(true)}
                >
                  <ScanLine className="size-4" />
                  Pindai dengan kamera
                </Button>
              </div>
            </Field>
            <p className="mt-2 text-xs text-muted-foreground">
              Arahkan kamera ke QR member/visitor (kode unik berganti tiap 1
              menit) atau coba kode contoh: ABS-7K2M9Q, VIS-8Y4Z2L, REG-4F8K2A,
              REN-6P3X9A, PRV-2N8V5K.
            </p>
            {searchNotice ? (
              <div className="mt-3">
                <Notice tone={searchNotice.tone}>{searchNotice.text}</Notice>
              </div>
            ) : null}
          </div>

          <div className="w-full rounded-2xl border border-border/60 bg-foreground/[0.02] p-4 lg:w-52">
            <MockQr
              value={rotatingCode}
              className="mx-auto max-w-[160px] rounded-2xl"
              label={`QR code ${rotatingCode}`}
            />
            <p className="mt-3 break-all text-center font-mono text-sm font-semibold tracking-wider">
              {rotatingCode}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/[0.07]">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
              Kode unik berganti dalam {secondsLeft} detik
            </p>
          </div>
        </div>
      </DashboardCard>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[0.85fr_1.15fr]">
        <DashboardCard className="min-w-0 self-start rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex flex-wrap gap-2">
            {verificationTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeKind === tab.id}
                onClick={() => changeKind(tab.id)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
                  activeKind === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-foreground/[0.04] text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-xs leading-none",
                    activeKind === tab.id
                      ? "bg-white/15 text-primary-foreground"
                      : "bg-card",
                  )}
                >
                  {counts[tab.id]}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-2">
            {items.filter((item) => item.kind === activeKind).length > 0 ? (
              items
                .filter((item) => item.kind === activeKind)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectItem(item)}
                    className={cn(
                      "flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-colors",
                      selected?.id === item.id
                        ? "border-primary bg-card shadow-sm"
                        : "border-transparent bg-foreground/[0.03] hover:bg-foreground/[0.05]",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.category} · {item.shortDate}
                      </p>
                      {item.kind === "renewal" && item.packageLabel ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Paket {item.packageLabel} · tunai di camp
                        </p>
                      ) : null}
                      {item.kind === "private-training" &&
                      item.preferredDateIso ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDateLongId(item.preferredDateIso)} ·{" "}
                          {item.preferredTime}
                        </p>
                      ) : null}
                    </div>
                    <Badge tone="ending">Pending</Badge>
                  </button>
                ))
            ) : (
              <EmptyState
                title="Antrean kosong"
                description="Tidak ada item yang menunggu verifikasi di tab ini."
              />
            )}
          </div>
        </DashboardCard>

        {selected ? (
          <DashboardCard className="min-w-0 self-start rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-4">
                <AvatarInitials
                  initials={selected.initials}
                  classKey={selected.classKey}
                  className="size-14 text-base"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-xl font-medium">
                    {selected.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {kindLabel[selected.kind]} · kode {selected.code}
                  </p>
                </div>
              </div>
              <Badge tone="ending">Pending</Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="neutral">{selected.category}</Badge>
              {selected.classKey ? (
                <Badge
                  tone={
                    selected.classKey === "boxing" ? "boxing" : "muaythai"
                  }
                >
                  {selected.classKey === "boxing" ? "Boxing" : "Muay Thai"}
                </Badge>
              ) : null}
            </div>

            <dl className="mt-5 space-y-2 text-sm">
              <DetailRow label="WhatsApp" value={selected.whatsapp} />
              <DetailRow label="Kategori" value={selected.category} />
              {selected.kind === "registration" ? (
                <DetailRow
                  label="Bukti pelajar"
                  value={selected.proofLabel ?? "Tidak perlu"}
                />
              ) : null}
              {selected.kind === "attendance" ? (
                <>
                  <DetailRow
                    label="Kelas"
                    value={
                      selected.classKey === "boxing" ? "Boxing" : "Muay Thai"
                    }
                  />
                  <DetailRow label="Sesi" value={selected.session ?? "—"} />
                  <DetailRow label="Status membership" value="Aktif" />
                </>
              ) : null}
              {selected.kind === "visit" ? (
                <DetailRow label="Status pembayaran" value="Belum lunas" />
              ) : null}
              {selected.kind === "renewal" ? (
                <>
                  <DetailRow
                    label="Paket perpanjangan"
                    value={selected.packageLabel ?? "—"}
                  />
                  <DetailRow
                    label="Masa aktif saat ini"
                    value={selected.currentPeriod ?? "—"}
                  />
                  {renewalPreview ? (
                    <DetailRow
                      label="Periode baru"
                      value={renewalPreview.label}
                    />
                  ) : null}
                  <DetailRow
                    label="Metode pembayaran"
                    value={selected.paymentMethodLabel ?? "Tunai di camp"}
                  />
                </>
              ) : null}
              {selected.kind === "private-training" ? (
                <>
                  <DetailRow
                    label="Tanggal"
                    value={
                      selected.preferredDateIso
                        ? formatDateLongId(selected.preferredDateIso)
                        : "—"
                    }
                  />
                  <DetailRow
                    label="Waktu"
                    value={selected.preferredTime ?? "—"}
                  />
                  <DetailRow
                    label="Kelas"
                    value={
                      selected.classKey === "boxing" ? "Boxing" : "Muay Thai"
                    }
                  />
                  <DetailRow
                    label="Keterangan"
                    value={selected.notes ?? "—"}
                  />
                </>
              ) : null}
              <DetailRow
                label={
                  selected.kind === "attendance"
                    ? "Waktu absen"
                    : selected.kind === "visit"
                      ? "Waktu datang"
                      : selected.kind === "registration"
                        ? "Waktu daftar"
                        : "Waktu pengajuan"
                }
                value={`${selected.dateLabel}, ${selected.timeLabel}`}
              />
            </dl>

            <p className="mt-4 rounded-2xl bg-fcc-active/10 px-4 py-3 text-sm text-fcc-active">
              {kindInfo[selected.kind]}
            </p>

            <div className="mt-4 space-y-3">
              {needsNominal(selected.kind) ? (
                <Field label="Nominal diterima (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={nominal}
                    onChange={(event) => setNominal(event.target.value)}
                    placeholder={
                      selected.kind === "renewal"
                        ? "Diisi admin setelah pembayaran tunai diterima"
                        : "Diisi admin setelah pembayaran diterima"
                    }
                    className={fieldClassName}
                  />
                </Field>
              ) : null}

              <Field label="Alasan (wajib jika menolak)">
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={2}
                  placeholder="Contoh: sesi sudah penuh atau jadwal bentrok"
                  className={cn(fieldClassName, "h-auto py-3")}
                />
              </Field>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  disabled={
                    needsNominal(selected.kind) && Number(nominal) <= 0
                  }
                  className="h-12 flex-1 rounded-full text-sm font-medium"
                  onClick={approve}
                >
                  {selected.kind === "attendance"
                    ? "Setujui absensi"
                    : selected.kind === "private-training"
                      ? "Setujui Private Training"
                      : selected.kind === "renewal"
                        ? "Konfirmasi bayar & perpanjang"
                        : "Konfirmasi bayar dan setujui"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!reason.trim()}
                  className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium"
                  onClick={reject}
                >
                  Tolak
                </Button>
              </div>

              {actionNotice ? (
                <Notice tone={actionNotice.tone}>{actionNotice.text}</Notice>
              ) : null}

              <p className="text-xs text-muted-foreground">
                {selected.kind === "attendance"
                  ? "Admin dan waktu tercatat saat absensi disetujui."
                  : selected.kind === "private-training"
                    ? "Keputusan dan alasan penolakan tercatat; notifikasi in-app dikirim ke member (data contoh)."
                    : selected.kind === "renewal"
                      ? "Isi nominal dulu untuk menyetujui. Periode baru memakai bulan kalender mulai setelah tanggal akhir periode lama (Q2/Q3)."
                      : "Isi nominal dulu untuk menyetujui. Nominal, admin, dan waktu tercatat di transaksi."}
              </p>
            </div>
          </DashboardCard>
        ) : (
          <DashboardCard className="min-w-0 self-start rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
            <EmptyState
              title="Tidak ada item dipilih"
              description="Pilih antrean di kiri atau cari kode QR."
            />
            {actionNotice ? (
              <div className="mt-3">
                <Notice tone={actionNotice.tone}>{actionNotice.text}</Notice>
              </div>
            ) : null}
          </DashboardCard>
        )}
      </div>

      <PageBottomSpace />

      <CameraQrScanner
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        onDetected={handleQrDetected}
      />
    </section>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 pb-2 last:border-0">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
    </div>
  );
}
