import type { Request, Response } from "express";
import { ApiError } from "../../utils/api-error.js";
import { env } from "../../config/env.js";
import { sendSuccess } from "../../utils/response.js";
import { createCheckoutService, getTotalFundingService, handleWebhookService, listFundingService } from "./service.js";

export async function createCheckoutController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const amount = Number(req.body?.amount);
  if (!amount || amount <= 0) throw ApiError.badRequest("A valid amount is required");
  const result = await createCheckoutService(amount, req.user, env.FRONTEND_URL);
  sendSuccess(res, result, 200);
}

export async function webhookController(req: Request, res: Response): Promise<void> {
  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string") throw ApiError.badRequest("Missing Stripe signature");
  await handleWebhookService(req.body as Buffer, signature);
  sendSuccess(res, { received: true }, 200);
}

export async function listFundingController(req: Request, res: Response): Promise<void> {
  const page = Number(req.query["page"]) || 1;
  const limit = Number(req.query["limit"]) || 10;
  const { payments, meta } = await listFundingService(page, limit);
  sendSuccess(res, payments, 200, meta);
}

export async function totalFundingController(_req: Request, res: Response): Promise<void> {
  const total = await getTotalFundingService();
  sendSuccess(res, { total }, 200);
}

export async function myFundingController(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const page = Number(req.query["page"]) || 1;
  const limit = Number(req.query["limit"]) || 10;
  const { payments, meta } = await listFundingService(page, limit, req.user.id);
  sendSuccess(res, payments, 200, meta);
}
