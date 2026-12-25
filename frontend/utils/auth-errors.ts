import { ApiError } from "@/lib/api/client";

export function getAuthErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "We couldn't complete that request. Check your connection and try again.";
  if (error.status === 401) return "The email or password you entered is incorrect.";
  if (error.status === 409) return "An account already uses that email address.";
  if (error.status === 429) return "Too many attempts. Wait a moment and try again.";
  return "We couldn't complete that request. Check your connection and try again.";
}
