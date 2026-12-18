"use client";

import { useState } from "react";
import { ScanBarcode, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CameraQrScanner } from "./camera-scanner";
import { normalizeQrCode } from "@/hooks/use-rotating-code";
import {
  verificationItems,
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

function needsNominal(kind: VerificationKind) {
  return kind === "registration" || kind === "visit" || kind === "renewal";
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.startsWith("62") ? `0${digits.slice(2)}` : digits;
}

function findVerificationItem(rawValue: string, items: VerificationItem[]) {
  const normalizedCode = normalizeQrCode(rawValue);
  const byCode = items.find((item) => item.code === normalizedCode);
  if (byCode) return { item: byCode, matchedBy: "code" as const };

  const phone = normalizePhone(rawValue);
  if (phone.length >= 8) {
    const byPhone = items.find(
      (item) => normalizePhone(item.whatsapp) === phone,
    );
    if (byPhone) return { item: byPhone, matchedBy: "phone" as const };
  }
  return null;
}

export function FccVerificationPage() {
  const [items, setItems] = useState(verificationItems);
  const [selectedId, setSelectedId] = useState("");
  const [code, setCode] = useState("");
  const [searchNotice, setSearchNotice] = useState<NoticeState>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [nominal, setNominal] = useState("");
  const [reason, setReason] = useState("");
  const [actionNotice, setActionNotice] = useState<NoticeState>(null);

  const selected = items.find((item) => item.id === selectedId) ?? null;

  function resetActionFields() {
    setNominal("");
    setReason("");
    setActionNotice(null);
  }

  function applyCodeSearch(rawValue: string) {
    const entered = rawValue.trim();
    if (!entered) {
      setSearchNotice({
        tone: "error",
        text: "Scan barcode atau masukkan kode unik/nomor dulu.",
      });
      return;
    }

    const match = findVerificationItem(entered, items);
    if (!match) {
      setSearchNotice({
        tone: "error",
        text: `Kode atau nomor ${entered.toUpperCase()} tidak ditemukan atau sudah diverifikasi.`,
      });
      return;
    }

    const { item, matchedBy } = match;
    setSelectedId(item.id);
    setCode(item.code);
    resetActionFields();
    setSearchNotice({
      tone: "success",
      text: `${matchedBy === "phone" ? "Nomor" : "Kode"} ${
        matchedBy === "phone" ? item.whatsapp : item.code
      } ditemukan: ${item.name} (${kindLabel[item.kind]}).`,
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
    setItems((current) => current.filter((item) => item.id !== selected.id));
    setSelectedId("");
    setCode("");
    setSearchNotice(null);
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
        subtitle="Pindai QR atau scan barcode untuk memverifikasi kode unik atau nomor WhatsApp. Data contoh."
      />

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        <Field label="Scan barcode / kode unik / nomor">
          <div className="flex flex-col gap-2 md:flex-row">
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") searchCode();
              }}
              placeholder="Scan barcode atau ketik kode unik / nomor WhatsApp"
              className={cn(fieldClassName, "flex-1")}
            />
            <Button
              type="button"
              className="h-12 shrink-0 rounded-full px-6 text-sm font-medium"
              onClick={searchCode}
            >
              <ScanBarcode className="size-4" />
              Scan Barcode
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-12 shrink-0 rounded-full border-border bg-card px-6 text-sm font-medium"
              onClick={() => setCameraOpen(true)}
            >
              <ScanLine className="size-4" />
              Pindai kamera
            </Button>
          </div>
        </Field>
        <p className="mt-2 text-xs text-muted-foreground">
          Pindai QR member/visitor dengan kamera atau barcode scanner, atau
          ketik kode unik/nomor WhatsApp. Contoh: ABS-7K2M9Q atau
          0812-3456-7801.
        </p>
        {searchNotice ? (
          <div className="mt-3">
            <Notice tone={searchNotice.tone}>{searchNotice.text}</Notice>
          </div>
        ) : null}
      </DashboardCard>

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        {selected ? (
          <>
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

            <div className="mt-5 grid min-w-0 gap-6 lg:grid-cols-2">
              <div className="min-w-0">
                <div className="flex flex-wrap gap-2">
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
                          selected.classKey === "boxing"
                            ? "Boxing"
                            : "Muay Thai"
                        }
                      />
                      <DetailRow label="Sesi" value={selected.session ?? "—"} />
                      <DetailRow label="Status membership" value="Aktif" />
                    </>
                  ) : null}
                  {selected.kind === "visit" ? (
                    <DetailRow
                      label="Status pembayaran"
                      value="Belum lunas"
                    />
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
                          selected.classKey === "boxing"
                            ? "Boxing"
                            : "Muay Thai"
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
              </div>

              <div className="min-w-0 space-y-3">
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
            </div>
          </>
        ) : (
          <>
            <EmptyState
              title="Belum ada data dipindai"
              description="Pindai QR dengan kamera atau masukkan kode unik/nomor WhatsApp untuk melihat detail verifikasi."
            />
            {actionNotice ? (
              <div className="mt-3">
                <Notice tone={actionNotice.tone}>{actionNotice.text}</Notice>
              </div>
            ) : null}
          </>
        )}
      </DashboardCard>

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
