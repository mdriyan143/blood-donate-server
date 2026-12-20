import { Router } from "express";
import { search } from "./donor.controller.js";

const router = Router();

router.get("/search", search);

export default router;
