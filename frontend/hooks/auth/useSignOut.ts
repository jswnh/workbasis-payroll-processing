"use client";

import { useMutation } from "@tanstack/react-query";
import { signOut } from "@/lib/api/auth";

export function useSignOut() {
  return useMutation({ mutationFn: signOut });
}
