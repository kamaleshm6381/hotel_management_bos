import { z } from "zod";

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Username or Mobile number is required")
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username cannot exceed 50 characters"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(4, "Password must be at least 4 characters")
    .max(100, "Password cannot exceed 100 characters"),
  rememberMe: z.boolean().default(true),
});

export type LoginFormData = z.infer<typeof loginSchema>;

