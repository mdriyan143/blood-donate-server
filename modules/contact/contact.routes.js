import { Router } from "express";
import { verifyRole, verifyToken } from "../../middleware/auth.js";
import { limiter } from "../../middleware/limiter.js";
import { getMessages, remove, send } from "./contact.controller.js";

const router = Router();
const admin = [verifyToken, verifyRole("admin")];

// public, 5 messages per 10 minutes per IP
router.post("/", limiter(5, 10), send);
router.get("/", admin, getMessages);
router.delete("/:id", admin, remove);

export default router;
