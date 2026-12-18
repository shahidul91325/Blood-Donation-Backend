import type { AuthUser } from "../modules/users/interface.js";

/**
 * Express request augmentation (Phase 3).
 *
 * `user` is populated exclusively by `requireAuth` after a successful JWT +
 * session + database lookup — it is never taken from client-supplied data.
 * `sessionId` is the Better Auth session document id bound into the JWT `sid`
 * claim; it lets logout revoke the exact session the token represents.
 */
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      sessionId?: string;
    }
  }
}

export {};
