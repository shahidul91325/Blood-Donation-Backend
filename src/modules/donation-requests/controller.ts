import type { Request, Response } from "express";
import { ApiError } from "../../utils/api-error.js";
import { sendSuccess } from "../../utils/response.js";
import {
  createDonationRequestService,
  deleteDonationRequestService,
  donateService,
  getAllDonationRequestsService,
  getDonationRequestByIdService,
  getMyDonationRequestsService,
  getPublicDonationRequestsService,
  getRecentRequestsService,
  updateDonationRequestService,
  updateDonationStatusService,
} from "./service.js";
import {
  createDonationRequestSchema,
  listDonationRequestsQuerySchema,
  updateDonationRequestSchema,
  updateDonationStatusSchema,
} from "./validation.js";

function extractId(req: Request): string {
  const raw = req.params["id"];
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (!id) throw ApiError.badRequest("ID is required");
  return id;
}

export async function createDonationRequestController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const input = createDonationRequestSchema.parse(req.body);
  const result = await createDonationRequestService(input, req.user);
  sendSuccess(res, result, 201);
}

export async function getMyDonationRequestsController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const query = listDonationRequestsQuerySchema.parse(req.query);
  const { requests, meta } = await getMyDonationRequestsService(req.user.id, query);
  sendSuccess(res, requests, 200, meta);
}

export async function getRecentRequestsController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const requests = await getRecentRequestsService(req.user.id);
  sendSuccess(res, requests, 200);
}

export async function getAllDonationRequestsController(req: Request, res: Response): Promise<void> {
  const query = listDonationRequestsQuerySchema.parse(req.query);
  const { requests, meta } = await getAllDonationRequestsService(query);
  sendSuccess(res, requests, 200, meta);
}

export async function getPublicDonationRequestsController(req: Request, res: Response): Promise<void> {
  const page = Number(req.query["page"]) || 1;
  const limit = Number(req.query["limit"]) || 10;
  const { requests, meta } = await getPublicDonationRequestsService(page, limit);
  sendSuccess(res, requests, 200, meta);
}

export async function getDonationRequestByIdController(req: Request, res: Response): Promise<void> {
  const id = extractId(req);
  const result = await getDonationRequestByIdService(id);
  sendSuccess(res, result, 200);
}

export async function updateDonationRequestController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const id = extractId(req);
  const input = updateDonationRequestSchema.parse(req.body);
  const result = await updateDonationRequestService(id, input, req.user);
  sendSuccess(res, result, 200);
}

export async function deleteDonationRequestController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const id = extractId(req);
  await deleteDonationRequestService(id, req.user);
  sendSuccess(res, { message: "Donation request deleted" }, 200);
}

export async function updateDonationStatusController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const id = extractId(req);
  const { status } = updateDonationStatusSchema.parse(req.body);
  const result = await updateDonationStatusService(id, status, req.user);
  sendSuccess(res, result, 200);
}

export async function donateController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const id = extractId(req);
  const result = await donateService(id, req.user);
  sendSuccess(res, result, 200);
}
