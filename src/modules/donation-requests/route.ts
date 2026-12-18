import { Router } from "express";
import { requireAuth } from "../../middlewares/require-auth.js";
import { requireActive } from "../../middlewares/require-active.js";
import { requireRole } from "../../middlewares/require-role.js";
import {
  createDonationRequestController,
  deleteDonationRequestController,
  donateController,
  getAllDonationRequestsController,
  getDonationRequestByIdController,
  getMyDonationRequestsController,
  getPublicDonationRequestsController,
  getRecentRequestsController,
  updateDonationRequestController,
  updateDonationStatusController,
} from "./controller.js";

export const donationRequestsRouter = Router();

donationRequestsRouter.get("/public", getPublicDonationRequestsController);

donationRequestsRouter.get("/mine", requireAuth, getMyDonationRequestsController);
donationRequestsRouter.get("/recent", requireAuth, getRecentRequestsController);
donationRequestsRouter.post("/", requireAuth, requireActive, createDonationRequestController);

donationRequestsRouter.get(
  "/all",
  requireAuth,
  requireActive,
  requireRole("admin", "volunteer"),
  getAllDonationRequestsController,
);

donationRequestsRouter.get("/:id", requireAuth, getDonationRequestByIdController);
donationRequestsRouter.patch("/:id", requireAuth, requireActive, updateDonationRequestController);
donationRequestsRouter.delete("/:id", requireAuth, requireActive, deleteDonationRequestController);
donationRequestsRouter.patch("/:id/status", requireAuth, requireActive, updateDonationStatusController);
donationRequestsRouter.patch("/:id/donate", requireAuth, requireActive, donateController);
