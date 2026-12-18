import type { ObjectId } from "mongodb";

export interface PaymentDocument {
  _id: ObjectId | string;
  userId: string;
  userName: string;
  amount: number;
  currency: string;
  transactionId: string;
  stripeSessionId: string;
  status: "pending" | "paid" | "failed";
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface PaymentResponse {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
}
