import type { RequestHandler } from "express";
import { ApiError } from "../utils/api-error.js";
import type { Role } from "../constants/index.js";

/**
 * Role-based authorization middleware (factory).
 *
 * Must run AFTER `requireAuth`. Compares the database-backed role on
 * `req.user` (never client-supplied) against the allowed roles; mismatches
 * are rejected with 403. Usage:
 *   router.get("/users", requireAuth, requireRole("admin"), handler)
 */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(ApiError.unauthorized());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(ApiError.forbidden("You do not have permission to perform this action"));
      return;
    }
    next();
  };
}
