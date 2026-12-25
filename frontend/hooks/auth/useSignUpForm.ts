"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useSignUp } from "@/hooks/auth/useSignUp";
import { signUpFormSchema, type SignUpFormValues } from "@/lib/schemas/auth";
import { getAuthErrorMessage } from "@/utils/auth-errors";

export function useSignUpForm() {
  const router = useRouter();
  const mutation = useSignUp();
  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { email: "", password: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors("root.server");
    try {
      await mutation.mutateAsync(values);
      router.replace("/dashboard");
    } catch (error: unknown) {
      form.setError("root.server", { message: getAuthErrorMessage(error) });
    }
  });

  return { form, onSubmit, isPending: mutation.isPending };
}
