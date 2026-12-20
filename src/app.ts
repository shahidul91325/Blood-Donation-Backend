import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import lusca from "lusca";
import { pingDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { apiRateLimiter, authRateLimiter } from "./middlewares/rate-limit.js";
import { authRouter } from "./modules/auth/route.js";
import { chatbotRouter } from "./modules/chatbot/route.js";
import { contactsRouter } from "./modules/contacts/route.js";
import { dashboardRouter } from "./modules/dashboard/route.js";
import { donationRequestsRouter } from "./modules/donation-requests/route.js";
import { paymentsRouter } from "./modules/payments/route.js";
import { usersRouter, donorsRouter } from "./modules/users/route.js";
import { sendError, sendSuccess } from "./utils/response.js";

/**
 * Express application factory.
 *
 * Middleware order matters:
 *   1. Security headers (lusca)
 *   2. CORS (must run before parsing so preflights never 404)
 *   3. body parsing (JSON + url-encoded, size limited)
 *   4. feature module routes (auth, users, … registered here per phase)
 *   5. 404 handler
 *   6. central error handler (always last)
 */
export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");

  app.use(
    lusca({
      csrf: false,
      xframe: "SAMEORIGIN",
      hsts: { maxAge: 31536000, includeSubDomains: true },
      nosniff: true,
      referrerPolicy: "strict-origin-when-cross-origin",
      csp: {
        policy: {
          "default-src": "'self'",
          "base-uri": "'self'",
          "object-src": "'none'",
          "frame-ancestors": "'none'",
        },
      },
    }),
  );
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));

  // Stripe webhook needs raw body — register BEFORE JSON parser.
  app.post("/api/payments/webhook", express.raw({ type: "application/json" }));

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  app.use("/api/", apiRateLimiter);
  app.use("/api/auth/login", authRateLimiter);
  app.use("/api/auth/register", authRateLimiter);

  // ------------------------------------------------------------------
  // Health check (task 10)
  // ------------------------------------------------------------------
  app.get("/api/health", async (_req: Request, res: Response) => {
    const databaseUp = await pingDatabase();

    if (!databaseUp) {
      sendError(res, "Database unavailable", 503);
      return;
    }

    sendSuccess(res, {
      status: "ok",
      database: "connected",
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // ------------------------------------------------------------------
  // Feature modules (Phase 3: authentication + user listing)
  // ------------------------------------------------------------------
  app.use("/api/auth", authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/donors", donorsRouter);
  app.use("/api/donation-requests", donationRequestsRouter);
  app.use("/api/payments", paymentsRouter);
  app.use("/api/dashboard", dashboardRouter);
  app.use("/api/chatbot", chatbotRouter);
  app.use("/api/contacts", contactsRouter);

  // 404 + central error handling.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
