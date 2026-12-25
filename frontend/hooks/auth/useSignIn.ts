"use client";

import { useMutation } from "@tanstack/react-query";
import { signIn } from "@/lib/api/auth";

export function useSignIn() {
  return useMutation({ mutationFn: signIn });
}
