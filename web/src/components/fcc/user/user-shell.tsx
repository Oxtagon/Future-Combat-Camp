"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, History, Home, UserRound, type LucideIcon } from "lucide-react";
import gsap from "gsap";
import Heatwave from "@/components/Heatwave";
import { LiquidNotification } from "@/components/ui/liquid-glass-notification";
import { cn } from "@/lib/utils";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function measureIndicator(nav: HTMLElement, icon: HTMLElement) {
  const navRect = nav.getBoundingClientRect();
  const iconRect = icon.getBoundingClientRect();
  return {
    x: iconRect.left - navRect.left,
    y: iconRect.top - navRect.top,
    width: iconRect.width,
    height: iconRect.height,
  };
}

const userNavigation: {
  label: string;
  href: string;
  icon: LucideIcon;
}[] = [
  { label: "Beranda", href: "/user", icon: Home },
  { label: "Jadwal", href: "/user/jadwal", icon: CalendarDays },
  { label: "Riwayat", href: "/user/riwayat", icon: History },
  { label: "Profil", href: "/user/profil", icon: UserRound },
];

export function UserPageShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="min-h-svh bg-white">
      <div className={cn("relative mx-auto flex min-h-svh w-full max-w-[480px] flex-col overflow-x-hidden bg-black", className)}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <Heatwave
            className="h-full w-full"
            fallbackSrc="/brand/heatwave-fallback.webp"
            colors={["#4a3a9c", "#8eb2ea", "#6e8c3c", "#d6f2ef", "#f2d48c"]}
            source="bottom"
            heat={0.8}
            fill={0.35}
            haze={0.2}
            grain={0.18}
            speed={0.65}
            opacity={0.95}
            mouseInteraction={false}
            clickWave={false}
          />
        </div>
        <div data-user-content className="relative z-10 flex min-h-svh flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}

export function UserTopBar({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <header className="relative flex shrink-0 items-center justify-center px-4 pb-4 pt-6 text-white">
      <h1 className="text-xl font-bold tracking-tight">{title}</h1>
      {right ?
        <div className="absolute right-4 top-6">{right}</div>
      : null}
    </header>
  );
}

export function UserBottomNav() {
  const pathname = usePathname();
  const isProfileDetail =
    pathname === "/user/materi" ||
    pathname === "/user/perpanjang" ||
    pathname === "/user/private-training";
  const activeHref =
    userNavigation.find((item) =>
      item.href === "/user"
        ? pathname === "/user"
        : pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.href === "/user/profil" && isProfileDetail),
    )?.href ?? "/user";

  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const iconRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const hasEnteredRef = useRef(false);

  // Keep the active pill on the current dock icon and glide it across tabs.
  useIsomorphicLayoutEffect(() => {
    const nav = navRef.current;
    const indicator = indicatorRef.current;
    const icon = iconRefs.current[activeHref];
    if (!nav || !indicator || !icon) return;

    const rect = measureIndicator(nav, icon);
    if (!hasEnteredRef.current || prefersReducedMotion()) {
      gsap.set(indicator, { ...rect, autoAlpha: 1 });
      return;
    }

    gsap.to(indicator, { ...rect, duration: 0.55, ease: "power3.out", overwrite: "auto" });
    gsap.fromTo(
      icon,
      { scale: 0.8, y: 3 },
      { scale: 1, y: 0, duration: 0.55, ease: "back.out(2)", overwrite: "auto", clearProps: "transform" },
    );
  }, [activeHref]);

  // Dock entrance: slide up once, stagger the icons.
  useIsomorphicLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    hasEnteredRef.current = true;
    if (prefersReducedMotion()) return;

    const icons = userNavigation
      .map((item) => iconRefs.current[item.href])
      .filter((icon): icon is HTMLSpanElement => Boolean(icon));

    const ctx = gsap.context(() => {
      gsap.fromTo(
        nav,
        { y: 26, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.55, ease: "power3.out", clearProps: "transform,opacity,visibility" },
      );
      gsap.fromTo(
        icons,
        { y: 8, scale: 0.7, autoAlpha: 0 },
        {
          y: 0,
          scale: 1,
          autoAlpha: 1,
          duration: 0.5,
          ease: "back.out(1.8)",
          stagger: 0.05,
          delay: 0.08,
          clearProps: "transform,opacity,visibility",
        },
      );
    }, nav);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const onResize = () => {
      const nav = navRef.current;
      const indicator = indicatorRef.current;
      const icon = iconRefs.current[activeHref];
      if (!nav || !indicator || !icon) return;
      gsap.set(indicator, measureIndicator(nav, icon));
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeHref]);

  const animateIconHover = (href: string, hovered: boolean) => {
    if (prefersReducedMotion()) return;
    const icon = iconRefs.current[href];
    if (!icon) return;
    gsap.to(icon, {
      y: hovered ? -2.5 : 0,
      scale: hovered ? 1.07 : 1,
      duration: hovered ? 0.22 : 0.32,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  return (
    <nav
      ref={navRef}
      aria-label="Navigasi pengguna"
      className="fixed inset-x-0 bottom-3 z-50 mx-auto flex w-[calc(100%-2rem)] max-w-[360px] items-center justify-between rounded-[1.6rem] bg-white p-1 shadow-[0_14px_30px_rgba(8,18,74,0.18)]"
    >
      <span
        ref={indicatorRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10 rounded-full bg-[#2046e9] opacity-0 shadow-[0_6px_16px_rgba(32,70,233,0.28)]"
      />
      {userNavigation.map((item) => {
        const active = item.href === activeHref;
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") animateIconHover(item.href, true);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") animateIconHover(item.href, false);
            }}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center justify-center gap-0 rounded-[1.35rem] px-1.5 py-0.5 text-[10px] font-semibold transition-colors",
              active ? "text-[#2046e9]" : "text-[#72809d] hover:bg-[#f0f3ff]",
            )}
          >
            <span
              ref={(node) => {
                iconRefs.current[item.href] = node;
              }}
              className={cn(
                "relative z-20 flex size-8 items-center justify-center rounded-full transition-colors",
                active ? "text-white" : "text-current",
              )}
            >
              <Icon className="size-4" strokeWidth={active ? 2.2 : 2} />
            </span>
            <span className="relative z-20">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function UserToast({ message, onClose }: { message: string | null; onClose: () => void }) {
  if (!message) return null;

  return (
    <LiquidNotification
      title="Pemberitahuan"
      message={message}
      duration={3600}
      onClose={onClose}
    />
  );
}
