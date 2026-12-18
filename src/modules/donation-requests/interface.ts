import type { ObjectId } from "mongodb";

export const DONATION_STATUSES = ["pending", "inprogress", "done", "canceled"] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export interface DonationRequestDocument {
  _id: ObjectId | string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: string;
  donorId?: string;
  donorName?: string;
  donorEmail?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface DonationRequestResponse {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationStatus;
  donorId?: string;
  donorName?: string;
  donorEmail?: string;
  createdAt: string;
  updatedAt: string;
}
