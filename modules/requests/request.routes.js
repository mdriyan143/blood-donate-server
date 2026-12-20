import { Router } from "express";
import { verifyActive, verifyRole, verifyToken } from "../../middleware/auth.js";
import { create, donate, getAll, getMine, getOne, getPending, remove, setStatus, update } from "./request.controller.js";

const router = Router();

router.get("/pending", getPending);
router.get("/mine", verifyToken, getMine);
router.get("/", verifyToken, verifyRole("admin", "volunteer"), getAll);
router.post("/", verifyToken, verifyActive, create);
router.get("/:id", verifyToken, getOne);
router.patch("/:id", verifyToken, update);
router.delete("/:id", verifyToken, remove);
router.patch("/:id/donate", verifyToken, verifyActive, donate);
router.patch("/:id/status", verifyToken, setStatus);

export default router;
