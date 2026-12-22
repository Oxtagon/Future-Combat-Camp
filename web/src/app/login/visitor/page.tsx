"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Barcode } from "lucide-react";
import { PublicPageShell, PublicToast } from "@/components/fcc/user/public-shell";
import { PublicDateField, PublicField, PublicFormPage, PublicInput, PublicSelect, PublicSubmitButton } from "@/components/fcc/user/public-form";
import {
  VisitorQrSheet,
  type VisitorQrData,
  type VisitorQrDetails,
} from "@/components/fcc/user/visitor-qr-sheet";

type ClassOption = { id: string; jenis: string };

const emptyVisitor: VisitorQrDetails = {
  name: "",
  phone: "",
  className: "",
  category: "",
};

export default function VisitorPage() {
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "");
    const phone = String(data.get("phone") ?? "");
    const classId = String(data.get("class") ?? "");
    const category = String(data.get("category") ?? "");

    setSubmitting(true);
    try {
      const response = await fetch("/api/public/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contact: phone,
          birthDate,
          gender: String(data.get("gender") ?? ""),
          classId,
          category,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setNotice(payload?.error ?? "Permintaan QR gagal. Coba lagi.");
        return;
      }

      setVisitor({
        name,
        phone,
        className: payload.data.visit.class.jenis,
        category: payload.data.visit.category,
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
        <form className="space-y-2.5" onSubmit={handleSubmit}>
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

          <PublicField label="Kelas" htmlFor="visitor-class" required>
            <PublicSelect id="visitor-class" name="class" required defaultValue="">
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

          <PublicField label="Kategori" htmlFor="visitor-category" required>
            <PublicSelect id="visitor-category" name="category" required defaultValue="">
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
