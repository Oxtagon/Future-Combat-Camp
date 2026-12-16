import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { UserBottomNav } from "@/components/fcc/user/user-shell";
import { UserMotion } from "@/components/fcc/user/user-motion";

const userFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-user",
});

export const metadata: Metadata = {
  title: "User | FCC",
  description: "Halaman member Future Combat Camp",
};

export default function UserLayout({ children }: { children: ReactNode }) {
  return (
    <div lang="id" className={userFont.className}>
      <UserMotion />
      {children}
      <UserBottomNav />
    </div>
  );
}
