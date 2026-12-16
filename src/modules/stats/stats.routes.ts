import { Router } from "express";
import { z } from "zod";
import { currentUser, requireAuth, requireRole } from "../../middlewares/auth.js";
import { parse } from "../../utils/request.js";
import * as service from "./stats.service.js";

const timelineSchema = z.object({ range: z.enum(["daily", "weekly", "monthly"]).default("daily") });

export const statsRouter = Router();

statsRouter.get("/public", async (_req, res) => {
  res.json(await service.publicSummary());
});

statsRouter.get("/mine", requireAuth, async (req, res) => {
  res.json(await service.statusBreakdown(currentUser(req).id));
});

statsRouter.get("/overview", requireAuth, requireRole("admin", "volunteer"), async (_req, res) => {
  res.json(await service.overview());
});

statsRouter.get("/timeline", requireAuth, requireRole("admin", "volunteer"), async (req, res) => {
  res.json(await service.timeline(parse(timelineSchema, req.query).range));
});
