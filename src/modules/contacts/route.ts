import { Router } from "express";
import { createContactController } from "./controller.js";

export const contactsRouter = Router();

contactsRouter.post("/", createContactController);
