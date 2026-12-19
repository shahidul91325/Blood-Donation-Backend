import type { Collection, Filter } from "mongodb";
import { ObjectId } from "mongodb";
import { getDatabase } from "../../config/database.js";
import { toMongoId } from "../../utils/mongo-id.js";
import type { DonationRequestDocument, DonationRequestResponse, DonationStatus } from "./interface.js";

function collection(): Collection<DonationRequestDocument> {
  return getDatabase().collection<DonationRequestDocument>("donationRequests");
}

export function toResponse(doc: DonationRequestDocument): DonationRequestResponse {
  const iso = (v: Date | string): string => (v instanceof Date ? v.toISOString() : new Date(v).toISOString());
  const result: DonationRequestResponse = {
    id: String(doc._id),
    requesterId: doc.requesterId,
    requesterName: doc.requesterName,
    requesterEmail: doc.requesterEmail,
    recipientName: doc.recipientName,
    recipientDistrict: doc.recipientDistrict,
    recipientUpazila: doc.recipientUpazila,
    hospitalName: doc.hospitalName,
    fullAddress: doc.fullAddress,
    bloodGroup: doc.bloodGroup,
    donationDate: doc.donationDate,
    donationTime: doc.donationTime,
    requestMessage: doc.requestMessage,
    status: doc.status as DonationStatus,
    createdAt: iso(doc.createdAt),
    updatedAt: iso(doc.updatedAt),
  };
  if (doc.donorId) result.donorId = doc.donorId;
  if (doc.donorName) result.donorName = doc.donorName;
  if (doc.donorEmail) result.donorEmail = doc.donorEmail;
  return result;
}

export async function insertDonationRequest(
  data: Omit<DonationRequestDocument, "_id">,
): Promise<DonationRequestDocument> {
  const now = new Date();
  const doc = { ...data, createdAt: now, updatedAt: now };
  const result = await collection().insertOne(doc as DonationRequestDocument);
  return { ...doc, _id: result.insertedId } as DonationRequestDocument;
}

export async function findDonationRequestById(id: string): Promise<DonationRequestDocument | null> {
  return collection().findOne({ _id: toMongoId(id) as ObjectId });
}

export async function listDonationRequests(query: {
  page: number;
  limit: number;
  status?: string;
  requesterId?: string;
}): Promise<{ items: DonationRequestDocument[]; total: number }> {
  const filter: Filter<DonationRequestDocument> = {};
  if (query.status) filter.status = query.status;
  if (query.requesterId) filter.requesterId = query.requesterId;
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    collection().find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).toArray(),
    collection().countDocuments(filter),
  ]);

  return { items, total };
}

export async function listPublicPendingRequests(
  page: number,
  limit: number,
): Promise<{ items: DonationRequestDocument[]; total: number }> {
  const filter: Filter<DonationRequestDocument> = { status: "pending" };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    collection().find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    collection().countDocuments(filter),
  ]);

  return { items, total };
}

export async function updateDonationRequest(
  id: string,
  fields: Partial<DonationRequestDocument>,
): Promise<DonationRequestDocument | null> {
  const result = await collection().findOneAndUpdate(
    { _id: toMongoId(id) as ObjectId },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  return result ?? null;
}

export async function deleteDonationRequest(id: string): Promise<boolean> {
  const result = await collection().deleteOne({ _id: toMongoId(id) as ObjectId });
  return result.deletedCount > 0;
}

export async function donateToRequest(
  id: string,
  donorId: string,
  donorName: string,
  donorEmail: string,
): Promise<DonationRequestDocument | null> {
  const result = await collection().findOneAndUpdate(
    { _id: toMongoId(id) as ObjectId, status: "pending" },
    {
      $set: {
        status: "inprogress",
        donorId,
        donorName,
        donorEmail,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
  return result ?? null;
}

export async function countDonationRequests(): Promise<number> {
  return collection().countDocuments();
}

export async function countDonationRequestsByStatus(): Promise<Record<string, number>> {
  const pipeline = [
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ];
  const results = await collection().aggregate<{ _id: string; count: number }>(pipeline).toArray();
  const counts: Record<string, number> = { pending: 0, inprogress: 0, done: 0, canceled: 0 };
  for (const r of results) {
    counts[r._id] = r.count;
  }
  return counts;
}

export async function getRecentRequests(requesterId: string, limit: number): Promise<DonationRequestDocument[]> {
  return collection()
    .find({ requesterId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
}
