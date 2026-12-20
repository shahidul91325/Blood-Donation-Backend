import type { Request, Response } from "express";

/**
 * Session cookie helpers.
 *
 * The Better Auth JWT is delivered to the browser as an httpOnly cookie so
 * JavaScript can never read the token ("never expose auth secrets"), while
 * `Authorization: Bearer` remains supported for API clients (curl/tests).
 * `requireAuth` accepts either form.
 *
 * SameSite=None; Secure is used in all environments so the cookie is sent on
 * cross-origin requests from the frontend (`localhost:3000` → `localhost:5000`
 * in dev, Vercel → Render in production). SameSite=Lax would block the cookie
 * on cross-origin XHR/fetch requests, causing `apiGet("/auth/me")` to return
 * 401 and the dashboard to redirect to `/login` even after a successful login.
 * Secure is required by the SameSite=None spec; browsers allow Secure cookies
 * on localhost over HTTP, and production is HTTPS.
 */

export const AUTH_COOKIE_NAME = "bd_token";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // matches session + JWT expiry (7 days)

function buildCookie(value: string, maxAge: number): string {
  const parts = [
    `${AUTH_COOKIE_NAME}=${value}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${maxAge}`,
    "SameSite=None",
    "Secure",
  ];
  return parts.join("; ");
}

export function setAuthCookie(res: Response, token: string): void {
  res.setHeader("Set-Cookie", buildCookie(token, MAX_AGE_SECONDS));
}

export function clearAuthCookie(res: Response): void {
  res.setHeader("Set-Cookie", buildCookie("", 0));
}

/** Extracts the JWT from `Authorization: Bearer …` or the session cookie. */
export function readAuthToken(req: Request): string | null {
  const authorization = req.headers.authorization;
  if (authorization?.startsWith("Bearer ")) {
    const token = authorization.slice("Bearer ".length).trim();
    return token.length > 0 ? token : null;
  }

  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const separatorIndex = part.indexOf("=");
    if (separatorIndex === -1) continue;
    const name = part.slice(0, separatorIndex).trim();
    if (name === AUTH_COOKIE_NAME) {
      const value = part.slice(separatorIndex + 1).trim();
      return value.length > 0 ? decodeURIComponent(value) : null;
    }
  }
  return null;
}
