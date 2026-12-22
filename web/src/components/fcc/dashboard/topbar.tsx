"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarDays,
  Download,
  House,
  QrCode,
  Settings,
  UserRound,
  Wallet,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuthSession } from "@/components/fcc/auth/session-provider";
import { cn } from "@/lib/utils";
import { ExpandableTabs, type TabItem } from "./expandable-tabs";

const primaryNavigation = [
  { title: "Dashboard", icon: House, href: "/dashboard" },
  { title: "Member", icon: UserRound, href: "/dashboard/member" },
  { title: "Kelas", icon: CalendarDays, href: "/dashboard/kelas" },
  { title: "Verifikasi", icon: QrCode, href: "/dashboard/verifikasi" },
  { title: "Keuangan", icon: Wallet, href: "/dashboard/keuangan" },
];

const utilityNavigation: TabItem[] = [
  { title: "Pengaturan", icon: Settings, href: "/dashboard/pengaturan" },
  { title: "Notifikasi", icon: Bell },
  {
    title: "Unduh laporan",
    icon: Download,
    disabled: true,
    hint: "Unduh laporan (menunggu keputusan QD1)",
  },
];

function NavAccount() {
  const { account } = useAuthSession();

  return (
    <Link
      href="/dashboard/admin"
      aria-label="Profil admin"
      title={account ? `Profil ${account.name}` : "Profil admin"}
      className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <Avatar className="size-9 border border-border">
        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
          {account?.initials ?? "AD"}
        </AvatarFallback>
      </Avatar>
    </Link>
  );
}

function BrandMark() {
  return (
    <div className="flex h-11 shrink-0 items-center md:hidden" title="Future Combat Camp">
      <Image
        src="/icon.png"
        alt="Future Combat Camp"
        width={1536}
        height={1024}
        priority
        className="h-11 w-auto rounded-md object-contain"
      />
    </div>
  );
}

export function FccTopbar({
  title = "Dashboard",
}: {
  title?: string;
}) {
  const pathname = usePathname();

  return (
    <>
      <h1 className="sr-only">{title}</h1>

      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-card px-4 py-3 md:hidden md:px-8">
        <BrandMark />

        <nav aria-label="Navigasi utilitas" className="ml-auto min-w-0">
          <ExpandableTabs
            tabs={utilityNavigation}
            trailing={<NavAccount />}
            defaultSelected={null}
            expandLabels={false}
            className="w-fit max-w-full rounded-none border-0 bg-transparent p-0 shadow-none"
          />
        </nav>
      </header>

      <header className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center md:hidden">
        <nav
          aria-label="Navigasi utama"
          className="pointer-events-auto flex w-[calc(100%-2rem)] max-w-[360px] items-center justify-between rounded-[1.6rem] bg-card p-1 shadow-[0_14px_30px_rgba(46,103,255,0.16)]"
        >
          {primaryNavigation.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center justify-center gap-0 rounded-[1.35rem] py-0.5 text-[10px] font-semibold transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-[0_6px_16px_rgba(46,103,255,0.28)]"
                      : "text-current",
                  )}
                >
                  <Icon className="size-4" strokeWidth={active ? 2.2 : 2} />
                </span>
                <span className="max-w-full truncate">{tab.title}</span>
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
