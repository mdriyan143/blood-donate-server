import { Router } from "express";
import { getGeo } from "./geo.controller.js";

const router = Router();

router.get("/", getGeo);

export default router;
