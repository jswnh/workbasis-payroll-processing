"use client";

import Link from "next/link";
import { useSignUpForm } from "@/hooks/auth/useSignUpForm";

export function SignUpForm() {
  const { form, onSubmit, isPending } = useSignUpForm();
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

  return (
    <section className="w-full max-w-sm">
      <p className="text-sm font-medium text-primary">Workbasis</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-2 text-sm text-muted-foreground">Start managing payroll in one place.</p>
      <form className="mt-8 space-y-5" onSubmit={onSubmit} noValidate>
        {form.formState.errors.root?.server ? (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {form.formState.errors.root.server.message}
          </p>
        ) : null}
        <div className="space-y-2">
          <label htmlFor="sign-up-email" className="text-sm font-medium">Email</label>
          <input
            id="sign-up-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={form.formState.errors.email ? "sign-up-email-error" : undefined}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
            {...form.register("email")}
          />
          {form.formState.errors.email ? <p id="sign-up-email-error" className="text-sm text-destructive">{form.formState.errors.email.message}</p> : null}
        </div>
        <div className="space-y-2">
          <label htmlFor="sign-up-password" className="text-sm font-medium">Password</label>
          <input
            id="sign-up-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(form.formState.errors.password)}
            aria-describedby={form.formState.errors.password ? "sign-up-password-error" : undefined}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
            {...form.register("password")}
          />
          {form.formState.errors.password ? <p id="sign-up-password-error" className="text-sm text-destructive">{form.formState.errors.password.message}</p> : null}
          <p className="text-xs text-muted-foreground">Use at least 12 characters.</p>
        </div>
        <button className="h-10 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60" disabled={isPending}>
          {isPending ? "Creating account…" : "Create account"}
        </button>
      </form>
      {googleEnabled ? (
        <a className="mt-4 flex h-10 items-center justify-center rounded-md border text-sm font-medium hover:bg-muted" href={`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/google/start`}>Continue with Google</a>
      ) : null}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account? <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/sign-in">Sign in</Link>
      </p>
    </section>
  );
}
