"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PublicPageShell, PublicToast } from "@/components/fcc/user/public-shell";
import {
  PublicField,
  PublicFormPage,
  PublicInput,
  PublicPasswordInput,
  PublicSubmitButton,
} from "@/components/fcc/user/public-form";

export default function MemberLoginPage() {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <PublicPageShell>
      <PublicFormPage topClassName="mt-[150px]" cardClassName="pb-5" backHref="/login">
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            router.push("/user");
          }}
        >
          <PublicField
            label="Username/Email"
            htmlFor="member-username"
            required
          >
            <PublicInput
              id="member-username"
              name="username"
              autoComplete="username"
              placeholder="Karina"
              required
            />
          </PublicField>

          <PublicField label="Kata Sandi" htmlFor="member-password" required>
            <PublicPasswordInput
              id="member-password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••••••"
              required
            />
          </PublicField>

          <PublicSubmitButton>Masuk</PublicSubmitButton>

          <p className="pt-2 text-center text-[13px] font-medium leading-4 text-white/85 [text-shadow:0_1px_2px_rgba(13,9,30,0.35)]">
            Lupa kata sandi?{" "}
            <button
              type="button"
              onClick={() =>
                setNotice(
                  "Pengaturan ulang kata sandi belum tersedia di versi contoh.",
                )
              }
              className="font-medium text-[#f5d967] underline decoration-[#f5d967]/80 underline-offset-2"
            >
              Ubah kata sandi
            </button>
          </p>
        </form>
      </PublicFormPage>

      <PublicToast message={notice} onClose={() => setNotice(null)} />
    </PublicPageShell>
  );
}
