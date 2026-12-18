import type { Response } from "express";

/**
 * Reusable API response format shared with the frontend contract
 * (see AGENTS.md §23 — Proposed API Contract).
 *
 * Success: { success: true, data, meta? }
 * Error:   { success: false, message, errors? }
 */

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: PaginationMeta,
): Response {
  return res.status(statusCode).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
  });
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 500,
  errors?: Record<string, string[]>,
): Response {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
}
