"use client";

import { useMemo, useState } from "react";
import { Search, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  verificationItems,
  verificationTabs,
  type VerificationItem,
  type VerificationKind,
} from "@/lib/data/verification";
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
};

type NoticeState = { tone: "success" | "info" | "error"; text: string } | null;

export function FccVerificationPage() {
  const [items, setItems] = useState(verificationItems);
  const [activeKind, setActiveKind] =
    useState<VerificationKind>("registration");
  const [selectedId, setSelectedId] = useState("reg-kevin");
  const [code, setCode] = useState("");
  const [searchNotice, setSearchNotice] = useState<NoticeState>(null);
  const [cameraNotice, setCameraNotice] = useState<NoticeState>(null);
  const [nominal, setNominal] = useState("");
  const [reason, setReason] = useState("");
  const [actionNotice, setActionNotice] = useState<NoticeState>(null);

  const counts = useMemo(() => {
    return verificationTabs.reduce<Record<VerificationKind, number>>(
      (result, tab) => {
        result[tab.id] = items.filter((item) => item.kind === tab.id).length;
        return result;
      },
      { registration: 0, attendance: 0, visit: 0 },
    );
  }, [items]);

  const selected =
    items.find((item) => item.id === selectedId) ??
    items.find((item) => item.kind === activeKind) ??
    null;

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
  }

  function selectItem(item: VerificationItem) {
    setSelectedId(item.id);
    resetActionFields();
  }

  function searchCode() {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setSearchNotice({ tone: "error", text: "Masukkan kode QR dulu." });
      return;
    }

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
      tone: "info",
      text: `Kode ${normalized} ditemukan: ${found.name} (${kindLabel[found.kind]}).`,
    });
  }

  function removeSelected(successText: string) {
    if (!selected) return;

    const remaining = items.filter((item) => item.id !== selected.id);
    const next = remaining.find((item) => item.kind === selected.kind);

    setItems(remaining);
    setSelectedId(next?.id ?? "");
    setActionNotice({ tone: "success", text: successText });
    setNominal("");
    setReason("");
  }

  function approve() {
    if (!selected) return;
    if (selected.kind !== "attendance") {
      const value = Number(nominal);
      if (!Number.isFinite(value) || value <= 0) {
        setActionNotice({
          tone: "error",
          text: "Isi nominal pembayaran lebih dari nol untuk menyetujui.",
        });
        return;
      }
    }

    removeSelected(
      `${selected.name} ${selected.kind === "attendance" ? "disetujui" : "dikonfirmasi dan disetujui"} (data contoh).`,
    );
  }

  function reject() {
    if (!selected) return;
    if (!reason.trim()) {
      setActionNotice({ tone: "error", text: "Alasan wajib diisi." });
      return;
    }

    removeSelected(`${selected.name} ditolak (data contoh).`);
  }

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader
        title="Verifikasi"
        subtitle="Setujui pendaftaran, absensi, dan visit. Data contoh."
      />

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        <Field label="Kode QR (ketik atau tempel)">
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
              onClick={() =>
                setCameraNotice({
                  tone: "info",
                  text: "Pemindaian kamera menunggu keputusan perangkat (Q11); gunakan input kode.",
                })
              }
            >
              <ScanLine className="size-4" />
              Pindai dengan kamera
            </Button>
          </div>
        </Field>
        <p className="mt-2 text-xs text-muted-foreground">
          Coba kode contoh: ABS-7K2M9Q, VIS-8Y4Z2L, atau REG-4F8K2A.
        </p>
        {searchNotice ? (
          <div className="mt-3">
            <Notice tone={searchNotice.tone}>{searchNotice.text}</Notice>
          </div>
        ) : null}
        {cameraNotice ? (
          <div className="mt-3">
            <Notice tone={cameraNotice.tone}>{cameraNotice.text}</Notice>
          </div>
        ) : null}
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
              <DetailRow
                label={
                  selected.kind === "attendance"
                    ? "Waktu absen"
                    : selected.kind === "visit"
                      ? "Waktu datang"
                      : "Waktu daftar"
                }
                value={`${selected.dateLabel}, ${selected.timeLabel}`}
              />
            </dl>

            <p className="mt-4 rounded-2xl bg-fcc-active/10 px-4 py-3 text-sm text-fcc-active">
              {selected.kind === "registration"
                ? "Data lengkap. Keanggotaan aktif setelah disetujui dan pembayaran dikonfirmasi."
                : selected.kind === "attendance"
                  ? "Membership aktif. Absensi dicatat setelah disetujui."
                  : "Data lengkap. Visit selesai setelah pembayaran dikonfirmasi."}
            </p>

            <div className="mt-4 space-y-3">
              {selected.kind !== "attendance" ? (
                <Field label="Nominal diterima (Rp)">
                  <input
                    type="number"
                    min={0}
                    value={nominal}
                    onChange={(event) => setNominal(event.target.value)}
                    placeholder="Diisi admin setelah pembayaran diterima"
                    className={fieldClassName}
                  />
                </Field>
              ) : null}

              <Field label="Alasan (wajib jika menolak)">
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={2}
                  placeholder="Contoh: sesi sudah penuh"
                  className={cn(fieldClassName, "h-auto py-3")}
                />
              </Field>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  disabled={
                    selected.kind !== "attendance" &&
                    Number(nominal) <= 0
                  }
                  className="h-12 flex-1 rounded-full text-sm font-medium"
                  onClick={approve}
                >
                  {selected.kind === "attendance"
                    ? "Setujui absensi"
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
          </DashboardCard>
        )}
      </div>

      <PageBottomSpace />
    </section>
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
