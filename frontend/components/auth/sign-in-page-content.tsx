"use client";

import { useSearchParams } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";

export function SignInPageContent() {
  const searchParams = useSearchParams();

  return <SignInForm googleError={searchParams.get("error") === "google"} />;
}
