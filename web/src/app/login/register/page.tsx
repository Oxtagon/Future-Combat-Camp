"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { PublicPageShell, PublicToast } from "@/components/fcc/user/public-shell";
import { PublicDateField, PublicField, PublicFormPage, PublicInput, PublicPasswordInput, PublicSelect, PublicSubmitButton } from "@/components/fcc/user/public-form";

type ClassOption = { id: string; jenis: string };

export default function RegisterPage() {
  const [birthDate, setBirthDate] = useState("");
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [registration, setRegistration] = useState<{ id: string; status: string } | null>(null);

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
    const password = String(data.get("password") ?? "");
    const passwordConfirm = String(data.get("passwordConfirm") ?? "");
    if (password !== passwordConfirm) {
      setNotice("Konfirmasi password tidak sama.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/public/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          phone: String(data.get("phone") ?? ""),
          birthDate,
          gender: String(data.get("gender") ?? ""),
          classId: String(data.get("class") ?? ""),
          category: String(data.get("category") ?? ""),
          password,
          passwordConfirm,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setNotice(payload?.error ?? "Pendaftaran gagal. Coba lagi.");
        return;
      }
      setRegistration({ id: payload.data.id, status: payload.data.status });
      setNotice("Pendaftaran terkirim. Menunggu verifikasi admin.");
    } catch {
      setNotice("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicPageShell>
      <PublicFormPage title="Form Registrasi">
        <form className="space-y-2.5" onSubmit={handleSubmit}>
          <PublicField label="Nama Lengkap" htmlFor="register-name" required>
            <PublicInput id="register-name" name="name" autoComplete="name" placeholder="Karina Widyadhari" required />
          </PublicField>

          <PublicField label="Email" htmlFor="register-email" required>
            <PublicInput id="register-email" name="email" type="email" autoComplete="email" placeholder="karina1212@gmail.com" required />
          </PublicField>

          <PublicField label="Nomor Telepon" htmlFor="register-phone" required>
            <PublicInput id="register-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="08123******" required />
          </PublicField>

          <div className="grid grid-cols-2 gap-2.5">
            <PublicField label="Umur" htmlFor="register-birth-date" required>
              <PublicDateField id="register-birth-date" value={birthDate} onChange={setBirthDate} />
            </PublicField>

            <PublicField label="Jenis Kelamin" htmlFor="register-gender" required>
              <PublicSelect id="register-gender" name="gender" required defaultValue="">
                <option value="" disabled>
                  Jenis kelamin
                </option>
                <option value="laki-laki">Laki-laki</option>
                <option value="perempuan">Perempuan</option>
              </PublicSelect>
            </PublicField>
          </div>

          <PublicField label="Kelas" htmlFor="register-class" required>
            <PublicSelect id="register-class" name="class" required defaultValue="">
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

          <PublicField label="Kategori" htmlFor="register-category" required>
            <PublicSelect id="register-category" name="category" required defaultValue="">
              <option value="" disabled>
                Pilih Kategori
              </option>
              <option value="umum">Umum</option>
              <option value="pelajar">Pelajar</option>
            </PublicSelect>
          </PublicField>

          <div role="separator" aria-orientation="horizontal" className="my-1 h-px bg-white/20" />

          <PublicField label="Password" htmlFor="register-password" required>
            <PublicPasswordInput id="register-password" name="password" autoComplete="new-password" placeholder="Masukkan password" required minLength={8} />
          </PublicField>

          <PublicField label="Konfirmasi Password" htmlFor="register-password-confirm" required>
            <PublicPasswordInput id="register-password-confirm" name="passwordConfirm" autoComplete="new-password" placeholder="Ulangi password" required minLength={8} />
          </PublicField>

          <PublicSubmitButton disabled={submitting || classes.length === 0}>
            {submitting ? "Mengirim..." : "Registrasi"}
          </PublicSubmitButton>

          {registration ? (
            <p className="pt-1 text-center text-[13px] font-semibold text-white">
              <Link
                href={`/login/register/status/${registration.id}`}
                className="text-[#c9ba76] underline decoration-[#c9ba76]/80 underline-offset-2"
              >
                Lihat status pendaftaran
              </Link>
            </p>
          ) : null}

          <p className="pt-1 text-center text-[13px] font-medium leading-4 text-white/70">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-medium text-[#c9ba76] underline decoration-[#c9ba76]/80 underline-offset-2">
              Kembali ke Login
            </Link>
          </p>
        </form>
      </PublicFormPage>

      <PublicToast message={notice} onClose={() => setNotice(null)} />
    </PublicPageShell>
  );
}
