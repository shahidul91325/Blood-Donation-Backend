import { z } from "zod";
import { BLOOD_GROUPS } from "../../constants/index.js";
import { DONATION_STATUSES } from "./interface.js";

export const createDonationRequestSchema = z.object({
  recipientName: z.string().trim().min(2).max(100),
  recipientDistrict: z.string().trim().min(1).max(80),
  recipientUpazila: z.string().trim().min(1).max(80),
  hospitalName: z.string().trim().min(2).max(200),
  fullAddress: z.string().trim().min(2).max(300),
  bloodGroup: z.enum(BLOOD_GROUPS),
  donationDate: z.string().trim().min(1),
  donationTime: z.string().trim().min(1),
  requestMessage: z.string().trim().min(10).max(2000),
});

export type CreateDonationRequestInput = z.infer<typeof createDonationRequestSchema>;

export const updateDonationRequestSchema = z.object({
  recipientName: z.string().trim().min(2).max(100).optional(),
  recipientDistrict: z.string().trim().min(1).max(80).optional(),
  recipientUpazila: z.string().trim().min(1).max(80).optional(),
  hospitalName: z.string().trim().min(2).max(200).optional(),
  fullAddress: z.string().trim().min(2).max(300).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  donationDate: z.string().trim().min(1).optional(),
  donationTime: z.string().trim().min(1).optional(),
  requestMessage: z.string().trim().min(10).max(2000).optional(),
});

export type UpdateDonationRequestInput = z.infer<typeof updateDonationRequestSchema>;

export const listDonationRequestsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(DONATION_STATUSES).optional(),
});

export type ListDonationRequestsQueryInput = z.infer<typeof listDonationRequestsQuerySchema>;

export const updateDonationStatusSchema = z.object({
  status: z.enum(["done", "canceled"] as const),
});

export type UpdateDonationStatusInput = z.infer<typeof updateDonationStatusSchema>;
