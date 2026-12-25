import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard | Workbasis" };
export const instant = false;

export default function DashboardPage() {
  return (
    <section>
      <p className="text-sm font-medium text-primary">Payroll workspace</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-2 text-muted-foreground">Your Workbasis workspace is ready.</p>
    </section>
  );
}
