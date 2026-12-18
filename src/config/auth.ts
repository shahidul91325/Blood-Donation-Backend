import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins/jwt";
import { env } from "./env.js";
import { getDatabase } from "./database.js";
import { DEFAULT_ROLE, DEFAULT_STATUS } from "../constants/index.js";

/**
 * Better Auth configuration (Phase 3 — authentication & authorization).
 *
 * Design decisions (documented in AGENTS.md §7):
 * - Credentials only: email/password sign-in. No email verification, no
 *   password reset, no social login (explicitly excluded by the assignment).
 * - `role` and `status` are declared with `input: false` + a default value, so
 *   the framework REPLACES any client-supplied value with donor/active during
 *   sign-up (never trust client-supplied roles). Admin accounts are created by
 *   editing the database directly, which bypasses this hook by design.
 * - `bloodGroup`, `district`, `upazila` are required inputs of registration
 *   (validated by the module's Zod schema before Better Auth sees them).
 * - The official JWT plugin signs access tokens (EdDSA/JWKS, keys stored
 *   encrypted in MongoDB and derived from BETTER_AUTH_SECRET). Protected APIs
 *   verify tokens with the same plugin — this is the "JWT verification as
 *   required by the actual integration".
 * - Session lifetime and JWT expiry both match (7 days) so cookie, session
 *   record, and JWT expire together.
 *
 * The instance is created lazily on first use (after the database connects)
 * because the MongoDB adapter needs the live `Db`.
 */

const SEVEN_DAYS_SECONDS = 60 * 60 * 24 * 7;

function createAuth() {
  return betterAuth({
    appName: "Blood Donation Application",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: mongodbAdapter(getDatabase()),
    emailAndPassword: {
      enabled: true,
      // Email verification is explicitly NOT required by the assignment.
      requireEmailVerification: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: DEFAULT_ROLE,
          input: false, // clients can never set a role at sign-up
        },
        status: {
          type: "string",
          required: true,
          defaultValue: DEFAULT_STATUS,
          input: false, // clients can never set a status at sign-up
        },
        bloodGroup: { type: "string", required: true },
        district: { type: "string", required: true },
        upazila: { type: "string", required: true },
      },
    },
    session: {
      expiresIn: SEVEN_DAYS_SECONDS,
    },
    plugins: [
      jwt({
        jwt: {
          // Keep JWT expiry aligned with the session lifetime.
          expirationTime: "7d",
        },
      }),
    ],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

let instance: AuthInstance | null = null;

/** Memoised Better Auth instance. Must be called after `connectDatabase()`. */
export function getAuth(): AuthInstance {
  if (!instance) {
    instance = createAuth();
  }
  return instance;
}
