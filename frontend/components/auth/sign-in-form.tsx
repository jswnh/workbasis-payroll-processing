"use client";

import Link from "next/link";
import { useSignInForm } from "@/hooks/auth/useSignInForm";

export function SignInForm({ googleError }: { googleError: boolean }) {
  const { form, onSubmit, isPending } = useSignInForm();
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

  return (
    <section className="w-full max-w-sm">
      <p className="text-sm font-medium text-primary">Workbasis</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sign in to manage your payroll workspace.</p>
      {googleError ? <p role="alert" className="mt-5 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">Google sign-in could not be completed. Try again or use your email and password.</p> : null}
      <form className="mt-8 space-y-5" onSubmit={onSubmit} noValidate>
        {form.formState.errors.root?.server ? (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {form.formState.errors.root.server.message}
          </p>
        ) : null}
        <div className="space-y-2">
          <label htmlFor="sign-in-email" className="text-sm font-medium">Email</label>
          <input
            id="sign-in-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={form.formState.errors.email ? "sign-in-email-error" : undefined}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
            {...form.register("email")}
          />
          {form.formState.errors.email ? <p id="sign-in-email-error" className="text-sm text-destructive">{form.formState.errors.email.message}</p> : null}
        </div>
        <div className="space-y-2">
          <label htmlFor="sign-in-password" className="text-sm font-medium">Password</label>
          <input
            id="sign-in-password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(form.formState.errors.password)}
            aria-describedby={form.formState.errors.password ? "sign-in-password-error" : undefined}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive"
            {...form.register("password")}
          />
          {form.formState.errors.password ? <p id="sign-in-password-error" className="text-sm text-destructive">{form.formState.errors.password.message}</p> : null}
        </div>
        <button className="h-10 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60" disabled={isPending}>
          {isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      {googleEnabled ? (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
          <a className="flex h-10 items-center justify-center rounded-md border text-sm font-medium hover:bg-muted" href={`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/google/start`}>Continue with Google</a>
        </>
      ) : null}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Workbasis? <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/sign-up">Sign up</Link>
      </p>
    </section>
  );
}
