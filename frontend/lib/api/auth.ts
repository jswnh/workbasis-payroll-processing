import { z } from "zod";
import { request } from "@/lib/api/client";
import type { AuthResponse } from "@/types/auth";

const authResponseSchema: z.ZodType<AuthResponse> = z.object({
  user: z.object({
    id: z.string().uuid(),
    email: z.string().email(),
    emailVerified: z.boolean(),
  }),
});

export function signIn(input: { email: string; password: string }): Promise<AuthResponse> {
  return request({ method: "POST", path: "/auth/sign-in", schema: authResponseSchema, body: input });
}

export function signUp(input: { email: string; password: string }): Promise<AuthResponse> {
  return request({ method: "POST", path: "/auth/sign-up", schema: authResponseSchema, body: input });
}

export function signOut(): Promise<void> {
  return request({ method: "POST", path: "/auth/sign-out", schema: z.undefined() });
}

export function getCurrentUser(cookie: string): Promise<AuthResponse> {
  return request({ method: "GET", path: "/auth/me", schema: authResponseSchema, cookie });
}
