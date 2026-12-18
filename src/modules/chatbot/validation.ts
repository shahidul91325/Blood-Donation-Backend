import { z } from "zod";

export const chatMessageSchema = z.object({
  message: z.string().trim().min(1, "A message is required").max(2000, "Message must be under 2000 characters"),
});
