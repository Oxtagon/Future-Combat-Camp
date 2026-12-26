"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronRight, Pencil, Save, X } from "lucide-react";
import { UserPageShell, UserTopBar, UserToast } from "@/components/fcc/user/user-shell";
import { UserProfileSkeleton } from "@/components/fcc/user/user-page-skeletons";
import { UserPageError } from "@/components/fcc/user/user-states";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { apiGet, apiPatchJson } from "@/lib/dashboard-client";
import { formatDateId } from "@/lib/date";
import { logoutMember } from "@/lib/auth/client";
import {
  apiDateOnly,
  categoryApi,
  categoryLabel,
  getActiveMembership,
  memberStatusView,
  remainingSessionCount,
  upcomingWeekdayLabels,
  type MemberProfile,
  type MemberScheduleResponse,
} from "@/lib/member";

type ProfileCategory = "Umum" | "Pelajar";

type ProfileForm = {
  name: string;
  birthDate: string;
  phone: string;
  email: string;
  category: ProfileCategory;
};

type ProfileData = {
  profile: MemberProfile;
  schedule: MemberScheduleResponse;
};

const profileInputClass =
  "h-12 w-full rounded-2xl border border-[#dfe7f5] bg-[#f8faff] px-4 text-sm font-semibold text-[#101633] outline-none transition-colors placeholder:font-medium placeholder:text-[#98a3b8] focus:border-[#2046e9] focus:bg-white disabled:cursor-wait disabled:opacity-65";

function profileToForm(profile: MemberProfile): ProfileForm {
  return {
    name: profile.name,
    birthDate: apiDateOnly(profile.birthDate),
    phone: profile.phone,
    email: profile.email,
    category: categoryLabel(profile.category),
  };
}

export default function UserProfilePage() {
  const router = useRouter();
  const [data, setData] = useState<ProfileData | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiGet<MemberProfile>("/api/member/me"),
      apiGet<MemberScheduleResponse>("/api/member/schedule"),
    ])
      .then(([profile, schedule]) => {
        if (cancelled) return;
        setData({ profile, schedule });
        setNow(new Date());
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat profil.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function retryLoad() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  if (loading) {
    return (
      <UserPageShell>
        <UserProfileSkeleton />
      </UserPageShell>
    );
  }

  if (error || !data || !now) {
    return (
      <UserPageShell>
        <UserPageError
          message={error ?? "Gagal memuat profil."}
          onRetry={retryLoad}
        />
      </UserPageShell>
    );
  }

  const { profile, schedule } = data;
  const activeMembership = getActiveMembership(profile, now);
  const statusView = memberStatusView(profile, activeMembership);
  const remainingSessions = activeMembership
    ? remainingSessionCount(
        schedule.sessions,
        profile.classId,
        activeMembership.endDate,
        now,
      )
    : null;
  const weekdayLabels = upcomingWeekdayLabels(
    schedule.sessions.filter((session) => session.classId === profile.classId),
    now,
  );
  const currentForm = profileToForm(profile);

  async function saveProfile(next: ProfileForm) {
    const updated = await apiPatchJson<MemberProfile>("/api/member/me", {
      name: next.name,
      birthDate: next.birthDate,
      phone: next.phone,
      category: categoryApi(next.category),
      email: next.email,
    });
    setData((current) =>
      current ? { ...current, profile: updated } : current,
    );
    setEditOpen(false);
    setNotice("Profil berhasil disimpan.");
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutMember();
    } finally {
      router.replace("/login/member");
      router.refresh();
    }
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
          {profile.name.trim().charAt(0).toUpperCase() || "?"}
        </div>

        <h2 className="mt-4 text-[1.75rem] font-extrabold tracking-tight">{profile.name}</h2>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full bg-white px-5 py-2 text-sm font-bold text-[#2046e9]">{profile.class.jenis}</span>
          <span
            className={
              statusView.active
                ? "flex items-center gap-1.5 rounded-full bg-[#bff4d4] px-5 py-2 text-sm font-bold text-[#176d3f]"
                : profile.status === "REJECTED"
                  ? "flex items-center gap-1.5 rounded-full bg-[#ffd9dd] px-5 py-2 text-sm font-bold text-[#9f1f2c]"
                  : "flex items-center gap-1.5 rounded-full bg-[#fff0c2] px-5 py-2 text-sm font-bold text-[#7a5b00]"
            }
          >
            <span
              className={
                statusView.active
                  ? "size-2 rounded-full bg-[#1d9557]"
                  : profile.status === "REJECTED"
                    ? "size-2 rounded-full bg-[#cf3b49]"
                    : "size-2 rounded-full bg-[#b8860b]"
              }
            />
            {statusView.label}
          </span>
        </div>
      </section>

      <section className="relative z-10 flex-1 rounded-t-[2.75rem] bg-white px-5 pb-28 pt-5 text-[#101633]">
        <div className="rounded-[1.75rem] border border-[#dfe7f5] p-4">
          <h3 className="text-base font-extrabold tracking-tight">Keanggotaan</h3>
          <dl className="mt-1.5 divide-y divide-[#edf1f8]">
            <ProfileRow label="Kelas" value={profile.class.jenis} />
            <ProfileRow
              label="Jadwal"
              value={
                weekdayLabels.length > 0
                  ? weekdayLabels.join(" · ")
                  : "Belum ada jadwal"
              }
            />
            <ProfileRow
              label="Berlaku sampai"
              value={
                activeMembership
                  ? formatDateId(apiDateOnly(activeMembership.endDate))
                  : "—"
              }
            />
            <ProfileRow
              label="Sisa sesi"
              value={
                remainingSessions !== null ? `${remainingSessions} sesi` : "—"
              }
            />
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
            <ProfileRow label="Kategori" value={categoryLabel(profile.category)} />
            <ProfileRow
              label="Tanggal lahir"
              value={formatDateId(apiDateOnly(profile.birthDate))}
            />
            <ProfileRow label="No. HP" value={profile.phone} />
            <ProfileRow label="Email" value={profile.email} />
          </dl>
        </div>

        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void handleLogout()}
          className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl border border-[#f1b9be] bg-white text-base font-bold text-[#b52835] transition-colors hover:bg-[#fff7f8] disabled:cursor-wait disabled:opacity-70"
        >
          {loggingOut ? "Keluar..." : "Keluar"}
        </button>
      </section>

      {editOpen ?
        <ProfileEditSheet
          onClose={() => setEditOpen(false)}
          profile={currentForm}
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
  onSave: (next: ProfileForm) => Promise<void>;
}) {
  const [draft, setDraft] = useState(profile);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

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

    setSaving(true);
    setError(null);
    try {
      await onSave(next);
    } catch (saveError) {
      setSaving(false);
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Gagal menyimpan profil.",
      );
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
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
              <SheetDescription className="mt-1 text-sm text-[#6d7994]">Ubah data diri dan kategori.</SheetDescription>
            </div>
            <SheetClose
              render={
                <button
                  type="button"
                  disabled={saving}
                  aria-label="Tutup edit profil"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9] transition-colors hover:bg-[#e2ebff] disabled:cursor-wait disabled:opacity-60"
                />
              }>
              <X className="size-5" />
            </SheetClose>
          </div>
        </SheetHeader>

        <form onSubmit={(event) => void submit(event)} noValidate className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1.5 block pl-1 text-xs font-bold text-[#6d7994]">Nama</span>
            <input
              value={draft.name}
              disabled={saving}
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
                disabled={saving}
                onChange={(event) => setDraft((current) => ({ ...current, birthDate: event.target.value }))}
                required
                className={profileInputClass}
              />
            </label>

            <label className="block min-w-0">
              <span className="mb-1.5 block pl-1 text-xs font-bold text-[#6d7994]">Kategori</span>
              <select
                value={draft.category}
                disabled={saving}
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
              disabled={saving}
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
              disabled={saving}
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
                  disabled={saving}
                  className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#eef3ff] text-sm font-bold text-[#2046e9] disabled:cursor-wait disabled:opacity-60"
                />
              }>
              Batal
            </SheetClose>
            <button
              type="submit"
              disabled={saving}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#2046e9] text-sm font-bold text-white shadow-[0_10px_24px_rgba(32,70,233,0.24)] disabled:cursor-wait disabled:opacity-65">
              <Save className="size-4" />
              {saving ? "Menyimpan..." : "Simpan"}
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
