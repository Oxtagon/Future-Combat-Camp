"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Barcode, User, Users } from "lucide-react";
import { PublicPageShell, PublicToast } from "@/components/fcc/user/public-shell";
import { PublicDateField, PublicField, PublicFormPage, PublicInput, PublicSelect, PublicSubmitButton } from "@/components/fcc/user/public-form";
import {
  VisitorQrSheet,
  type VisitorQrData,
  type VisitorQrDetails,
} from "@/components/fcc/user/visitor-qr-sheet";
import { cn } from "@/lib/utils";

type ClassOption = { id: string; jenis: string };
type VisitorMode = "self" | "group";

const emptyVisitor: VisitorQrDetails = {
  name: "",
  phone: "",
  className: "",
  category: "",
};

const modeOptions = [
  { value: "self", label: "Sendiri", icon: User },
  { value: "group", label: "Group", icon: Users },
] as const;

export default function VisitorPage() {
  const [mode, setMode] = useState<VisitorMode>("self");
  const [birthDate, setBirthDate] = useState("");
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [qrOpen, setQrOpen] = useState(false);
  const [visitor, setVisitor] = useState<VisitorQrDetails>(emptyVisitor);
  const [qr, setQr] = useState<VisitorQrData | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/public/classes")
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.error ?? "Gagal memuat kelas.");
        return (payload?.data ?? []) as ClassOption[];
      })
      .then((data) => {
        if (active) setClasses(data);
      })
      .catch((error: unknown) => {
        if (active) setNotice(error instanceof Error ? error.message : "Gagal memuat kelas.");
      });
    return () => {
      active = false;
    };
  }, []);

  const switchMode = (next: VisitorMode) => {
    if (next === mode) return;
    setMode(next);
    setBirthDate("");
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "");
    const classId = String(data.get("class") ?? "");
    const category = String(data.get("category") ?? "");

    setSubmitting(true);
    try {
      const body =
        mode === "group"
          ? {
              visitorType: "group",
              name,
              groupCount: Number(data.get("groupCount") ?? 0),
              classId,
              category,
            }
          : {
              visitorType: "self",
              name,
              contact: phone,
              birthDate,
              gender: String(data.get("gender") ?? ""),
              classId,
              category,
            };
      const response = await fetch("/api/public/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setNotice(payload?.error ?? "Permintaan QR gagal. Coba lagi.");
        return;
      }

      setVisitor({
        name,
        phone: mode === "self" ? phone : undefined,
        className: payload.data.visit.class.jenis,
        category: payload.data.visit.category,
        groupCount: payload.data.visit.groupCount ?? undefined,
      });
      setQr({
        token: payload.data.qr.token,
        createdAt: payload.data.qr.createdAt,
        expiresAt: payload.data.qr.expiresAt,
      });
      setQrOpen(true);
    } catch {
      setNotice("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicPageShell>
      <PublicFormPage title="Form Visitor" topClassName="mt-[52px]" backHref="/login">
        <div className="mb-3 grid grid-cols-2 gap-2.5" role="group" aria-label="Tipe visitor">
          {modeOptions.map((option) => {
            const Icon = option.icon;
            const active = mode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => switchMode(option.value)}
                className={cn(
                  "flex h-[41px] items-center justify-center gap-2 rounded-full border text-[13px] font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                  active
                    ? "border-white bg-white text-[#211c32] shadow-[0_8px_20px_rgba(15,12,40,0.18)]"
                    : "border-white/50 bg-white/15 text-white backdrop-blur-md hover:bg-white/25",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {option.label}
              </button>
            );
          })}
        </div>

        <form key={mode} className="space-y-2.5" onSubmit={handleSubmit}>
          {mode === "self" ? (
            <>
              <PublicField label="Nama Lengkap" htmlFor="visitor-name" required>
                <PublicInput id="visitor-name" name="name" autoComplete="name" placeholder="Karina Widyadhari" required />
              </PublicField>

              <PublicField label="Nomor Telepon" htmlFor="visitor-phone" required>
                <PublicInput id="visitor-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="08123******" required />
              </PublicField>

              <div className="grid grid-cols-2 gap-2.5">
                <PublicField label="Umur" htmlFor="visitor-birth-date" required>
                  <PublicDateField id="visitor-birth-date" value={birthDate} onChange={setBirthDate} />
                </PublicField>

                <PublicField label="Jenis Kelamin" htmlFor="visitor-gender" required>
                  <PublicSelect id="visitor-gender" name="gender" required defaultValue="">
                    <option value="" disabled>
                      Jenis kelamin
                    </option>
                    <option value="laki-laki">Laki-laki</option>
                    <option value="perempuan">Perempuan</option>
                  </PublicSelect>
                </PublicField>
              </div>
            </>
          ) : (
            <>
              <PublicField label="Nama Instansi atau Group" htmlFor="visitor-group-name" required>
                <PublicInput id="visitor-group-name" name="name" placeholder="Contoh: SMK Negeri 1" required />
              </PublicField>

              <PublicField label="Jumlah Orang" htmlFor="visitor-group-count" required>
                <PublicInput id="visitor-group-count" name="groupCount" type="number" min={2} max={1000} inputMode="numeric" placeholder="Contoh: 10" required />
              </PublicField>
            </>
          )}

          <PublicField label="Kelas" htmlFor={mode === "group" ? "visitor-group-class" : "visitor-class"} required>
            <PublicSelect id={mode === "group" ? "visitor-group-class" : "visitor-class"} name="class" required defaultValue="">
              <option value="" disabled>
                {classes.length === 0 ? "Memuat kelas..." : "Pilih Kelas"}
              </option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.jenis}
                </option>
              ))}
            </PublicSelect>
          </PublicField>

          <PublicField label="Kategori" htmlFor={mode === "group" ? "visitor-group-category" : "visitor-category"} required>
            <PublicSelect id={mode === "group" ? "visitor-group-category" : "visitor-category"} name="category" required defaultValue="">
              <option value="" disabled>
                Pilih Kategori
              </option>
              <option value="umum">Umum</option>
              <option value="pelajar">Pelajar</option>
            </PublicSelect>
          </PublicField>

          <PublicSubmitButton className="gap-2" disabled={submitting || classes.length === 0}>
            <Barcode className="size-5" aria-hidden="true" />
            {submitting ? "Membuat QR..." : "Buatkan QR Absensi"}
          </PublicSubmitButton>
        </form>
      </PublicFormPage>

      <VisitorQrSheet open={qrOpen} onOpenChange={setQrOpen} details={visitor} qr={qr} />
      <PublicToast message={notice} onClose={() => setNotice(null)} />
    </PublicPageShell>
  );
}
