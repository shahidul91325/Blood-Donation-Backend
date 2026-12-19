import { ApiError } from "../../utils/api-error.js";
import type { PaginationMeta } from "../../utils/response.js";
import type { AuthUser } from "../users/interface.js";
import type { DonationRequestResponse } from "./interface.js";
import {
  countDonationRequests,
  deleteDonationRequest,
  donateToRequest,
  findDonationRequestById,
  getRecentRequests,
  insertDonationRequest,
  listDonationRequests,
  listPublicPendingRequests,
  toResponse,
  updateDonationRequest,
} from "./repository.js";
import type { CreateDonationRequestInput, ListDonationRequestsQueryInput, UpdateDonationRequestInput } from "./validation.js";

export async function createDonationRequestService(
  input: CreateDonationRequestInput,
  user: AuthUser,
): Promise<DonationRequestResponse> {
  if (user.status !== "active") {
    throw ApiError.forbidden("Blocked users cannot create donation requests");
  }

  const doc = await insertDonationRequest({
    requesterId: user.id,
    requesterName: user.name,
    requesterEmail: user.email,
    recipientName: input.recipientName,
    recipientDistrict: input.recipientDistrict,
    recipientUpazila: input.recipientUpazila,
    hospitalName: input.hospitalName,
    fullAddress: input.fullAddress,
    bloodGroup: input.bloodGroup,
    donationDate: input.donationDate,
    donationTime: input.donationTime,
    requestMessage: input.requestMessage,
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return toResponse(doc);
}

export async function getMyDonationRequestsService(
  userId: string,
  query: ListDonationRequestsQueryInput,
): Promise<{ requests: DonationRequestResponse[]; meta: PaginationMeta }> {
  const { items, total } = await listDonationRequests({
    page: query.page,
    limit: query.limit,
    requesterId: userId,
    ...(query.status ? { status: query.status } : {}),
  });

  return {
    requests: items.map(toResponse),
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      pages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getAllDonationRequestsService(
  query: ListDonationRequestsQueryInput,
): Promise<{ requests: DonationRequestResponse[]; meta: PaginationMeta }> {
  const { items, total } = await listDonationRequests({
    page: query.page,
    limit: query.limit,
    ...(query.status ? { status: query.status } : {}),
  });

  return {
    requests: items.map(toResponse),
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      pages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getPublicDonationRequestsService(
  page: number,
  limit: number,
): Promise<{ requests: DonationRequestResponse[]; meta: PaginationMeta }> {
  const { items, total } = await listPublicPendingRequests(page, limit);

  return {
    requests: items.map(toResponse),
    meta: {
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getDonationRequestByIdService(id: string): Promise<DonationRequestResponse> {
  const doc = await findDonationRequestById(id);
  if (!doc) throw ApiError.notFound("Donation request not found");
  return toResponse(doc);
}

export async function updateDonationRequestService(
  id: string,
  input: UpdateDonationRequestInput,
  user: AuthUser,
): Promise<DonationRequestResponse> {
  const doc = await findDonationRequestById(id);
  if (!doc) throw ApiError.notFound("Donation request not found");

  if (user.role !== "admin" && doc.requesterId !== user.id) {
    throw ApiError.forbidden("You can only edit your own donation requests");
  }

  if (doc.status !== "pending") {
    throw ApiError.conflict("Only pending requests can be edited");
  }

  const fields: Record<string, string> = {};
  if (input.recipientName !== undefined) fields["recipientName"] = input.recipientName;
  if (input.recipientDistrict !== undefined) fields["recipientDistrict"] = input.recipientDistrict;
  if (input.recipientUpazila !== undefined) fields["recipientUpazila"] = input.recipientUpazila;
  if (input.hospitalName !== undefined) fields["hospitalName"] = input.hospitalName;
  if (input.fullAddress !== undefined) fields["fullAddress"] = input.fullAddress;
  if (input.bloodGroup !== undefined) fields["bloodGroup"] = input.bloodGroup;
  if (input.donationDate !== undefined) fields["donationDate"] = input.donationDate;
  if (input.donationTime !== undefined) fields["donationTime"] = input.donationTime;
  if (input.requestMessage !== undefined) fields["requestMessage"] = input.requestMessage;

  const updated = await updateDonationRequest(id, fields);
  if (!updated) throw ApiError.notFound("Donation request not found");
  return toResponse(updated);
}

export async function deleteDonationRequestService(id: string, user: AuthUser): Promise<void> {
  const doc = await findDonationRequestById(id);
  if (!doc) throw ApiError.notFound("Donation request not found");

  if (user.role !== "admin" && doc.requesterId !== user.id) {
    throw ApiError.forbidden("You can only delete your own donation requests");
  }

  if (doc.status !== "pending") {
    throw ApiError.conflict("Only pending requests can be deleted");
  }

  await deleteDonationRequest(id);
}

export async function updateDonationStatusService(
  id: string,
  status: "done" | "canceled",
  user: AuthUser,
): Promise<DonationRequestResponse> {
  const doc = await findDonationRequestById(id);
  if (!doc) throw ApiError.notFound("Donation request not found");

  if (doc.status !== "inprogress") {
    throw ApiError.conflict("Status can only be changed from inprogress to done or canceled");
  }

  const isOwner = doc.requesterId === user.id;
  const isAdminOrVolunteer = user.role === "admin" || user.role === "volunteer";

  if (!isOwner && !isAdminOrVolunteer) {
    throw ApiError.forbidden("You do not have permission to change this status");
  }

  const updated = await updateDonationRequest(id, { status });
  if (!updated) throw ApiError.notFound("Donation request not found");
  return toResponse(updated);
}

export async function donateService(
  id: string,
  user: AuthUser,
): Promise<DonationRequestResponse> {
  const doc = await findDonationRequestById(id);
  if (!doc) throw ApiError.notFound("Donation request not found");

  if (doc.requesterId === user.id) {
    throw ApiError.badRequest("You cannot donate to your own blood request");
  }

  const result = await donateToRequest(id, user.id, user.name, user.email);
  if (!result) {
    throw ApiError.conflict("This request is no longer available for donation (already claimed or not pending)");
  }
  return toResponse(result);
}

export async function getRecentRequestsService(userId: string): Promise<DonationRequestResponse[]> {
  const docs = await getRecentRequests(userId, 3);
  return docs.map(toResponse);
}

export async function getDonationRequestCountService(): Promise<number> {
  return countDonationRequests();
}
