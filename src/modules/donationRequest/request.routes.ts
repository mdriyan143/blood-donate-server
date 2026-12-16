import { Router } from "express";
import { requireActive, requireAuth, requireRole } from "../../middlewares/auth.js";
import * as controller from "./request.controller.js";

export const requestRouter = Router();

requestRouter.get("/pending", controller.listPending);

requestRouter.use(requireAuth);
requestRouter.get("/mine", controller.listMine);
requestRouter.get("/", requireRole("admin", "volunteer"), controller.listAll);
requestRouter.post("/", requireActive, controller.create);
requestRouter.get("/:id", controller.getOne);
requestRouter.patch("/:id", controller.update);
requestRouter.delete("/:id", controller.remove);
requestRouter.patch("/:id/donate", requireActive, controller.donate);
requestRouter.patch("/:id/status", controller.close);
