import { Router } from "express";
import { verifyRole, verifyToken } from "../../middleware/auth.js";
import { getMe, getUsers, setRole, setStatus, updateMe } from "./user.controller.js";

const router = Router();
const admin = [verifyToken, verifyRole("admin")];

router.get("/me", verifyToken, getMe);
router.patch("/me", verifyToken, updateMe);
router.get("/", admin, getUsers);
router.patch("/:id/status", admin, setStatus);
router.patch("/:id/role", admin, setRole);

export default router;
