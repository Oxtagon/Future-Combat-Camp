"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useAuthSession,
  type SessionAccount,
} from "@/components/fcc/auth/session-provider";
import { Badge, DashboardCard } from "./ui";
import {
  Field,
  Notice,
  PageBottomSpace,
  PageHeader,
  fieldClassName,
} from "./page-ui";

type NoticeState = { tone: "success" | "info" | "error"; message: string } | null;

export function FccSettingsPage() {
  const { account } = useAuthSession();
  return (
    <FccSettingsForm
      key={account?.id ?? "memuat-akun"}
      account={account}
    />
  );
}

function FccSettingsForm({ account }: { account: SessionAccount | null }) {
  const [profileNotice, setProfileNotice] = useState<NoticeState>(null);
  const [passwordNotice, setPasswordNotice] = useState<NoticeState>(null);

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileNotice({
      tone: "info",
      message: "Pengaturan profil dan kata sandi tidak tersedia (read-only).",
    });
  }

  function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordNotice({
      tone: "info",
      message: "Pengaturan profil dan kata sandi tidak tersedia (read-only).",
    });
  }

  const displayEmail = account?.email ?? account?.username ?? "—";

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader title="Pengaturan" subtitle="Profil akun admin" />

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-foreground/[0.05]">
              <UserRound className="size-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-medium">Profil admin</h3>
              <p className="text-xs text-muted-foreground">
                Nama dan email/username akun (dari sesi, read-only).
              </p>
            </div>
          </div>

          <form onSubmit={saveProfile} className="mt-5 grid gap-4">
            <Field label="Nama">
              <input
                defaultValue={account?.name ?? ""}
                disabled
                className={fieldClassName}
                autoComplete="name"
              />
            </Field>
            <Field label="Email / username">
              <input
                defaultValue={displayEmail}
                disabled
                className={fieldClassName}
                autoComplete="username"
              />
            </Field>

            {profileNotice ? (
              <Notice tone={profileNotice.tone}>{profileNotice.message}</Notice>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <Badge tone="dark">Role {account?.role ?? "Admin"}</Badge>
                <Badge tone="active">{account?.statusLabel ?? "Aktif"}</Badge>
              </div>
              <Button type="submit" disabled className="h-11 rounded-full px-5 text-sm font-medium opacity-50">
                Simpan profil
              </Button>
            </div>
          </form>
        </DashboardCard>

        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-foreground/[0.05]">
              <KeyRound className="size-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-medium">Ganti kata sandi</h3>
              <p className="text-xs text-muted-foreground">
                Tidak tersedia (read-only).
              </p>
            </div>
          </div>

          <form onSubmit={savePassword} className="mt-5 grid gap-4">
            <Field label="Kata sandi saat ini">
              <input
                type="password"
                disabled
                className={fieldClassName}
                autoComplete="current-password"
              />
            </Field>
            <Field label="Kata sandi baru">
              <input
                type="password"
                disabled
                className={fieldClassName}
                autoComplete="new-password"
              />
            </Field>
            <Field label="Konfirmasi kata sandi baru">
              <input
                type="password"
                disabled
                className={fieldClassName}
                autoComplete="new-password"
              />
            </Field>

            {passwordNotice ? (
              <Notice tone={passwordNotice.tone}>{passwordNotice.message}</Notice>
            ) : null}

            <div className="flex justify-end">
              <Button type="submit" disabled className="h-11 rounded-full px-5 text-sm font-medium opacity-50">
                Simpan kata sandi
              </Button>
            </div>
          </form>
        </DashboardCard>
      </div>

      <PageBottomSpace />
    </section>
  );
}
