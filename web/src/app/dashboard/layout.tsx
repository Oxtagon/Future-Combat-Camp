import type { ReactNode } from "react";
import { AuthSessionProvider } from "@/components/fcc/auth/session-provider";

export default function DashboardRootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AuthSessionProvider kind="admin">{children}</AuthSessionProvider>;
}
