import { z } from "zod";

export const signInFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254, "Email is too long"),
  password: z.string().min(1, "Enter your password").max(4096, "Password is too long"),
});

export const signUpFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254, "Email is too long"),
  password: z.string().min(12, "Use at least 12 characters").max(4096, "Password is too long"),
});

export type SignInFormValues = z.infer<typeof signInFormSchema>;
export type SignUpFormValues = z.infer<typeof signUpFormSchema>;
