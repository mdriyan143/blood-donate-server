import { col } from "../../config/db.js";
import { DONATION_STATUSES, TIMEZONE } from "../../utils/constants.js";
import { dayKey, fromDhaka, toDhaka } from "../../utils/date.js";
import { totalFunding } from "../funds/fund.service.js";

// counts documents grouped by one field. Example: { O+: 4, A+: 2 }
async function countBy(collection, field, match) {
  const rows = await col(collection)
    .aggregate([{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }])
    .toArray();
  return Object.fromEntries(rows.map((r) => [r._id, r.count]));
}

// requests per status, with 0 for the missing ones
export async function statusBreakdown(requesterId) {
  const counts = await countBy("donationRequests", "status", requesterId ? { requesterId } : {});
  return Object.fromEntries(DONATION_STATUSES.map((s) => [s, counts[s] ?? 0]));
}

// numbers that are safe for the home page
export async function publicStats() {
  const [donorsByGroup, pending, fulfilled] = await Promise.all([
    countBy("user", "bloodGroup", { role: { $in: ["donor", "volunteer"] }, status: { $ne: "blocked" } }),
    col("donationRequests").countDocuments({ status: "pending" }),
    col("donationRequests").countDocuments({ status: "done" }),
  ]);
  return { donorsByGroup, pending, fulfilled };
}

// totals for the volunteer and admin dashboard
export async function overview() {
  const [totalDonors, totalRequests, funding, byStatus, requestsByGroup] = await Promise.all([
    col("user").countDocuments({ role: "donor" }),
    col("donationRequests").countDocuments(),
    totalFunding(),
    statusBreakdown(),
    countBy("donationRequests", "bloodGroup", {}),
  ]);
  return { totalDonors, totalRequests, totalFunding: funding, byStatus, requestsByGroup };
}

// start of each chart bucket (Dhaka time), oldest first
function bucketStarts(range) {
  const today = toDhaka();
  const y = today.getUTCFullYear();
  const m = today.getUTCMonth();
  const d = today.getUTCDate();

  if (range === "monthly") return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m - 11 + i, 1)));
  if (range === "daily") return Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(y, m, d - 13 + i)));

  // weeks start on Sunday, like the Bangladeshi working week
  const sunday = d - today.getUTCDay();
  return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m, sunday - 77 + i * 7)));
}

// requests created per day, week or month
export async function timeline(range) {
  const starts = bucketStarts(range);
  const unit = range === "daily" ? "day" : range === "weekly" ? "week" : "month";

  const rows = await col("donationRequests")
    .aggregate([
      { $match: { createdAt: { $gte: fromDhaka(starts[0]) } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              timezone: TIMEZONE,
              date: { $dateTrunc: { date: "$createdAt", unit, timezone: TIMEZONE, startOfWeek: "sunday" } },
            },
          },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const counts = new Map(rows.map((r) => [r._id, r.count]));
  return starts.map((start) => ({ start: dayKey(start), count: counts.get(dayKey(start)) ?? 0 }));
}
