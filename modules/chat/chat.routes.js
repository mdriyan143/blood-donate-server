import { Router } from "express";
import { limiter } from "../../middleware/limiter.js";
import { chat } from "./chat.controller.js";

const router = Router();

// 15 messages per minute per IP
router.post("/", limiter(15), chat);

export default router;
