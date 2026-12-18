"use client";

import { useState } from "react";
import { Barcode } from "lucide-react";
import { PublicPageShell } from "@/components/fcc/user/public-shell";
import { PublicDateField, PublicField, PublicFormPage, PublicInput, PublicSelect, PublicSubmitButton } from "@/components/fcc/user/public-form";
import { VisitorQrSheet, type VisitorQrDetails } from "@/components/fcc/user/visitor-qr-sheet";

const emptyVisitor: VisitorQrDetails = {
  name: "",
  phone: "",
  birthDate: "",
  gender: "",
  className: "",
  category: "",
};

export default function VisitorPage() {
  const [birthDate, setBirthDate] = useState("");
  const [qrOpen, setQrOpen] = useState(false);
  const [visitor, setVisitor] = useState<VisitorQrDetails>(emptyVisitor);

  return (
    <PublicPageShell>
      <PublicFormPage title="Form Visitor" topClassName="mt-[52px]" backHref="/login">
        <form
          className="space-y-2.5"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);

            setVisitor({
              name: String(data.get("name") ?? ""),
              phone: String(data.get("phone") ?? ""),
              birthDate,
              gender: String(data.get("gender") ?? ""),
              className: String(data.get("class") ?? ""),
              category: String(data.get("category") ?? ""),
            });
            setQrOpen(true);
          }}>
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
                Pilih Kelas
              </option>
              <option value="boxing">Boxing</option>
              <option value="muay-thai">Muay Thai</option>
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

          <PublicSubmitButton className="gap-2">
            <Barcode className="size-5" aria-hidden="true" />
            Buatkan QR Absensi
          </PublicSubmitButton>
        </form>
      </PublicFormPage>

      <VisitorQrSheet open={qrOpen} onOpenChange={setQrOpen} details={visitor} />
    </PublicPageShell>
  );
}
