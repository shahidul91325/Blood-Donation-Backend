import type { ObjectId } from "mongodb";
import type { AccountStatus, BloodGroup, Role } from "../../constants/index.js";

/**
 * Authenticated user shape as exposed by the API (never contains password
 * material — Better Auth keeps credentials in the `account` collection).
 * Field names mirror the frontend contract in `lib/types.ts`.
 */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  bloodGroup: BloodGroup | string;
  district: string;
  upazila: string;
  role: Role;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

/** Query parameters for `GET /api/users` (admin). */
export interface ListUsersQuery {
  page: number;
  limit: number;
  status?: AccountStatus;
}

/** Raw `user` collection document as written by Better Auth's Mongo adapter. */
export interface UserDocument {
  /** Native ObjectId (adapter default) or string id — normalised via `String()`. */
  _id: ObjectId | string;
  name: string;
  email: string;
  image?: string | null;
  bloodGroup: string;
  district: string;
  upazila: string;
  role: string;
  status: string;
  emailVerified?: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}
