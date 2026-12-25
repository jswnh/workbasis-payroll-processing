"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useSignIn } from "@/hooks/auth/useSignIn";
import { signInFormSchema, type SignInFormValues } from "@/lib/schemas/auth";
import { getAuthErrorMessage } from "@/utils/auth-errors";

export function useSignInForm() {
  const router = useRouter();
  const mutation = useSignIn();
  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInFormSchema),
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
