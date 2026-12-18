import { config } from "dotenv";
import { z } from "zod";

config();

/**
 * Central environment validation (Zod v4).
 *
 * Rules:
 * - Empty strings are treated as "not set" so defaults apply.
 * - On failure the process exits immediately (fail fast) printing only
 *   variable names and issue codes — values are never printed.
 * - Better Auth credentials (BETTER_AUTH_SECRET / BETTER_AUTH_URL) are
 *   required since Phase 3. Secrets needed by later phases (Stripe, Gemini,
 *   ImageBB) stay optional; tighten them to `.min(1)` when their module lands.
 */

const emptyToUndefined = (value: unknown): unknown => (value === "" ? undefined : value);

const envSchema = z.object({
  // Server
  NODE_ENV: z.preprocess(emptyToUndefined, z.enum(["development", "test", "production"]).default("development")),
  PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().max(65535).default(5000)),
  FRONTEND_URL: z.preprocess(emptyToUndefined, z.url().default("http://localhost:3000")),

  // Database
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  DB_NAME: z.preprocess(emptyToUndefined, z.string().min(1).default("blood-donation")),

  // Authentication (required since Phase 3 — Better Auth + JWT plugin)
  BETTER_AUTH_SECRET: z.preprocess(emptyToUndefined, z.string().min(1, "BETTER_AUTH_SECRET is required")),
  BETTER_AUTH_URL: z.preprocess(emptyToUndefined, z.url("BETTER_AUTH_URL must be a valid URL")),

  // Image hosting (required from the registration phase onwards)
  IMAGEBB_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),

  // Payments — Stripe is the only gateway (required from the funding phase onwards)
  STRIPE_SECRET_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  STRIPE_WEBHOOK_SECRET: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  STRIPE_CURRENCY: z.preprocess(emptyToUndefined, z.string().min(3).max(10).default("bdt")),

  // AI chatbot (required from the chatbot phase onwards)
  GEMINI_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "environment"}:${issue.code}`)
    .join(", ");
  console.error(`[env] Invalid environment configuration -> ${problems}`);
  console.error("[env] Fix the listed variables in .env (see .env.example). Values are never printed.");
  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof envSchema>;
