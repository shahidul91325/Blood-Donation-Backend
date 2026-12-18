import type { NextFunction, Request, Response } from "express";
import { getAuth } from "../config/auth.js";
import { ApiError } from "../utils/api-error.js";
import { readAuthToken } from "../utils/cookie.js";
import { logger } from "../utils/logger.js";
import { findSessionById } from "../modules/auth/repository.js";
import { findUserById, toAuthUser } from "../modules/users/repository.js";

/**
 * Reusable authentication middleware (protects every private API).
 *
 * Verification chain — nothing is trusted until proven server-side:
 *   1. Read the JWT from `Authorization: Bearer` or the httpOnly cookie.
 *   2. Verify it with Better Auth's official JWT plugin (signature, issuer,
 *      audience, expiry) — invalid/expired tokens → 401.
 *   3. Require the session bound to the JWT's `sid` claim to still exist and
 *      be unexpired — logout revokes the session, killing the token too.
 *   4. Reload the user from the database by `sub` — role/status always come
 *      fresh from MongoDB, never from token claims or the request body.
 *
 * On success populates `req.user` and `req.sessionId`; failures propagate an
 * ApiError to the central error handler (401).
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = readAuthToken(req);
    if (!token) {
      throw ApiError.unauthorized("Authentication required");
    }

    const { payload } = await getAuth().api.verifyJWT({ body: { token } });
    if (!payload?.sub || !payload.sid) {
      throw ApiError.unauthorized("Session expired or invalid");
    }

    const sessionId = String(payload.sid);
    const session = await findSessionById(sessionId);
    if (!session) {
      throw ApiError.unauthorized("Session expired or invalid");
    }
    const expiresAt = session.expiresAt instanceof Date ? session.expiresAt : new Date(session.expiresAt);
    if (expiresAt.getTime() <= Date.now()) {
      throw ApiError.unauthorized("Session expired");
    }

    const userDoc = await findUserById(String(payload.sub));
    if (!userDoc) {
      throw ApiError.unauthorized("Session expired or invalid");
    }

    req.user = toAuthUser(userDoc);
    req.sessionId = sessionId;
    next();
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
      return;
    }
    // Anything else (Better Auth internals, DB hiccup) must not leak details.
    logger.warn("authentication failed", {
      path: req.path,
      reason: error instanceof Error ? error.message : String(error),
    });
    next(ApiError.unauthorized("Session expired or invalid"));
  }
}
