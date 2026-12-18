import type { Request, Response } from "express";
import {
  listUsersService,
  searchDonorsService,
  updateProfileService,
  updateUserRoleService,
  updateUserStatusService,
} from "./service.js";
import {
  listUsersQuerySchema,
  updateProfileSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from "./validation.js";
import { sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/api-error.js";

export async function listUsersController(req: Request, res: Response): Promise<void> {
  const query = listUsersQuerySchema.parse(req.query);
  const { users, meta } = await listUsersService(query);
  sendSuccess(res, users, 200, meta);
}

export async function getProfileController(req: Request, res: Response): Promise<void> {
  sendSuccess(res, req.user, 200);
}

export async function updateProfileController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const input = updateProfileSchema.parse(req.body);
  const updated = await updateProfileService(req.user.id, input);
  sendSuccess(res, updated, 200);
}

export async function updateUserStatusController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const { status } = updateUserStatusSchema.parse(req.body);
  const rawId = req.params["id"];
  const targetId = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!targetId) throw ApiError.badRequest("User ID is required");
  const updated = await updateUserStatusService(targetId, status, req.user.id);
  sendSuccess(res, updated, 200);
}

export async function updateUserRoleController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const { role } = updateUserRoleSchema.parse(req.body);
  const rawId = req.params["id"];
  const targetId = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!targetId) throw ApiError.badRequest("User ID is required");
  const updated = await updateUserRoleService(targetId, role, req.user.id);
  sendSuccess(res, updated, 200);
}

export async function searchDonorsController(req: Request, res: Response): Promise<void> {
  const query: { bloodGroup?: string; district?: string; upazila?: string } = {};
  if (typeof req.query["bloodGroup"] === "string") query.bloodGroup = req.query["bloodGroup"];
  if (typeof req.query["district"] === "string") query.district = req.query["district"];
  if (typeof req.query["upazila"] === "string") query.upazila = req.query["upazila"];
  const donors = await searchDonorsService(query);
  sendSuccess(res, donors, 200);
}
