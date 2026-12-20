import { Router } from "express";
import { verifyRole, verifyToken } from "../../middleware/auth.js";
import { getMine, getOverview, getPublic, getTimeline } from "./stats.controller.js";

const router = Router();
const staff = [verifyToken, verifyRole("admin", "volunteer")];

router.get("/public", getPublic);
router.get("/mine", verifyToken, getMine);
router.get("/overview", staff, getOverview);
router.get("/timeline", staff, getTimeline);

export default router;
