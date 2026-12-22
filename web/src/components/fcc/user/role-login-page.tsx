"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PublicPageShell, PublicToast } from "@/components/fcc/user/public-shell";
import {
  PublicField,
  PublicFormPage,
  PublicInput,
  PublicPasswordInput,
  PublicSubmitButton,
} from "@/components/fcc/user/public-form";

type LoginResponse = {
  ok?: boolean;
  role?: string;
  redirectTo?: string;
  error?: string;
} | null;

export function RoleLoginPage() {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const formData = new FormData(event.currentTarget);
    const identifier = String(formData.get("identifier") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    setNotice(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ identifier, password }),
      });

      const data = (await response.json().catch(() => null)) as LoginResponse;

      if (!response.ok) {
        if (data?.redirectTo) {
          router.replace(data.redirectTo);
          router.refresh();
          return;
        }
        setNotice(data?.error ?? "Login gagal. Coba lagi.");
        return;
      }

      const destination =
        data?.redirectTo ??
        (data?.role === "Admin" || data?.role === "Super Admin"
          ? "/dashboard"
          : "/user");
      router.replace(destination);
      router.refresh();
    } catch {
      setNotice("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicPageShell>
      <PublicFormPage
        topClassName="mt-[150px]"
        cardClassName="pb-5"
        backHref="/login"
      >
        <form className="space-y-3" onSubmit={handleSubmit}>
          <PublicField label="Username/Email" htmlFor="login-identifier" required>
            <PublicInput
              id="login-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Username atau email"
              disabled={loading}
              required
            />
          </PublicField>

          <PublicField label="Kata Sandi" htmlFor="login-password" required>
            <PublicPasswordInput
              id="login-password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••••••"
              disabled={loading}
              required
            />
          </PublicField>

          <PublicSubmitButton
            disabled={loading}
            className="disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? "Memeriksa..." : "Masuk"}
          </PublicSubmitButton>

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
