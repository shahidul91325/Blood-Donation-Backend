import type { Collection } from "mongodb";
import { getDatabase } from "../../config/database.js";
import { toMongoId } from "../../utils/mongo-id.js";
import type { SessionDocument } from "./interface.js";

/**
 * Auth repository — session persistence helpers.
 *
 * Better Auth owns session creation/revocation internally; these reads/deletes
 * exist so our JWT can be BOUND to a session (`sid` claim) and so logout can
 * revoke the exact session the token represents. The adapter stores the
 * session token in plain form (equality queries work) and generates native
 * ObjectId `_id`s, which `toMongoId` normalises for lookups.
 */

function sessions(): Collection<SessionDocument> {
  return getDatabase().collection<SessionDocument>("session");
}

/** Looks up a session id (as string) by its raw token — right after sign-in. */
export async function findSessionIdByToken(token: string): Promise<string | null> {
  const doc = await sessions().findOne({ token });
  return doc ? String(doc._id) : null;
}

export async function findSessionById(id: string): Promise<SessionDocument | null> {
  return sessions().findOne({ _id: toMongoId(id) });
}

/** Revokes a session (logout). Idempotent — deleting a missing id is fine. */
export async function deleteSessionById(id: string): Promise<void> {
  await sessions().deleteOne({ _id: toMongoId(id) });
}
