import { z } from "zod";

const baseStaffFields = {
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name cannot exceed 80 characters"),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username cannot exceed 50 characters")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username may only contain letters, numbers, dots, underscores, and hyphens"
    ),
  mobile: z
    .string()
    .trim()
    .max(20, "Mobile number cannot exceed 20 characters")
    .refine(
      (val) => val === "" || /^[0-9+\-\s()]{7,20}$/.test(val),
      "Enter a valid mobile number"
    )
    .optional()
    .or(z.literal("")),
  roleId: z.string().trim().min(1, "Role is required"),
  status: z.enum(["Active", "Inactive"]),
};

export const createStaffUserSchema = z
  .object({
    ...baseStaffFields,
    password: z
      .string()
      .min(4, "Password must be at least 4 characters")
      .max(100, "Password cannot exceed 100 characters"),
    confirmPassword: z.string().min(1, "Please confirm the password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const editStaffUserSchema = z.object({
  ...baseStaffFields,
});

export type CreateStaffUserFormData = z.infer<typeof createStaffUserSchema>;
export type EditStaffUserFormData = z.infer<typeof editStaffUserSchema>;
