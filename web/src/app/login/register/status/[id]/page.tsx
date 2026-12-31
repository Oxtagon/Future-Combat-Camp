"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PublicPageShell } from "@/components/fcc/user/public-shell";
import { PublicFormPage } from "@/components/fcc/user/public-form";
import { RegistrationStepper } from "@/components/fcc/user/registration-stepper";

type RegistrationStatus = {
  id: string;
  name: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  registeredAt: string;
  class: { id: string; jenis: string };
};

const STATUS_LABEL: Record<RegistrationStatus["status"], string> = {
  PENDING: "Pending",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};

function RegistrationStatusContent() {
  const params = useParams<{ id: string }>();
  const [registration, setRegistration] = useState<RegistrationStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadRegistration() {
      try {
        const response = await fetch(
          `/api/public/registrations/${encodeURIComponent(params.id)}`,
          { cache: "no-store" },
        );
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(payload?.error ?? "Status pendaftaran gagal dimuat.");
        }
        if (active) {
          setRegistration(payload.data as RegistrationStatus);
          setError(null);
        }
      } catch (cause: unknown) {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Status pendaftaran gagal dimuat.",
          );
        }
      }
    }
    void loadRegistration();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadRegistration();
    }, 5000);
    const onFocus = () => {
      if (document.visibilityState === "visible") void loadRegistration();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [params.id]);

  return (
    <>
      <div className="rounded-[1.5rem] border border-white/50 bg-white/10 p-4 text-white backdrop-blur-md">
        {error ? <p className="text-center text-sm font-semibold">{error}</p> : null}
        {!error && !registration ? (
          <p className="text-center text-sm font-semibold">Memuat status...</p>
        ) : null}
        {registration ? (
          <div className="space-y-2 text-sm">
            <p className="text-center text-lg font-extrabold">{registration.name}</p>
            <p className="text-center text-white/80">Kelas {registration.class.jenis}</p>
            <p className="text-center text-white/70">
              Terdaftar {new Date(registration.registeredAt).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}
            </p>
            <RegistrationStepper status={registration.status} />
            <div className="flex justify-center pt-2">
              <span className="rounded-full bg-white px-4 py-1.5 text-sm font-extrabold text-[#13111b]">
                {STATUS_LABEL[registration.status]}
              </span>
            </div>
          </div>
        ) : null}
      </div>
      <p className="pt-4 text-center text-[13px] font-medium text-white/70">
        <Link href="/login" className="font-medium text-[#c9ba76] underline decoration-[#c9ba76]/80 underline-offset-2">
          Kembali ke Login
        </Link>
      </p>
    </>
  );
}

export default function RegistrationStatusPage() {
  return (
    <PublicPageShell>
      <PublicFormPage title="Status Pendaftaran" topClassName="mt-[62px]" backHref="/login/register">
        <Suspense
          fallback={
            <div className="rounded-[1.5rem] border border-white/50 bg-white/10 p-4 text-center text-sm font-semibold text-white backdrop-blur-md">
              Memuat status...
            </div>
          }
        >
          <RegistrationStatusContent />
        </Suspense>
      </PublicFormPage>
    </PublicPageShell>
  );
}
