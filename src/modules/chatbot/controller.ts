import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response.js";
import { getChatResponse } from "./service.js";
import { chatMessageSchema } from "./validation.js";

export async function chatController(req: Request, res: Response): Promise<void> {
  const { message } = chatMessageSchema.parse(req.body);
  const reply = await getChatResponse(message);
  sendSuccess(res, { reply }, 200);
}
