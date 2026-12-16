import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.js";
import * as controller from "./user.controller.js";

export const userRouter = Router();

userRouter.get("/me", requireAuth, controller.getMe);
userRouter.patch("/me", requireAuth, controller.updateMe);
userRouter.get("/", requireAuth, requireRole("admin"), controller.list);
userRouter.patch("/:id/status", requireAuth, requireRole("admin"), controller.changeStatus);
userRouter.patch("/:id/role", requireAuth, requireRole("admin"), controller.changeRole);
