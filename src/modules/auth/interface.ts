import type { ObjectId } from "mongodb";
import type { AuthUser } from "../users/interface.js";
import type { LoginInput, RegisterInput } from "./validation.js";

export type { LoginInput, RegisterInput };

/** Result of a successful registration or login. */
export interface AuthSessionResult {
  /** JWT (Better Auth JWT plugin) — also set as an httpOnly cookie. */
  token: string;
  user: AuthUser;
}

/** Raw `session` collection document written by Better Auth. */
export interface SessionDocument {
  /** Native ObjectId (adapter default) or string id — normalised via `String()`. */
  _id: ObjectId | string;
  token: string;
  userId: string;
  expiresAt: Date | string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}
