import { DONATION_STATUSES, TIMEZONE, type DonationStatus } from "../../config/constants.js";
import { db } from "../../lib/db.js";
import { dayKey, fromDhaka, toDhaka } from "../../utils/date.js";
import { totalFunding } from "../funding/funding.service.js";

export type Range = "daily" | "weekly" | "monthly";

const users = () => db.collection("user");
const requests = () => db.collection("donationRequests");

async function countBy(field: string, match: Record<string, unknown>, collection = requests()) {
  const rows = await collection
    .aggregate<{ _id: string; count: number }>([{ $match: match }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }])
    .toArray();
  return Object.fromEntries(rows.map((r) => [r._id, r.count])) as Record<string, number>;
}

export async function statusBreakdown(requesterId?: string) {
  const counts = await countBy("status", requesterId ? { requesterId } : {});
  return Object.fromEntries(DONATION_STATUSES.map((s) => [s, counts[s] ?? 0])) as Record<DonationStatus, number>;
}

export async function overview() {
  const [totalDonors, totalRequests, funding, byStatus, requestsByGroup] = await Promise.all([
    users().countDocuments({ role: "donor" }),
    requests().countDocuments(),
    totalFunding(),
    statusBreakdown(),
    countBy("bloodGroup", {}),
  ]);
  return { totalDonors, totalRequests, totalFunding: funding, byStatus, requestsByGroup };
}

/** Numbers that are safe to show on the public home page. */
export async function publicSummary() {
  const [donorsByGroup, pending, fulfilled] = await Promise.all([
    countBy("bloodGroup", { role: { $in: ["donor", "volunteer"] }, status: { $ne: "blocked" } }, users()),
    requests().countDocuments({ status: "pending" }),
    requests().countDocuments({ status: "done" }),
  ]);
  return { donorsByGroup, pending, fulfilled };
}

/** Start of each bucket (Dhaka wall clock), oldest first. */
export function buckets(range: Range, now = new Date()): Date[] {
  const today = toDhaka(now);
  const y = today.getUTCFullYear();
  const m = today.getUTCMonth();
  const d = today.getUTCDate();

  if (range === "monthly") return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m - 11 + i, 1)));
  if (range === "daily") return Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(y, m, d - 13 + i)));

  // Weeks start on Sunday, matching the Bangladeshi working week.
  const sunday = d - today.getUTCDay();
  return Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m, sunday - 77 + i * 7)));
}

export async function timeline(range: Range) {
  const starts = buckets(range);
  const unit = range === "daily" ? "day" : range === "weekly" ? "week" : "month";

  const rows = await requests()
    .aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: fromDhaka(starts[0]!) } } },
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
