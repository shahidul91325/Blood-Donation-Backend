import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/api-error.js";

/** Catches every request that no route matched and forwards it as a 404 ApiError. */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  void req;
  next(ApiError.notFound(`Endpoint not found: ${req.method} ${req.path}`));
}
