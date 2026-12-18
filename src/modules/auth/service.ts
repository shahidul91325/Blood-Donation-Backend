import type { IncomingHttpHeaders } from "node:http";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../../config/auth.js";
import { ApiError } from "../../utils/api-error.js";
import { logger } from "../../utils/logger.js";
import { deleteSessionById, findSessionIdByToken } from "./repository.js";
import { findUserById, toAuthUser } from "../users/repository.js";
import type { AuthSessionResult, LoginInput, RegisterInput } from "./interface.js";

/**
 * Auth service — all Better Auth interactions live here.
 *
 * Flow (registration and login are symmetric):
 *   1. Better Auth validates credentials and creates a session record.
 *   2. We look up the created session id and sign a JWT (official JWT plugin)
 *      with `sub` = user id and `sid` = session id.
 *   3. The JWT is returned to the caller AND set as an httpOnly cookie by the
 *      controller. Protected APIs verify the JWT and then require the bound
 *      session to still exist — so logout revokes access server-side.
 *
 * Client-supplied roles/ids are never read: Better Auth forces
 * role=donor/status=active on create (input:false + defaults), and every
 * authenticated request reloads the user from the database.
 */

/** Shape of errors thrown by Better Auth's server API (duck-typed guard —
 * the class identity differs between entry points, so never use instanceof). */
interface AuthApiErrorLike {
  status?: number;
  statusCode?: number;
  message?: string;
  body?: { code?: string; message?: string };
}

function isAuthApiError(error: unknown): error is AuthApiErrorLike {
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as AuthApiErrorLike;
  return typeof candidate.statusCode === "number" || typeof candidate.status === "number";
}

/** Translates Better Auth errors into our API envelope (see AGENTS.md §10). */
function rethrowAuthError(error: unknown): never {
  // Our own ApiError must pass through untouched (it also has a statusCode).
  if (error instanceof ApiError) {
    throw error;
  }
  if (isAuthApiError(error)) {
    const status = error.statusCode ?? error.status ?? 500;
    const code = error.body?.code;
    const message = error.body?.message ?? error.message;

    // Security-relevant rejections are logged (status/code only — no secrets).
    logger.warn("better-auth request rejected", { status, code });

    if (code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      throw ApiError.badRequest("An account with this email already exists", {
        email: ["This email is already registered"],
      });
    }
    if (status === 401 || code === "INVALID_EMAIL_OR_PASSWORD") {
      throw ApiError.unauthorized("Invalid email or password");
    }
    if (status >= 400 && status < 500) {
      throw ApiError.badRequest(message ?? "Invalid authentication request");
    }
    // 5xx: log server-side, never leak the internal message to the client.
    logger.error("better-auth request failed", { status, code });
    throw new ApiError(500, "Internal server error");
  }
  throw error;
}

/** Signs the JWT that represents a freshly created Better Auth session. */
async function issueJwtForSession(sessionToken: string, userId: string): Promise<string> {
  const sessionId = await findSessionIdByToken(sessionToken);
  if (!sessionId) {
    logger.error("session record missing after sign-in", { userId });
    throw new ApiError(500, "Could not create a session");
  }

  const { token } = await getAuth().api.signJWT({
    body: { payload: { sub: userId, sid: sessionId } },
  });
  return token;
}

async function toResult(sessionToken: string, userId: string): Promise<AuthSessionResult> {
  const token = await issueJwtForSession(sessionToken, userId);
  const userDoc = await findUserById(userId);
  if (!userDoc) {
    logger.error("user record missing after authentication", { userId });
    throw ApiError.unauthorized("Invalid credentials");
  }
  return { token, user: toAuthUser(userDoc) };
}

export async function registerUser(input: RegisterInput, headers: IncomingHttpHeaders): Promise<AuthSessionResult> {
  try {
    const result = await getAuth().api.signUpEmail({
      body: {
        name: input.name,
        email: input.email.toLowerCase(),
        password: input.password,
        ...(input.avatar ? { image: input.avatar } : {}),
        bloodGroup: input.bloodGroup,
        district: input.district,
        upazila: input.upazila,
      },
      headers: fromNodeHeaders(headers),
    });

    if (!result.token) {
      // Only possible when auto sign-in is disabled — it is not, by config.
      throw new ApiError(500, "Registration did not create a session");
    }
    return await toResult(result.token, String(result.user.id));
  } catch (error) {
    rethrowAuthError(error);
  }
}

export async function loginUser(input: LoginInput, headers: IncomingHttpHeaders): Promise<AuthSessionResult> {
  try {
    const result = await getAuth().api.signInEmail({
      body: {
        email: input.email.toLowerCase(),
        password: input.password,
      },
      headers: fromNodeHeaders(headers),
    });
    return await toResult(result.token, String(result.user.id));
  } catch (error) {
    rethrowAuthError(error);
  }
}

/** Revokes the Better Auth session bound to the caller's JWT (logout). */
export async function logoutUser(sessionId: string): Promise<void> {
  await deleteSessionById(sessionId);
}
