import { Skeleton } from "@/components/ui/skeleton";

const weekSlots = Array.from({ length: 8 }, (_, index) => index);
const summarySlots = Array.from({ length: 3 }, (_, index) => index);
const sessionSlots = Array.from({ length: 2 }, (_, index) => index);

export function UserHomeSkeleton() {
  return (
    <div
      data-user-skeleton
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex flex-1 flex-col"
    >
      <span className="sr-only">Memuat beranda...</span>

      <section aria-hidden="true" className="px-6 pb-3 pt-4">
        <div className="relative flex min-h-[46px] items-center justify-between gap-3 rounded-[1.75rem] border border-white/25 bg-white/10 px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_18px_40px_rgba(8,18,74,0.16)] backdrop-blur-sm backdrop-saturate-150">
          <div className="space-y-1.5">
            <Skeleton className="h-2 w-16 rounded-full bg-white/30" />
            <Skeleton className="h-4 w-24 rounded-full bg-white/40" />
          </div>

          <Skeleton className="absolute left-1/2 top-1/2 h-7 w-10 -translate-x-1/2 -translate-y-1/2 rounded-md bg-white/30" />

          <Skeleton className="ml-auto size-8 rounded-full bg-white/25" />
        </div>

        <div className="mt-5 flex min-h-[69px] justify-between px-2">
          {weekSlots.map((slot) => (
            <div key={slot} className="flex w-8 flex-col items-center gap-1.5">
              <Skeleton className="h-2.5 w-5 rounded-full bg-white/30" />
              <Skeleton className="size-9 rounded-full bg-white/25" />
              <Skeleton className="size-1.5 rounded-full bg-white/30" />
            </div>
          ))}
        </div>

        <div className="mt-3 min-h-[176px] rounded-[1.75rem] border border-white/25 bg-white/10 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_50px_rgba(8,18,74,0.18)] backdrop-blur-sm backdrop-saturate-150">
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="h-4 w-24 rounded-full bg-white/40" />
            <Skeleton className="h-5 w-[74px] rounded-full bg-white/20" />
          </div>

          <div className="mt-2.5 flex items-end gap-2.5">
            <Skeleton className="h-10 w-14 rounded-xl bg-white/40" />
            <Skeleton className="mb-1 h-4 w-24 rounded-full bg-white/25" />
          </div>

          <div className="mt-4 border-t border-white/25" />

          <div className="mt-3 grid grid-cols-3 divide-x divide-white/20 text-center">
            {summarySlots.map((slot) => (
              <div key={slot} className="flex flex-col items-center gap-1.5">
                <Skeleton className="h-6 w-8 rounded-md bg-white/40" />
                <Skeleton className="h-3 w-16 rounded-full bg-white/25" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-hidden="true"
        className="relative z-10 flex flex-1 flex-col rounded-t-[2.75rem] bg-white px-8 pb-[4.5rem] pt-4"
      >
        <div className="flex min-h-[28px] items-start justify-between gap-3">
          <Skeleton className="h-5 w-44 rounded-full bg-[#e6ebf5]" />
          <Skeleton className="mt-1 h-3 w-24 rounded-full bg-[#e6ebf5]" />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {sessionSlots.map((slot) => (
            <div
              key={slot}
              className="min-h-[60px] rounded-[1.25rem] border border-[#dce4f4] p-3"
            >
              <div className="flex items-center gap-2.5">
                <Skeleton className="size-[18px] shrink-0 rounded-md bg-[#e6ebf5]" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-14 rounded-full bg-[#e6ebf5]" />
                  <Skeleton className="h-3 w-24 rounded-full bg-[#e6ebf5]" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 min-h-[123px] rounded-[1.5rem] bg-[#f5f7ff] p-2.5">
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="h-4 w-40 rounded-full bg-[#e3e8f2]" />
            <Skeleton className="h-3 w-20 rounded-full bg-[#e3e8f2]" />
          </div>

          <Skeleton className="mt-3 h-12 w-full rounded-xl bg-[#e3e8f2]" />

          <div className="mt-2 flex items-center gap-2">
            <Skeleton className="size-3.5 rounded-full bg-[#e3e8f2]" />
            <Skeleton className="h-3 w-40 rounded-full bg-[#e3e8f2]" />
          </div>
        </div>

        <div className="mt-4 min-h-[76px] rounded-[1.5rem] border border-[#efd394] bg-[#fff5dc] p-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-40 rounded-full bg-[#efe2bf]" />
              <Skeleton className="h-3 w-48 rounded-full bg-[#efe2bf]" />
            </div>
            <Skeleton className="h-9 w-20 rounded-lg bg-[#efe2bf]" />
          </div>

          <Skeleton className="mt-2.5 h-1.5 w-full rounded-full bg-[#e9d7a1]" />
        </div>

        <Skeleton className="mt-3 h-12 w-full rounded-[1.5rem] bg-[#e6ebf5]" />
      </section>
    </div>
  );
}
