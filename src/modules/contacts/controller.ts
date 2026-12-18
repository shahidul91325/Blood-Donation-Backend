import type { Request, Response } from "express";
import { getDatabase } from "../../config/database.js";
import { sendSuccess } from "../../utils/response.js";
import { createContactSchema } from "./validation.js";

export async function createContactController(req: Request, res: Response): Promise<void> {
  const input = createContactSchema.parse(req.body);
  await getDatabase().collection("contacts").insertOne({
    ...input,
    createdAt: new Date(),
  });
  sendSuccess(res, { message: "Message sent successfully" }, 201);
}
