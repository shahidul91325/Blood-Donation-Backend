import { Router } from "express";
import { requireAuth } from "../../middlewares/require-auth.js";
import { requireActive } from "../../middlewares/require-active.js";
import {
  createCheckoutController,
  listFundingController,
  myFundingController,
  totalFundingController,
  verifySessionController,
  webhookController,
} from "./controller.js";

export const paymentsRouter = Router();

paymentsRouter.post("/webhook", webhookController);
paymentsRouter.post("/checkout", requireAuth, requireActive, createCheckoutController);
paymentsRouter.post("/verify-session", verifySessionController);
paymentsRouter.get("/total", totalFundingController);
paymentsRouter.get("/", listFundingController);
paymentsRouter.get("/me", requireAuth, myFundingController);
