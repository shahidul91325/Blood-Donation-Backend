import { z } from "zod";
import { BLOOD_GROUPS } from "../../constants/index.js";

/** Empty strings from form inputs are treated as "not provided". */
const emptyToUndefined = (value: unknown): unknown => (value === "" || value === null ? undefined : value);

/** Avatar must be an http(s) URL when provided (ImageBB upload comes later). */
const avatarUrl = z
  .url("Enter a valid URL")
  .refine((value) => value.startsWith("http://") || value.startsWith("https://"), "Must be an http(s) URL");

/**
 * POST /api/auth/register — mirrors the assignment registration fields.
 * Better Auth additionally enforces its own password length rules; the
 * confirm_password match is enforced here (server side) and on the frontend.
 */
export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name must be at most 80 characters"),
    email: z.email("Enter a valid email address").max(254, "Email must be at most 254 characters"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters"),
    confirm_password: z.string().min(1, "Please confirm your password"),
    avatar: z.preprocess(emptyToUndefined, avatarUrl.optional()),
    bloodGroup: z.enum(BLOOD_GROUPS, "Select a blood group"),
    district: z.string().trim().min(1, "District is required").max(80, "District must be at most 80 characters"),
    upazila: z.string().trim().min(1, "Upazila is required").max(80, "Upazila must be at most 80 characters"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

/** POST /api/auth/login */
export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;
