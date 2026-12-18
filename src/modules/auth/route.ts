import { Router } from "express";
import { loginController, logoutController, meController, registerController } from "./controller.js";
import { requireAuth } from "../../middlewares/require-auth.js";

/**
 * Auth routes (public base path `/api/auth` — see AGENTS.md §23):
 *   POST /register  public  create user (role=donor, status=active enforced)
 *   POST /login     public  verify credentials → JWT + httpOnly cookie
 *   POST /logout    auth    revoke the bound session + clear cookie
 *   GET  /me        auth    current user straight from the database
 */
export const authRouter = Router();

authRouter.post("/register", registerController);
authRouter.post("/login", loginController);
authRouter.post("/logout", requireAuth, logoutController);
authRouter.get("/me", requireAuth, meController);
