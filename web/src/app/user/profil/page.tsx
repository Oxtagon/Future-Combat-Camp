"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, Pencil } from "lucide-react";
import { UserPageShell, UserTopBar, UserToast } from "@/components/fcc/user/user-shell";
import { UserProfileSkeleton } from "@/components/fcc/user/user-page-skeletons";
import { useUserPageLoading } from "@/hooks/use-user-page-loading";
import { userMember } from "@/lib/data/user";

export default function UserProfilePage() {
  const [notice, setNotice] = useState<string | null>(null);
  const isLoading = useUserPageLoading();

  if (isLoading) {
    return (
      <UserPageShell>
        <UserProfileSkeleton />
      </UserPageShell>
    );
  }

  return (
    <UserPageShell>
      <UserTopBar
        title="Profil"
        right={
          <button
            type="button"
            onClick={() => setNotice("Form edit profil akan ditambahkan berikutnya.")}
            aria-label="Edit profil"
            title="Edit profil"
            className="flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20">
            <Pencil className="size-5" />
          </button>
        }
      />

      <section className="flex flex-col items-center px-4 pb-7 text-white">
        <div className="flex size-24 items-center justify-center rounded-full bg-white text-4xl font-extrabold text-[#2046e9] shadow-[0_18px_40px_rgba(8,18,74,0.2)]">{userMember.initial}</div>

        <h2 className="mt-4 text-[1.75rem] font-extrabold tracking-tight">{userMember.name}</h2>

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
            <ProfileRow label="Nama" value={userMember.name} />
            <ProfileRow label="Tanggal lahir" value={userMember.birthDate} />
            <ProfileRow label="No. HP" value={userMember.phone} />
            <ProfileRow label="Email" value={userMember.email} />
          </dl>
        </div>

        <Link
          href="/user/perpanjang"
          className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl bg-[#2046e9] text-base font-bold text-white shadow-[0_12px_26px_rgba(32,70,233,0.28)] transition-transform active:translate-y-px">
          Perpanjang member
        </Link>

        <Link
          href="/user/private-training"
          className="mt-3 flex h-14 w-full items-center justify-center rounded-2xl border border-[#c9d7fb] bg-[#f5f7ff] text-base font-bold text-[#2046e9] transition-colors hover:bg-[#eef3ff]">
          Ajukan Private Training
        </Link>

        <Link href="/login" className="mt-3 flex h-14 w-full items-center justify-center rounded-2xl border border-[#f1b9be] bg-white text-base font-bold text-[#b52835] transition-colors hover:bg-[#fff7f8]">
          Keluar
        </Link>
      </section>

      <UserToast message={notice} onClose={() => setNotice(null)} />
    </UserPageShell>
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
