import { Router } from "express";
import { search } from "./user.controller.js";

export const donorRouter = Router();

donorRouter.get("/search", search);
