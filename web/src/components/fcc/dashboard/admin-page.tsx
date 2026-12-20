"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, LogOut, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logoutAdmin } from "@/lib/auth/client";
import { adminProfile } from "@/lib/data/admin";
import { AvatarInitials, Badge, DashboardCard } from "./ui";
import { PageBottomSpace, PageHeader } from "./page-ui";

const profileRows = [
  { label: "Email / username", value: adminProfile.email, icon: Mail },
  { label: "Role", value: adminProfile.role, icon: ShieldCheck },
];

export function FccAdminPage() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader
        title="Admin"
        subtitle="Profil akun admin · data contoh"
      />

      <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <AvatarInitials
            initials={adminProfile.initials}
            className="size-16 text-lg"
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-2xl font-medium tracking-tight">
              {adminProfile.name}
            </h3>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {adminProfile.email}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="dark">{adminProfile.role}</Badge>
            <Badge tone="active">{adminProfile.status}</Badge>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          {profileRows.map((row) => {
            const Icon = row.icon;

            return (
              <div
                key={row.label}
                className="flex min-w-0 items-center gap-3 rounded-2xl bg-foreground/[0.04] px-4 py-3"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{row.label}</dt>
                  <dd className="truncate text-sm font-medium">{row.value}</dd>
                </div>
              </div>
            );
          })}
        </dl>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/dashboard/pengaturan"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Buka pengaturan
            <ArrowRight className="size-4" />
          </Link>
          <Button
            type="button"
            variant="outline"
            disabled={loggingOut}
            className="h-12 rounded-full border-border bg-card px-5 text-sm font-medium"
            onClick={() => {
              setLoggingOut(true);
              void logoutAdmin().finally(() => {
                router.replace("/login/member");
                router.refresh();
              });
            }}
          >
            <LogOut className="size-4" />
            {loggingOut ? "Keluar..." : "Keluar"}
          </Button>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Sesi login Admin aktif lewat environment. Data profil masih contoh
          sampai integrasi database Fase 6.
        </p>
      </DashboardCard>

      <PageBottomSpace />
    </section>
  );
}
