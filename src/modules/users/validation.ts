import { z } from "zod";
import { ACCOUNT_STATUSES, BLOOD_GROUPS, ROLES } from "../../constants/index.js";

const emptyToUndefined = (value: unknown): unknown => (value === "" || value === null ? undefined : value);

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(ACCOUNT_STATUSES).optional(),
});

export type ListUsersQueryInput = z.infer<typeof listUsersQuerySchema>;

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  avatar: z.preprocess(
    emptyToUndefined,
    z.url().refine((v) => v.startsWith("http://") || v.startsWith("https://"), "Must be an http(s) URL").optional(),
  ),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  district: z.string().trim().min(1).max(80).optional(),
  upazila: z.string().trim().min(1).max(80).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const updateUserStatusSchema = z.object({
  status: z.enum(ACCOUNT_STATUSES),
});

export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;

export const updateUserRoleSchema = z.object({
  role: z.enum(ROLES),
});

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
