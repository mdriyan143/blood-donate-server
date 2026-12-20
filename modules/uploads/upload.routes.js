import { Router } from "express";
import multer from "multer";
import { limiter } from "../../middleware/limiter.js";
import { uploadAvatar } from "./upload.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

router.post("/avatar", limiter(10, 10), upload.single("image"), uploadAvatar);

export default router;
