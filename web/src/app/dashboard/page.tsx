import type { Metadata } from "next";
import { FccDashboard } from "@/components/fcc/dashboard/dashboard";
import { FccDashboardLayout } from "@/components/fcc/dashboard/layout";

export const metadata: Metadata = {
  title: "Dashboard | FCC",
  description: "Dashboard Admin Future Combat Camp",
};

export const instant = false;

export default function DashboardPage() {
  return (
    <FccDashboardLayout>
      <FccDashboard />
    </FccDashboardLayout>
  );
}
