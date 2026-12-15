"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, Save, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminProfile } from "@/lib/data/admin";
import { Badge, DashboardCard } from "./ui";
import {
  Field,
  Notice,
  PageBottomSpace,
  PageHeader,
  fieldClassName,
} from "./page-ui";

type NoticeState = { tone: "success" | "error"; message: string } | null;

export function FccSettingsPage() {
  const [name, setName] = useState<string>(adminProfile.name);
  const [email, setEmail] = useState<string>(adminProfile.email);
  const [profileNotice, setProfileNotice] = useState<NoticeState>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordNotice, setPasswordNotice] = useState<NoticeState>(null);

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !email.trim()) {
      setProfileNotice({
        tone: "error",
        message: "Nama dan email/username wajib diisi.",
      });
      return;
    }

    setProfileNotice({
      tone: "success",
      message: "Profil disimpan sebagai data contoh.",
    });
  }

  function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordNotice({
        tone: "error",
        message: "Lengkapi semua kolom kata sandi.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordNotice({
        tone: "error",
        message: "Konfirmasi kata sandi belum sama dengan kata sandi baru.",
      });
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordNotice({
      tone: "success",
      message:
        "Kata sandi contoh diperbarui. Autentikasi asli dibuat pada Fase 6.",
    });
  }

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader
        title="Pengaturan"
        subtitle="Profil admin dan kata sandi · data contoh"
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-foreground/[0.05]">
              <UserRound className="size-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-medium">Profil admin</h3>
              <p className="text-xs text-muted-foreground">
                Nama dan email/username akun.
              </p>
            </div>
          </div>

          <form onSubmit={saveProfile} className="mt-5 grid gap-4">
            <Field label="Nama">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={fieldClassName}
                autoComplete="name"
              />
            </Field>
            <Field label="Email / username">
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={fieldClassName}
                autoComplete="username"
              />
            </Field>

            {profileNotice ? (
              <Notice tone={profileNotice.tone}>
                {profileNotice.message}
              </Notice>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge tone="dark">Role {adminProfile.role}</Badge>
              <Button
                type="submit"
                className="h-11 rounded-full px-5 text-sm font-medium"
              >
                <Save className="size-4" />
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
                Hanya tampilan; kata sandi tidak disimpan.
              </p>
            </div>
          </div>

          <form onSubmit={savePassword} className="mt-5 grid gap-4">
            <Field label="Kata sandi saat ini">
              <input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className={fieldClassName}
                autoComplete="current-password"
              />
            </Field>
            <Field label="Kata sandi baru">
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className={fieldClassName}
                autoComplete="new-password"
              />
            </Field>
            <Field label="Konfirmasi kata sandi baru">
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className={fieldClassName}
                autoComplete="new-password"
              />
            </Field>

            {passwordNotice ? (
              <Notice tone={passwordNotice.tone}>
                {passwordNotice.message}
              </Notice>
            ) : null}

            <div className="flex justify-end">
              <Button
                type="submit"
                className="h-11 rounded-full px-5 text-sm font-medium"
              >
                <Save className="size-4" />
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
