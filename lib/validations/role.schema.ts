import { z } from "zod";

export const roleFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Role name must be at least 2 characters")
    .max(50, "Role name cannot exceed 50 characters"),
  description: z
    .string()
    .trim()
    .max(200, "Role description cannot exceed 200 characters")
    .optional()
    .or(z.literal("")),
});

export type RoleFormData = z.infer<typeof roleFormSchema>;
