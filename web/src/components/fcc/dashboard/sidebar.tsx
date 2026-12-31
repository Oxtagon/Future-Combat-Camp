"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  House,
  QrCode,
  Settings,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuthSession } from "@/components/fcc/auth/session-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { logoutAdmin } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

type SidebarItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type SidebarSection = {
  title: string;
  items: SidebarItem[];
};

const navSections: SidebarSection[] = [
  {
    title: "Menu",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: House,
      },
      {
        label: "Member",
        href: "/dashboard/member",
        icon: UserRound,
      },
      {
        label: "Kelas",
        href: "/dashboard/kelas",
        icon: CalendarDays,
      },
      {
        label: "Verifikasi",
        href: "/dashboard/verifikasi",
        icon: QrCode,
      },
      {
        label: "Keuangan",
        href: "/dashboard/keuangan",
        icon: Wallet,
      },
    ],
  },
];

const utilityItems: { label: string; icon: LucideIcon; href?: string }[] = [
  { label: "Pengaturan", icon: Settings, href: "/dashboard/pengaturan" },
  { label: "Notifikasi", icon: Bell },
];

function isItemActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname.startsWith(href);
}

function SidebarNavItem({ item }: { item: SidebarItem }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const active = isItemActive(pathname, item.href);
  const Icon = item.icon;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={item.label}
        isActive={active}
        className={cn(
          "h-9 gap-3 rounded-lg px-3 text-sm font-medium",
          active
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-muted-foreground",
        )}
        render={
          <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={() => {
              if (isMobile) setOpenMobile(false);
            }}
          />
        }
      >
        <Icon
          className={cn("size-4", active ? "text-primary" : undefined)}
        />
        <span>{item.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function SidebarBrand() {
  return (
    <SidebarMenu>
      <SidebarMenuItem className="flex items-center gap-2">
        <Link
          href="/dashboard"
          title="Future Combat Camp"
          className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-2 group-data-[collapsible=icon]:hidden"
        >
          <Image
            src="/icon.png"
            alt="Future Combat Camp"
            width={1536}
            height={1024}
            className="h-8 w-auto shrink-0 rounded object-contain"
          />
          <span className="truncate text-sm font-semibold">FCC Admin</span>
        </Link>
        <SidebarTrigger className="shrink-0" />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function SidebarAccount() {
  const router = useRouter();
  const { account } = useAuthSession();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<SidebarMenuButton className="h-11 gap-3" />}
      >
        <Avatar className="size-7 shrink-0 border border-border">
          <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
            {account?.initials ?? "AD"}
          </AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1 truncate text-left text-sm font-medium">
          {account?.name ?? "Admin FCC"}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-56"
        align="end"
        side="right"
        sideOffset={16}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {account?.role ? `Akun ${account.role}` : "Akun Admin"}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/dashboard/admin" />}>
          Profil
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/dashboard/pengaturan" />}>
          Pengaturan
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            void logoutAdmin().finally(() => {
              router.replace("/login/member");
              router.refresh();
            });
          }}
        >
          Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SidebarUtilityItem({
  item,
}: {
  item: { label: string; icon: LucideIcon; href?: string };
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const Icon = item.icon;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={item.label}
        className="h-9 gap-3 rounded-lg px-3 text-sm text-muted-foreground"
        render={
          item.href ? (
            <Link
              href={item.href}
              onClick={() => {
                if (isMobile) setOpenMobile(false);
              }}
            />
          ) : undefined
        }
      >
        <Icon className="size-4" />
        <span>{item.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function FccSidebar() {
  return (
    <Sidebar
      collapsible="icon"
      className="overflow-hidden border-r border-border/60"
    >
      <SidebarHeader className="p-3">
        <SidebarBrand />
      </SidebarHeader>

      <SidebarContent className="gap-4 p-3">
        {navSections.map((section) => (
          <SidebarGroup key={section.title} className="p-0">
            <SidebarGroupLabel className="h-8 px-1 text-sm">
              {section.title}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {section.items.map((item) => (
                  <SidebarNavItem key={item.href} item={item} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter className="gap-1 p-3">
        <SidebarMenu className="gap-1">
          {utilityItems.map((item) => (
            <SidebarUtilityItem key={item.label} item={item} />
          ))}
          <SidebarMenuItem>
            <SidebarAccount />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
