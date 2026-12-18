import type { ErrorRequestHandler, Request, Response } from "express";
import { ZodError } from "zod";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { sendError } from "../utils/response.js";

/**
 * Centralised error handler — must be registered last.
 *
 * Handles:
 * - ApiError            -> its own status code + message (+ field errors)
 * - ZodError            -> 400 with { field: [messages] }
 * - body-parser failures -> 400 for malformed JSON / oversized payloads
 * - anything else       -> 500 with a generic message (details go to the
 *                          logs only; internal messages are never exposed)
 */

function formatZodErrors(error: ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_";
    const bucket = errors[key];
    if (bucket) bucket.push(issue.message);
    else errors[key] = [issue.message];
  }
  return errors;
}

function isBodyParserError(err: unknown): err is SyntaxError & { status?: number; type?: string } {
  if (!(err instanceof SyntaxError)) return false;
  const candidate = err as SyntaxError & { status?: number; type?: string };
  return candidate.status === 400 || candidate.type === "entity.parse.failed";
}

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next,
) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const requestContext = { method: req.method, path: req.path };

  if (err instanceof ApiError) {
    logger.warn("request rejected", { ...requestContext, status: err.statusCode, reason: err.message });
    sendError(res, err.message, err.statusCode, err.errors);
    return;
  }

  if (err instanceof ZodError) {
    logger.warn("validation failed", { ...requestContext, issues: err.issues.length });
    sendError(res, "Validation failed", 400, formatZodErrors(err));
    return;
  }

  if (isBodyParserError(err)) {
    logger.warn("invalid request body", { ...requestContext, reason: err.type ?? "parse error" });
    sendError(res, "Invalid JSON payload", 400);
    return;
  }

  logger.error("unhandled error", {
    ...requestContext,
    error: err instanceof Error ? { name: err.name, message: err.message } : String(err),
  });
  sendError(res, "Internal server error", 500);
};
