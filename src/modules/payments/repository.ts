import type { Collection, Filter } from "mongodb";
import { getDatabase } from "../../config/database.js";
import type { PaymentDocument, PaymentResponse } from "./interface.js";

function collection(): Collection<PaymentDocument> {
  return getDatabase().collection<PaymentDocument>("payments");
}

export function toResponse(doc: PaymentDocument): PaymentResponse {
  const iso = (v: Date | string): string => (v instanceof Date ? v.toISOString() : new Date(v).toISOString());
  return {
    id: String(doc._id),
    userId: doc.userId,
    userName: doc.userName,
    amount: doc.amount,
    currency: doc.currency,
    status: doc.status,
    createdAt: iso(doc.createdAt),
  };
}

export async function insertPayment(data: Omit<PaymentDocument, "_id">): Promise<PaymentDocument> {
  const result = await collection().insertOne(data as PaymentDocument);
  return { ...data, _id: result.insertedId } as PaymentDocument;
}

export async function findPaymentByTransactionId(transactionId: string): Promise<PaymentDocument | null> {
  return collection().findOne({ transactionId });
}

export async function findPaymentByStripeSessionId(sessionId: string): Promise<PaymentDocument | null> {
  return collection().findOne({ stripeSessionId: sessionId });
}

export async function updatePaymentStatus(
  transactionId: string,
  status: "paid" | "failed",
): Promise<PaymentDocument | null> {
  const result = await collection().findOneAndUpdate(
    { transactionId, status: "pending" },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  return result ?? null;
}

export async function listPayments(query: {
  page: number;
  limit: number;
  userId?: string;
}): Promise<{ items: PaymentDocument[]; total: number }> {
  const filter: Filter<PaymentDocument> = { status: "paid" };
  if (query.userId) filter.userId = query.userId;
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    collection().find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).toArray(),
    collection().countDocuments(filter),
  ]);

  return { items, total };
}

export async function getTotalFunding(): Promise<number> {
  const result = await collection()
    .aggregate<{ total: number }>([
      { $match: { status: "paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ])
    .toArray();
  return result[0]?.total ?? 0;
}
