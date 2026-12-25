import type { ReactNode } from "react";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-6 py-12">
      <div className="w-full rounded-xl border bg-card px-7 py-9 shadow-sm sm:px-9">{children}</div>
    </main>
  );
}
