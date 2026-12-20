import { checkOneOf } from "../../utils/validate.js";
import * as stats from "./stats.service.js";

// GET /api/stats/public
export async function getPublic(req, res) {
  res.json(await stats.publicStats());
}

// GET /api/stats/mine   (my requests per status)
export async function getMine(req, res) {
  res.json(await stats.statusBreakdown(req.user.id));
}

// GET /api/stats/overview   (volunteer, admin)
export async function getOverview(req, res) {
  res.json(await stats.overview());
}

// GET /api/stats/timeline?range=daily|weekly|monthly   (volunteer, admin)
export async function getTimeline(req, res) {
  const range = checkOneOf(req.query.range, ["daily", "weekly", "monthly"], "Range must be daily, weekly or monthly") ?? "daily";
  res.json(await stats.timeline(range));
}
