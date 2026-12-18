import type { Request, Response } from "express";
import { ApiError } from "../../utils/api-error.js";
import { sendSuccess } from "../../utils/response.js";
import { getChatResponse } from "./service.js";

export async function chatController(req: Request, res: Response): Promise<void> {
  const message = req.body?.message;
  if (typeof message !== "string" || message.trim().length === 0) {
    throw ApiError.badRequest("A message is required");
  }
  if (message.length > 2000) {
    throw ApiError.badRequest("Message must be under 2000 characters");
  }
  const reply = await getChatResponse(message.trim());
  sendSuccess(res, { reply }, 200);
}
