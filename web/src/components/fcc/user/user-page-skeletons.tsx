import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const twoSlots = Array.from({ length: 2 }, (_, index) => index);
const threeSlots = Array.from({ length: 3 }, (_, index) => index);
const fourSlots = Array.from({ length: 4 }, (_, index) => index);
const weekSlots = Array.from({ length: 7 }, (_, index) => index);
const calendarSlots = Array.from({ length: 35 }, (_, index) => index);

function UserSkeletonFrame({
  label,
  titleWidth,
  showAction = false,
  children,
}: {
  label: string;
  titleWidth: string;
  showAction?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      data-user-skeleton
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex flex-1 flex-col"
    >
      <span className="sr-only">{label}</span>

      <header className="relative flex min-h-[68px] shrink-0 items-center justify-center px-4 pb-4 pt-6">
        <Skeleton className={cn("h-5 rounded-full bg-white/40", titleWidth)} />
        {showAction ? <Skeleton className="absolute right-4 top-6 size-11 rounded-full bg-white/25" /> : null}
      </header>

      {children}
    </div>
  );
}

function CalendarSkeleton({
  legendPosition = "top",
  showMonthNav = false,
}: {
  legendPosition?: "top" | "bottom";
  showMonthNav?: boolean;
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-2.5 w-24 rounded-full bg-[#e6ebf5]" />
          <Skeleton className="h-6 w-36 rounded-full bg-[#e6ebf5]" />
        </div>
        {legendPosition === "top" ? (
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-3 w-12 rounded-full bg-[#e6ebf5]" />
            <Skeleton className="h-3 w-16 rounded-full bg-[#e6ebf5]" />
          </div>
        ) : null}
        {showMonthNav ? (
          <div className="flex gap-1 pt-1">
            <Skeleton className="size-7 rounded-full bg-[#e6ebf5]" />
            <Skeleton className="size-7 rounded-full bg-[#e6ebf5]" />
          </div>
        ) : null}
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {weekSlots.map((slot) => (
          <Skeleton key={slot} className="h-7 rounded-full bg-[#e6ebf5]" />
        ))}
      </div>

      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {calendarSlots.map((slot) => (
          <Skeleton key={slot} className="aspect-square rounded-xl bg-[#eef2fa]" />
        ))}
      </div>

      {legendPosition === "bottom" ? (
        <div className="mt-4 flex justify-center gap-4">
          {threeSlots.map((slot) => (
            <Skeleton key={slot} className="h-3 w-16 rounded-full bg-[#e6ebf5]" />
          ))}
        </div>
      ) : null}
    </>
  );
}

export function UserScheduleSkeleton() {
  return (
    <UserSkeletonFrame label="Memuat jadwal..." titleWidth="w-20">
      <section aria-hidden="true" className="px-4 pb-9 pt-1">
        <div className="min-h-[151px] rounded-[2rem] border border-white/20 bg-white/10 p-5 shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
          <Skeleton className="h-3 w-24 rounded-full bg-white/30" />
          <div className="mt-2 flex items-end justify-between gap-3">
            <Skeleton className="h-7 w-32 rounded-full bg-white/40" />
            <Skeleton className="h-4 w-24 rounded-full bg-white/25" />
          </div>
          <div className="mt-4 border-t border-white/20" />
          <div className="mt-3 grid grid-cols-2 gap-4">
            {twoSlots.map((slot) => (
              <div key={slot}>
                <Skeleton className="h-3 w-12 rounded-full bg-white/30" />
                <Skeleton className="mt-1.5 h-6 w-28 rounded-full bg-white/40" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-hidden="true"
        className="relative z-10 flex flex-1 flex-col rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6"
      >
        <CalendarSkeleton />

        <Skeleton className="mt-7 h-10 w-full rounded-xl bg-[#e6ebf5]" />
      </section>
    </UserSkeletonFrame>
  );
}

export function UserMaterialSkeleton() {
  return (
    <UserSkeletonFrame label="Memuat materi..." titleWidth="w-24">
      <section aria-hidden="true" className="px-4 pb-9 pt-1">
        <div className="min-h-[108px] rounded-[2rem] border border-white/20 bg-white/10 p-5 shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
          <Skeleton className="h-3 w-32 rounded-full bg-white/30" />
          <Skeleton className="mt-2 h-7 w-28 rounded-full bg-white/40" />
          <Skeleton className="mt-2 h-4 w-48 rounded-full bg-white/25" />
        </div>
      </section>

      <section
        aria-hidden="true"
        className="relative z-10 flex flex-1 flex-col rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6"
      >
        <div className="flex flex-wrap gap-2">
          {twoSlots.map((slot) => (
            <Skeleton key={slot} className="h-10 w-24 rounded-full bg-[#e6ebf5]" />
          ))}
        </div>

        <div className="mt-6 space-y-7">
          {twoSlots.map((week) => (
            <div key={week}>
              <Skeleton className="h-2.5 w-20 rounded-full bg-[#e6ebf5]" />
              <Skeleton className="mt-2 h-5 w-40 rounded-full bg-[#e6ebf5]" />

              <div className="mt-3 space-y-3">
                {twoSlots.map((lesson) => (
                  <div
                    key={lesson}
                    className="flex items-center gap-3 rounded-[1.4rem] border border-[#dfe7f5] px-3 py-3.5"
                  >
                    <Skeleton className="size-11 shrink-0 rounded-xl bg-[#e6ebf5]" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-full rounded-full bg-[#e6ebf5]" />
                      <Skeleton className="h-4 w-3/4 rounded-full bg-[#e6ebf5]" />
                    </div>
                    <Skeleton className="size-4 shrink-0 rounded-full bg-[#e6ebf5]" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </UserSkeletonFrame>
  );
}

export function UserHistorySkeleton() {
  return (
    <UserSkeletonFrame label="Memuat riwayat absensi..." titleWidth="w-40">
      <section aria-hidden="true" className="px-4 pb-9 pt-1">
        <div className="min-h-[100px] rounded-[2rem] border border-white/20 bg-white/10 px-2 py-5 shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
          <div className="grid grid-cols-3 divide-x divide-white/20 text-center">
            {threeSlots.map((slot) => (
              <div key={slot} className="flex flex-col items-center gap-2">
                <Skeleton className="h-9 w-10 rounded-lg bg-white/40" />
                <Skeleton className="h-3 w-16 rounded-full bg-white/25" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-hidden="true"
        className="relative z-10 flex flex-1 flex-col rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6"
      >
        <div className="flex flex-wrap gap-2">
          {threeSlots.map((slot) => (
            <Skeleton key={slot} className="h-10 w-20 rounded-full bg-[#e6ebf5]" />
          ))}
        </div>

        <div className="mt-5">
          <CalendarSkeleton legendPosition="bottom" showMonthNav />
        </div>
      </section>
    </UserSkeletonFrame>
  );
}

export function UserProfileSkeleton() {
  return (
    <UserSkeletonFrame label="Memuat profil..." titleWidth="w-20" showAction>
      <section aria-hidden="true" className="flex flex-col items-center px-4 pb-7">
        <Skeleton className="size-24 rounded-full bg-white/30" />
        <Skeleton className="mt-4 h-7 w-32 rounded-full bg-white/40" />
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Skeleton className="h-9 w-24 rounded-full bg-white/25" />
          <Skeleton className="h-9 w-32 rounded-full bg-white/25" />
        </div>
      </section>

      <section
        aria-hidden="true"
        className="relative z-10 flex flex-1 flex-col rounded-t-[2.75rem] bg-white px-5 pb-28 pt-5"
      >
        <div className="rounded-[1.75rem] border border-[#dfe7f5] p-4">
          <Skeleton className="h-5 w-32 rounded-full bg-[#e6ebf5]" />
          <div className="mt-1.5 divide-y divide-[#edf1f8]">
            {fourSlots.map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 py-3">
                <Skeleton className="h-4 w-16 rounded-full bg-[#e6ebf5]" />
                <Skeleton className="h-4 w-24 rounded-full bg-[#e6ebf5]" />
              </div>
            ))}
          </div>
          <div className="mt-2.5 rounded-xl bg-[#f5f7ff] px-3 py-2.5">
            <Skeleton className="h-4 w-32 rounded-full bg-[#e6ebf5]" />
          </div>
        </div>

        <div className="mt-3.5 rounded-[1.75rem] border border-[#dfe7f5] p-4">
          <Skeleton className="h-5 w-24 rounded-full bg-[#e6ebf5]" />
          <div className="mt-1.5 divide-y divide-[#edf1f8]">
            {threeSlots.map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 py-3">
                <Skeleton className="h-4 w-16 rounded-full bg-[#e6ebf5]" />
                <Skeleton className="h-4 w-28 rounded-full bg-[#e6ebf5]" />
              </div>
            ))}
          </div>
        </div>

        <Skeleton className="mt-5 h-14 w-full rounded-2xl bg-[#e6ebf5]" />
        <Skeleton className="mt-3 h-14 w-full rounded-2xl bg-[#e6ebf5]" />
      </section>
    </UserSkeletonFrame>
  );
}

export function UserRenewalSkeleton() {
  return (
    <UserSkeletonFrame label="Memuat perpanjangan member..." titleWidth="w-44">
      <section aria-hidden="true" className="px-4 pb-9 pt-1">
        <div className="min-h-[130px] rounded-[2rem] border border-white/20 bg-white/10 p-5 shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
          <Skeleton className="h-3 w-28 rounded-full bg-white/30" />
          <Skeleton className="mt-2 h-7 w-56 max-w-full rounded-full bg-white/40" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-24 rounded-full bg-white/25" />
            <Skeleton className="h-8 w-24 rounded-full bg-white/25" />
          </div>
        </div>
      </section>

      <section
        aria-hidden="true"
        className="relative z-10 flex flex-1 flex-col rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6"
      >
        <Skeleton className="h-6 w-24 rounded-full bg-[#e6ebf5]" />

        <div className="mt-4 space-y-3">
          {threeSlots.map((option) => (
            <div
              key={option}
              className="flex items-center justify-between gap-3 rounded-[1.4rem] border border-[#dfe7f5] p-4"
            >
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-24 rounded-full bg-[#e6ebf5]" />
                <Skeleton className="h-3 w-40 rounded-full bg-[#e6ebf5]" />
              </div>
              <Skeleton className="h-4 w-16 shrink-0 rounded-full bg-[#e6ebf5]" />
            </div>
          ))}
        </div>

        <Skeleton className="mt-6 h-6 w-16 rounded-full bg-[#e6ebf5]" />

        <div className="mt-3 grid grid-cols-2 gap-3">
          {twoSlots.map((option) => (
            <div key={option} className="rounded-[1.4rem] border border-[#dfe7f5] p-4">
              <Skeleton className="mx-auto h-4 w-16 rounded-full bg-[#e6ebf5]" />
              <Skeleton className="mx-auto mt-2 h-3 w-24 rounded-full bg-[#e6ebf5]" />
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#edf1f8] pt-5">
          <Skeleton className="h-4 w-12 rounded-full bg-[#e6ebf5]" />
          <Skeleton className="h-5 w-24 rounded-full bg-[#e6ebf5]" />
        </div>

        <Skeleton className="mt-5 h-14 w-full rounded-2xl bg-[#e6ebf5]" />
      </section>
    </UserSkeletonFrame>
  );
}
