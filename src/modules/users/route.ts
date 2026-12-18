import { Router } from "express";
import {
  getProfileController,
  listUsersController,
  searchDonorsController,
  updateProfileController,
  updateUserRoleController,
  updateUserStatusController,
} from "./controller.js";
import { requireAuth } from "../../middlewares/require-auth.js";
import { requireActive } from "../../middlewares/require-active.js";
import { requireRole } from "../../middlewares/require-role.js";

export const usersRouter = Router();

usersRouter.get("/me", requireAuth, getProfileController);
usersRouter.patch("/me", requireAuth, requireActive, updateProfileController);

usersRouter.get("/", requireAuth, requireActive, requireRole("admin"), listUsersController);
usersRouter.patch("/:id/status", requireAuth, requireActive, requireRole("admin"), updateUserStatusController);
usersRouter.patch("/:id/role", requireAuth, requireActive, requireRole("admin"), updateUserRoleController);

export const donorsRouter = Router();
donorsRouter.get("/search", searchDonorsController);
