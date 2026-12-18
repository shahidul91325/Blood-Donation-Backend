import type { Request, Response } from "express";
import { loginUser, logoutUser, registerUser } from "./service.js";
import { loginSchema, registerSchema } from "./validation.js";
import { sendSuccess } from "../../utils/response.js";
import { clearAuthCookie, setAuthCookie } from "../../utils/cookie.js";

/**
 * Auth controllers — thin layer: Zod validation → service → envelope +
 * httpOnly session cookie. Errors (ZodError / ApiError) propagate to the
 * central error handler.
 */

export async function registerController(req: Request, res: Response): Promise<void> {
  const input = registerSchema.parse(req.body);
  const result = await registerUser(input, req.headers);
  setAuthCookie(res, result.token);
  sendSuccess(res, result, 201);
}

export async function loginController(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body);
  const result = await loginUser(input, req.headers);
  setAuthCookie(res, result.token);
  sendSuccess(res, result, 200);
}

export async function logoutController(req: Request, res: Response): Promise<void> {
  // requireAuth guarantees sessionId; the guard keeps the handler total.
  if (req.sessionId) {
    await logoutUser(req.sessionId);
  }
  clearAuthCookie(res);
  sendSuccess(res, { message: "Logged out successfully" }, 200);
}

export function meController(req: Request, res: Response): Promise<void> | void {
  // `req.user` was loaded from the database by requireAuth — never from
  // client-supplied data.
  sendSuccess(res, req.user, 200);
}
