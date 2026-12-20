import { Router } from "express";
import { verifyToken } from "../../middleware/auth.js";
import { checkout, confirm, getFunds } from "./fund.controller.js";

const router = Router();

router.get("/", verifyToken, getFunds);
router.post("/checkout", verifyToken, checkout);
router.post("/confirm", verifyToken, confirm);

export default router;
