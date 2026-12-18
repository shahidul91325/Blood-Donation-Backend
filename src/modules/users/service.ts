import type { AccountStatus, Role } from "../../constants/index.js";
import { ApiError } from "../../utils/api-error.js";
import type { PaginationMeta } from "../../utils/response.js";
import {
  findUserById,
  listUsers,
  searchDonors,
  toAuthUser,
  updateUserProfile,
  updateUserRole,
  updateUserStatus,
} from "./repository.js";
import type { AuthUser } from "./interface.js";
import type { ListUsersQueryInput, UpdateProfileInput } from "./validation.js";

export async function listUsersService(
  query: ListUsersQueryInput,
): Promise<{ users: AuthUser[]; meta: PaginationMeta }> {
  const { items, total } = await listUsers({
    page: query.page,
    limit: query.limit,
    ...(query.status ? { status: query.status } : {}),
  });

  return {
    users: items.map(toAuthUser),
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      pages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function updateProfileService(userId: string, input: UpdateProfileInput): Promise<AuthUser> {
  const fields: Record<string, unknown> = {};
  if (input.name !== undefined) fields.name = input.name;
  if (input.avatar !== undefined) fields.image = input.avatar;
  if (input.bloodGroup !== undefined) fields.bloodGroup = input.bloodGroup;
  if (input.district !== undefined) fields.district = input.district;
  if (input.upazila !== undefined) fields.upazila = input.upazila;

  if (Object.keys(fields).length === 0) {
    throw ApiError.badRequest("No fields to update");
  }

  const updated = await updateUserProfile(userId, fields as never);
  if (!updated) throw ApiError.notFound("User not found");
  return toAuthUser(updated);
}

export async function updateUserStatusService(
  targetId: string,
  status: AccountStatus,
  adminId: string,
): Promise<AuthUser> {
  if (targetId === adminId) {
    throw ApiError.badRequest("You cannot change your own status");
  }
  const target = await findUserById(targetId);
  if (!target) throw ApiError.notFound("User not found");

  const updated = await updateUserStatus(targetId, status);
  if (!updated) throw ApiError.notFound("User not found");
  return toAuthUser(updated);
}

export async function updateUserRoleService(
  targetId: string,
  role: Role,
  adminId: string,
): Promise<AuthUser> {
  if (targetId === adminId) {
    throw ApiError.badRequest("You cannot change your own role");
  }
  const target = await findUserById(targetId);
  if (!target) throw ApiError.notFound("User not found");

  const updated = await updateUserRole(targetId, role);
  if (!updated) throw ApiError.notFound("User not found");
  return toAuthUser(updated);
}

export async function searchDonorsService(query: {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}): Promise<AuthUser[]> {
  const donors = await searchDonors(query);
  return donors.map((d) => ({
    ...toAuthUser(d),
  }));
}
