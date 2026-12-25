"use client";

import { useMutation } from "@tanstack/react-query";
import { signUp } from "@/lib/api/auth";

export function useSignUp() {
  return useMutation({ mutationFn: signUp });
}
