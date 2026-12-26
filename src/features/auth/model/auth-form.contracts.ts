import { z } from "zod";

const emailSchema = z.email("Enter a valid email address.");
const newPasswordSchema = z.string().min(8, "Use at least 8 characters.");

export const loginFormSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordFormSchema = z.object({ email: emailSchema });

export const resetPasswordFormSchema = z
  .object({ confirmPassword: newPasswordSchema, password: newPasswordSchema })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
