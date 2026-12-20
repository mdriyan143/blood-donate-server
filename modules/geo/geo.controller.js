import { districts } from "./geo.service.js";

// GET /api/geo   (all districts and their upazilas)
export function getGeo(req, res) {
  res.set("Cache-Control", "public, max-age=86400").json(districts);
}
