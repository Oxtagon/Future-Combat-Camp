"use client";

import { useState } from "react";
import { ScanBarcode, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CameraQrScanner } from "./camera-scanner";
import { VerificationQueueSection } from "./verification-queue";
import { formatDateLongId } from "@/lib/date";
import { visitAmount } from "@/lib/member";
import { cn } from "@/lib/utils";
import { AvatarInitials, Badge, DashboardCard, EmptyState } from "./ui";
import { Field, Notice, PageBottomSpace, PageHeader, fieldClassName } from "./page-ui";
import { apiGet, apiPostJson } from "@/lib/dashboard-client";

const tokenStatusLabel: Record<string, string> = {
  PENDING: "Menunggu",
  USED: "Terpakai",
  REJECTED: "Ditolak",
  EXPIRED: "Kedaluwarsa",
};

const kindLabel: Record<string, string> = {
  ATTENDANCE: "Absensi",
  VISIT: "Visit",
};

type QrState = {
  token: { token: string; type: string; status: string; createdAt: string; expiresAt: string };
  attendance: {
    id: string;
    status: string;
    waktu: string | null;
    member: { id: string; name: string; email: string; phone: string };
    session: { id: string; date: string; startTime: string; endTime: string; class: { id: string; jenis: string } };
    admin: { id: string; name: string } | null;
  } | null;
  visit: {
    id: string;
    status: string;
    name: string;
    contact: string | null;
    groupCount: number | null;
    category: "UMUM" | "PELAJAR";
    class: { id: string; jenis: string };
  } | null;
  transaction: { id: string; amount: number; paymentMethod: string; status: string; confirmedAt: string } | null;
};

type NoticeState = { tone: "success" | "info" | "error"; text: string } | null;

export function FccVerificationPage() {
  const [code, setCode] = useState("");
  const [searchNotice, setSearchNotice] = useState<NoticeState>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [actionNotice, setActionNotice] = useState<NoticeState>(null);
  const [selected, setSelected] = useState<QrState | null>(null);
  const [loading, setLoading] = useState(false);
  const [deciding, setDeciding] = useState(false);

  function resetActionFields() {
    setReason("");
    setActionNotice(null);
  }

  async function applyCodeSearch(rawValue: string, autoApprove = false) {
    const entered = rawValue.trim();
    if (!entered) {
      setSearchNotice({ tone: "error", text: "Masukkan kode QR atau scan dulu." });
      return;
    }
    setLoading(true);
    setSearchNotice(null);
    try {
      const state = autoApprove
        ? await apiPostJson<QrState>(
            `/api/admin/qr/${encodeURIComponent(entered)}/decision`,
            { decision: "APPROVED" },
          )
        : await apiGet<QrState>(`/api/admin/qr/${encodeURIComponent(entered)}`);
      setSelected(state);
      resetActionFields();
      setSearchNotice({
        tone: "success",
        text: autoApprove
          ? state.token.type === "VISIT"
            ? "Visit disetujui otomatis dan tercatat di keuangan."
            : "Absensi disetujui otomatis."
          : `Kode ${entered} ditemukan.`,
      });
    } catch (err: unknown) {
      setSelected(null);
      setSearchNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Kode tidak ditemukan atau sudah diverifikasi.",
      });
    } finally {
      setLoading(false);
    }
  }

  function searchCode() {
    applyCodeSearch(code);
  }

  function handleQrDetected(value: string) {
    setCameraOpen(false);
    setCode(value);
    applyCodeSearch(value, true);
  }

  async function decide(decision: "APPROVED" | "REJECTED") {
    if (!selected?.token.token || deciding) return;
    if (decision === "REJECTED" && !reason.trim()) {
      setActionNotice({ tone: "error", text: "Alasan penolakan wajib diisi." });
      return;
    }
    const body: Record<string, unknown> = { decision, reason: reason.trim() };
    setDeciding(true);
    setActionNotice(null);
    try {
      await apiPostJson(`/api/admin/qr/${encodeURIComponent(selected.token.token)}/decision`, body);
      const notice: NoticeState = {
        tone: "success",
        text:
          selected.token.type === "VISIT" ? "Visit disetujui dan otomatis tercatat di keuangan."
          : decision === "APPROVED" ? "Absensi disetujui."
          : "Absensi ditolak.",
      };
      setSelected(null);
      setCode("");
      setReason("");
      setActionNotice(notice);
    } catch (err: unknown) {
      setActionNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal memproses keputusan.",
      });
    } finally {
      setDeciding(false);
    }
  }

  const item = selected;
  const isVisit = item?.token.type === "VISIT";
  const isAttendance = item?.token.type === "ATTENDANCE";
  const visitTotal =
    item?.visit ? visitAmount(item.visit.category, item.visit.groupCount) : 0;

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader title="Verifikasi" subtitle="Pindai QR atau masukkan kode token untuk memverifikasi absensi atau visit." />

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        <Field label="Kode QR / token">
          <div className="flex flex-col gap-2 md:flex-row">
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") searchCode();
              }}
              placeholder="FCC-xxxx-xxxx"
              className={cn(fieldClassName, "min-w-0 text-base md:flex-1 md:text-sm")}
              disabled={loading}
            />
            <Button type="button" disabled={loading || !code.trim()} onClick={searchCode} className="h-12 w-full rounded-full px-6 text-sm font-medium md:w-auto">
              {loading ?
                "Memeriksa..."
              : <>
                  <ScanBarcode className="size-4" /> Cari
                </>
              }
            </Button>
            <Button type="button" variant="outline" className="h-12 shrink-0 rounded-full border-border bg-card px-6 text-sm font-medium" disabled={loading} onClick={() => setCameraOpen(true)}>
              <ScanLine className="size-4" />
              Pindai kamera
            </Button>
          </div>
        </Field>
        <p className="mt-2 text-xs text-muted-foreground">Scan QR member/visitor dengan kamera, atau ketik kode token. QR berlaku 15 menit dan hanya bisa dipakai sekali.</p>
        {searchNotice ?
          <div className="mt-3">
            <Notice tone={searchNotice.tone}>{searchNotice.text}</Notice>
          </div>
        : null}
      </DashboardCard>

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        {!item ?
          <>
            <EmptyState title="Belum ada data dipindai" description="Pindai QR atau masukkan kode token untuk melihat detail verifikasi." />
            {actionNotice ?
              <div className="mt-3">
                <Notice tone={actionNotice.tone}>{actionNotice.text}</Notice>
              </div>
            : null}
          </>
        : <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-4">
                <AvatarInitials
                  initials={
                    (isAttendance ? (item.attendance?.member.name ?? "") : (item.visit?.name ?? ""))
                      .split(/\s+/)
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase() || "M"
                  }
                  className="size-14 text-base"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-xl font-medium">{isAttendance ? item.attendance?.member.name : (item.visit?.name ?? "—")}</h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {kindLabel[item.token.type]} · {tokenStatusLabel[item.token.status] ?? item.token.status}
                  </p>
                </div>
              </div>
              <Badge
                tone={
                  item.token.status === "PENDING" ? "ending"
                  : item.token.status === "USED" ?
                    "active"
                  : "inactive"
                }>
                {tokenStatusLabel[item.token.status] ?? item.token.status}
              </Badge>
            </div>

            <div className="mt-5 grid min-w-0 gap-4 lg:grid-cols-2">
              <div className="min-w-0">
                <dl className="space-y-2 text-sm">
                  <DetailRow label="Kode" value={item.token.token} />
                  {isAttendance ?
                    <>
                      <DetailRow label="Member" value={item.attendance!.member.name} />
                      <DetailRow label="WhatsApp" value={item.attendance!.member.phone} />
                      <DetailRow label="Kelas" value={item.attendance!.session.class.jenis} />
                      <DetailRow label="Sesi" value={`${item.attendance!.session.startTime}–${item.attendance!.session.endTime}`} />
                      <DetailRow label="Tanggal" value={formatDateLongId(new Date(item.attendance!.session.date))} />
                    </>
                  : <>
                      <DetailRow label={item.visit!.groupCount != null ? "Nama Group" : "Nama"} value={item.visit!.name} />
                      {item.visit!.groupCount != null ? (
                        <DetailRow label="Jumlah orang" value={`${item.visit!.groupCount} orang`} />
                      ) : (
                        <DetailRow label="Kontak" value={item.visit!.contact ?? "—"} />
                      )}
                      <DetailRow label="Kelas" value={item.visit!.class.jenis} />
                      <DetailRow
                        label="Kategori"
                        value={item.visit!.category === "PELAJAR" ? "Pelajar" : item.visit!.category === "UMUM" ? "Umum" : item.visit!.category}
                      />
                      <DetailRow
                        label="Nominal otomatis"
                        value={`Rp ${visitTotal.toLocaleString("id-ID")}`}
                      />
                      <DetailRow label="Status pembayaran" value={item.transaction ? "Lunas" : "Belum lunas"} />
                    </>
                  }
                  <DetailRow label="Dibuat" value={formatDateLongId(new Date(item.token.createdAt))} />
                  <DetailRow label="Kedaluwarsa" value={formatDateLongId(new Date(item.token.expiresAt))} />
                </dl>
              </div>

              <div className="min-w-0 space-y-3">
                {isVisit && (
                  <p className="text-xs text-muted-foreground">
                    Nominal dihitung otomatis berdasarkan kategori dan jumlah orang, lalu disimpan ke keuangan saat visit disetujui. Metode: Tunai di camp.
                  </p>
                )}
                {item.token.status === "PENDING" ?
                  <>
                    <Field label="Alasan (wajib jika menolak)">
                      <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={2} placeholder="Contoh: data tidak lengkap" className={cn(fieldClassName, "h-auto py-3")} />
                    </Field>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button type="button" disabled={deciding} onClick={() => decide("APPROVED")} className="h-12 flex-1 rounded-full text-sm font-medium">
                        {deciding ?
                          "Memproses..."
                        : isAttendance ?
                          "Setujui absensi"
                        : "Setujui visit"}
                      </Button>
                      <Button type="button" variant="outline" disabled={deciding || !reason.trim()} onClick={() => decide("REJECTED")} className="h-12 flex-1 rounded-full border-border bg-card text-sm font-medium">
                        Tolak
                      </Button>
                    </div>
                  </>
                : null}

                {actionNotice ?
                  <div className="mt-3">
                    <Notice tone={actionNotice.tone}>{actionNotice.text}</Notice>
                  </div>
                : null}

                <p className="text-xs text-muted-foreground">Admin, waktu, dan alasan tercatat di audit log. QR tidak bisa dipakai ulang setelah diverifikasi.</p>
              </div>
            </div>
          </>
        }
      </DashboardCard>

      <VerificationQueueSection />

      <PageBottomSpace />

      <CameraQrScanner open={cameraOpen} onOpenChange={setCameraOpen} onDetected={handleQrDetected} />
    </section>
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
