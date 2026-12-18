import type { Request, Response } from "express";
import { z } from "zod";
import { getDatabase } from "../../config/database.js";
import { sendSuccess } from "../../utils/response.js";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  message: z.string().trim().min(10).max(2000),
});

export async function createContactController(req: Request, res: Response): Promise<void> {
  const input = contactSchema.parse(req.body);
  await getDatabase().collection("contacts").insertOne({
    ...input,
    createdAt: new Date(),
  });
  sendSuccess(res, { message: "Message sent successfully" }, 201);
}
