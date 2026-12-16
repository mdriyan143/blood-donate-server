import { Router } from "express";
import { districts } from "./geo.service.js";

export const geoRouter = Router();

geoRouter.get("/", (_req, res) => {
  res.set("Cache-Control", "public, max-age=86400").json(districts);
});
