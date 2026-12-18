import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import { pingDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { sendError, sendSuccess } from "./utils/response.js";

/**
 * Express application factory.
 *
 * Middleware order matters:
 *   1. CORS (must run before parsing so preflights never 404)
 *   2. body parsing (JSON + url-encoded, size limited)
 *   3. routes          <- feature modules are registered here in later phases
 *   4. 404 handler
 *   5. central error handler (always last)
 */
export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");

  // CORS — only the real frontend origin, with credentials support.
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));

  // Parsers (task 7): JSON and URL-encoded bodies with a 1 mb cap.
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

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

  // 404 + central error handling (tasks 8 and 9).
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
