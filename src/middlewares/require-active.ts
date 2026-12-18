import type { RequestHandler } from "express";
import { ApiError } from "../utils/api-error.js";

/**
 * Blocked-account guard. Must run AFTER `requireAuth`.
 *
 * Rejects every restricted operation attempted by a `blocked` user with 403.
 * Wired onto admin endpoints now; every mutating endpoint (donation requests,
 * profile updates, …) must include it as those features land.
 */
export const requireActive: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(ApiError.unauthorized());
    return;
  }
  if (req.user.status !== "active") {
    next(ApiError.forbidden("Your account is blocked. Contact an administrator."));
    return;
  }
  next();
};
