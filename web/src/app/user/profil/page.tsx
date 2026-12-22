"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronRight, Pencil, Save, X } from "lucide-react";
import { UserPageShell, UserTopBar, UserToast } from "@/components/fcc/user/user-shell";
import { UserProfileSkeleton } from "@/components/fcc/user/user-page-skeletons";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useUserPageLoading } from "@/hooks/use-user-page-loading";
import { formatDateId, parseDisplayDateId, toIsoDate } from "@/lib/date";
import { logoutMember } from "@/lib/auth/client";
import { userMember } from "@/lib/data/user";

type ProfileCategory = "Umum" | "Pelajar";

type ProfileForm = {
  name: string;
  birthDate: string;
  phone: string;
  email: string;
  category: ProfileCategory;
};

function toBirthDateIso(value: string) {
  const date = parseDisplayDateId(value);
  return date ? toIsoDate(date) : "";
}

const initialProfile: ProfileForm = {
  name: userMember.name,
  birthDate: toBirthDateIso(userMember.birthDate),
  phone: userMember.phone,
  email: userMember.email,
  category: userMember.category === "Pelajar" ? "Pelajar" : "Umum",
};

const profileInputClass =
  "h-12 w-full rounded-2xl border border-[#dfe7f5] bg-[#f8faff] px-4 text-sm font-semibold text-[#101633] outline-none transition-colors placeholder:font-medium placeholder:text-[#98a3b8] focus:border-[#2046e9] focus:bg-white";

export default function UserProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileForm>(initialProfile);
  const [editOpen, setEditOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const isLoading = useUserPageLoading();

  if (isLoading) {
    return (
      <UserPageShell>
        <UserProfileSkeleton />
      </UserPageShell>
    );
  }

  function saveProfile(next: ProfileForm) {
    setProfile(next);
    setEditOpen(false);
    setNotice("Profil disimpan sebagai data contoh.");
  }

  return (
    <UserPageShell>
      <UserTopBar
        title="Profil"
        right={
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label="Edit profil"
            title="Edit profil"
            className="flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20">
            <Pencil className="size-5" />
          </button>
        }
      />

      <section className="flex flex-col items-center px-4 pb-7 text-white">
        <div className="flex size-24 items-center justify-center rounded-full bg-white text-4xl font-extrabold text-[#2046e9] shadow-[0_18px_40px_rgba(8,18,74,0.2)]">
          {profile.name.trim().charAt(0).toUpperCase() || userMember.initial}
        </div>

        <h2 className="mt-4 text-[1.75rem] font-extrabold tracking-tight">{profile.name}</h2>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full bg-white px-5 py-2 text-sm font-bold text-[#2046e9]">{userMember.className}</span>
          <span className="flex items-center gap-1.5 rounded-full bg-[#bff4d4] px-5 py-2 text-sm font-bold text-[#176d3f]">
            <span className="size-2 rounded-full bg-[#1d9557]" />
            {userMember.status}
          </span>
        </div>
      </section>

      <section className="relative z-10 flex-1 rounded-t-[2.75rem] bg-white px-5 pb-28 pt-5 text-[#101633]">
        <div className="rounded-[1.75rem] border border-[#dfe7f5] p-4">
          <h3 className="text-base font-extrabold tracking-tight">Keanggotaan</h3>
          <dl className="mt-1.5 divide-y divide-[#edf1f8]">
            <ProfileRow label="Kelas" value={userMember.className} />
            <ProfileRow label="Jadwal" value={userMember.scheduleLabel} />
            <ProfileRow label="Berlaku sampai" value={userMember.membershipEnds} />
            <ProfileRow label="Sisa pertemuan" value={`${userMember.remainingSessions} dari ${userMember.totalSessions}`} />
          </dl>

          <Link href="/user/materi" className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-[#f5f7ff] px-3 py-2.5 text-[13px] font-bold text-[#2046e9] transition-colors hover:bg-[#eef3ff]">
            <span className="flex items-center gap-2">
              <BookOpen className="size-4" />
              Materi latihan
            </span>
            <ChevronRight className="size-4" />
          </Link>
        </div>

        <div className="mt-3.5 rounded-[1.75rem] border border-[#dfe7f5] p-4">
          <h3 className="text-base font-extrabold tracking-tight">Data diri</h3>
          <dl className="mt-1.5 divide-y divide-[#edf1f8]">
            <ProfileRow label="Nama" value={profile.name} />
            <ProfileRow label="Kategori" value={profile.category} />
            <ProfileRow label="Tanggal lahir" value={profile.birthDate ? formatDateId(profile.birthDate) : userMember.birthDate} />
            <ProfileRow label="No. HP" value={profile.phone} />
            <ProfileRow label="Email" value={profile.email} />
          </dl>
        </div>

        <button
          type="button"
          disabled={loggingOut}
          onClick={() => {
            setLoggingOut(true);
            void logoutMember().finally(() => {
              router.replace("/login/member");
              router.refresh();
            });
          }}
          className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl border border-[#f1b9be] bg-white text-base font-bold text-[#b52835] transition-colors hover:bg-[#fff7f8] disabled:cursor-wait disabled:opacity-70"
        >
          {loggingOut ? "Keluar..." : "Keluar"}
        </button>
      </section>

      {editOpen ?
        <ProfileEditSheet
          onClose={() => setEditOpen(false)}
          profile={profile}
          onSave={saveProfile}
        />
      : null}

      <UserToast message={notice} onClose={() => setNotice(null)} />
    </UserPageShell>
  );
}

function ProfileEditSheet({
  onClose,
  profile,
  onSave,
}: {
  onClose: () => void;
  profile: ProfileForm;
  onSave: (next: ProfileForm) => void;
}) {
  const [draft, setDraft] = useState(profile);
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: ProfileForm = {
      ...draft,
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
    };
    if (!next.name || !next.phone || !next.email || !next.birthDate) {
      setError("Nama, tanggal lahir, No. HP, dan email wajib diisi.");
      return;
    }
    onSave(next);
  }

  return (
    <Sheet
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        data-lenis-prevent=""
        className="mx-auto max-h-[calc(100svh-1rem)] max-w-[480px] overflow-y-auto overscroll-contain rounded-t-[2.5rem] border-0 bg-white px-5 pb-8 pt-4 text-[#101633] shadow-[0_-20px_60px_rgba(8,18,74,0.24)]">
        <SheetHeader className="gap-0 p-0">
          <div className="mx-auto h-1.5 w-12 rounded-full bg-[#c8d4e8]" />
          <div className="mt-4 flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="text-xl font-extrabold tracking-tight text-[#101633]">Edit profil</SheetTitle>
              <SheetDescription className="mt-1 text-sm text-[#6d7994]">Ubah data diri dan kategori (data contoh).</SheetDescription>
            </div>
            <SheetClose
              render={
                <button
                  type="button"
                  aria-label="Tutup edit profil"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9] transition-colors hover:bg-[#e2ebff]"
                />
              }>
              <X className="size-5" />
            </SheetClose>
          </div>
        </SheetHeader>

        <form onSubmit={submit} noValidate className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1.5 block pl-1 text-xs font-bold text-[#6d7994]">Nama</span>
            <input
              value={draft.name}
              onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
              autoComplete="name"
              required
              className={profileInputClass}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block min-w-0">
              <span className="mb-1.5 block pl-1 text-xs font-bold text-[#6d7994]">Tanggal lahir</span>
              <input
                type="date"
                value={draft.birthDate}
                onChange={(event) => setDraft((current) => ({ ...current, birthDate: event.target.value }))}
                required
                className={profileInputClass}
              />
            </label>

            <label className="block min-w-0">
              <span className="mb-1.5 block pl-1 text-xs font-bold text-[#6d7994]">Kategori</span>
              <select
                value={draft.category}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    category: event.target.value === "Pelajar" ? "Pelajar" : "Umum",
                  }))
                }
                required
                className={profileInputClass}>
                <option value="Umum">Umum</option>
                <option value="Pelajar">Pelajar</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block pl-1 text-xs font-bold text-[#6d7994]">No. HP</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={draft.phone}
              onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))}
              required
              className={profileInputClass}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block pl-1 text-xs font-bold text-[#6d7994]">Email</span>
            <input
              type="email"
              autoComplete="email"
              value={draft.email}
              onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
              required
              className={profileInputClass}
            />
          </label>

          {error ? (
            <p role="alert" className="rounded-2xl border border-[#f1b9be] bg-[#fff7f8] px-4 py-3 text-sm font-medium text-[#b52835]">
              {error}
            </p>
          ) : null}

          <div className="mt-4 flex gap-2.5">
            <SheetClose
              render={
                <button
                  type="button"
                  className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#eef3ff] text-sm font-bold text-[#2046e9]"
                />
              }>
              Batal
            </SheetClose>
            <button
              type="submit"
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#2046e9] text-sm font-bold text-white shadow-[0_10px_24px_rgba(32,70,233,0.24)]">
              <Save className="size-4" />
              Simpan
            </button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-sm font-medium text-[#6d7994]">{label}</dt>
      <dd className="text-right text-sm font-bold text-[#101633]">{value}</dd>
    </div>
  );
}
