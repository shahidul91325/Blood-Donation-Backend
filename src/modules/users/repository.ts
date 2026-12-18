import type { Collection, Filter } from "mongodb";
import { getDatabase } from "../../config/database.js";
import { DEFAULT_ROLE, isAccountStatus, isRole } from "../../constants/index.js";
import type { AccountStatus, Role } from "../../constants/index.js";
import { toMongoId } from "../../utils/mongo-id.js";
import type { AuthUser, ListUsersQuery, UserDocument } from "./interface.js";

function users(): Collection<UserDocument> {
  return getDatabase().collection<UserDocument>("user");
}

export async function findUserByEmail(email: string): Promise<UserDocument | null> {
  return users().findOne({ email: email.toLowerCase() });
}

export async function findUserById(id: string): Promise<UserDocument | null> {
  return users().findOne({ _id: toMongoId(id) });
}

export async function listUsers(query: ListUsersQuery): Promise<{ items: UserDocument[]; total: number }> {
  const filter: Filter<UserDocument> = query.status ? { status: query.status } : {};
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    users().find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).toArray(),
    users().countDocuments(filter),
  ]);

  return { items, total };
}

export async function updateUserProfile(
  id: string,
  fields: Partial<Pick<UserDocument, "name" | "image" | "bloodGroup" | "district" | "upazila">>,
): Promise<UserDocument | null> {
  const result = await users().findOneAndUpdate(
    { _id: toMongoId(id) },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  return result ?? null;
}

export async function updateUserStatus(id: string, status: AccountStatus): Promise<UserDocument | null> {
  const result = await users().findOneAndUpdate(
    { _id: toMongoId(id) },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  return result ?? null;
}

export async function updateUserRole(id: string, role: Role): Promise<UserDocument | null> {
  const result = await users().findOneAndUpdate(
    { _id: toMongoId(id) },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  return result ?? null;
}

export async function countUsers(): Promise<number> {
  return users().countDocuments();
}

export async function searchDonors(query: {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}): Promise<UserDocument[]> {
  const filter: Filter<UserDocument> = { status: "active" };
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;
  if (query.district) filter.district = query.district;
  if (query.upazila) filter.upazila = query.upazila;
  return users().find(filter).sort({ name: 1 }).limit(50).toArray();
}

export function toAuthUser(doc: UserDocument): AuthUser {
  const iso = (value: Date | string | undefined): string => {
    if (!value) return new Date(0).toISOString();
    return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
  };

  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    avatar: doc.image ?? null,
    bloodGroup: doc.bloodGroup,
    district: doc.district,
    upazila: doc.upazila,
    role: isRole(doc.role) ? doc.role : DEFAULT_ROLE,
    status: isAccountStatus(doc.status) ? doc.status : "blocked",
    createdAt: iso(doc.createdAt),
    updatedAt: iso(doc.updatedAt),
  };
}
