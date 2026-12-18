import { Router } from "express";
import { requireAuth } from "../../middlewares/require-auth.js";
import { requireActive } from "../../middlewares/require-active.js";
import { requireRole } from "../../middlewares/require-role.js";
import { dashboardStatsController } from "./controller.js";

export const dashboardRouter = Router();

dashboardRouter.get(
  "/stats",
  requireAuth,
  requireActive,
  requireRole("admin", "volunteer"),
  dashboardStatsController,
);
