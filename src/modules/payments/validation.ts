import { z } from "zod";

export const checkoutSchema = z.object({
  amount: z.coerce.number().positive("A valid amount is required").max(1000000, "Amount cannot exceed 1,000,000"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
