import { Router } from "express";
import { chatController } from "./controller.js";

export const chatbotRouter = Router();

chatbotRouter.post("/", chatController);
