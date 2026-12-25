import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInPageContent } from "@/components/auth/sign-in-page-content";

export const metadata: Metadata = { title: "Sign in | Workbasis" };

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <section aria-busy="true" className="w-full max-w-sm">
          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
          <div className="mt-4 h-9 w-40 animate-pulse rounded bg-muted" />
          <div className="mt-3 h-4 w-64 animate-pulse rounded bg-muted" />
          <div className="mt-8 h-10 animate-pulse rounded bg-muted" />
          <div className="mt-5 h-10 animate-pulse rounded bg-muted" />
        </section>
      }
    >
      <SignInPageContent />
    </Suspense>
  );
}
