"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { getAuthErrorMessage } from "@/utils/auth-errors";

export function SignOutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const mutation = useSignOut();

  async function handleSignOut(): Promise<void> {
    mutation.reset();
    try {
      await mutation.mutateAsync();
      queryClient.clear();
      router.replace("/sign-in");
    } catch {
      return;
    }
  }

  return (
    <div className="flex items-center gap-3">
      {mutation.isError ? <p role="alert" className="text-sm text-destructive">{getAuthErrorMessage(mutation.error)}</p> : null}
      <button type="button" onClick={handleSignOut} disabled={mutation.isPending} className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-60">
        {mutation.isPending ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
