import type { Document, Filter } from "mongodb";
import type { Role, UserStatus } from "../../config/constants.js";
import { db } from "../../lib/db.js";
import { AppError, notFound } from "../../utils/AppError.js";
import { toObjectId, toPage } from "../../utils/request.js";

const users = () => db.collection("user");

export function toPublicUser(doc: Document) {
  return {
    id: String(doc._id),
    name: doc.name as string,
    email: doc.email as string,
    image: (doc.image ?? "") as string,
    bloodGroup: doc.bloodGroup as string,
    district: doc.district as string,
    upazila: doc.upazila as string,
    role: (doc.role ?? "donor") as Role,
    status: (doc.status ?? "active") as UserStatus,
    createdAt: doc.createdAt as Date,
  };
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function listUsers(query: { page: number; limit: number; status?: UserStatus; q?: string }) {
  const filter: Filter<Document> = {};
  if (query.status === "blocked") filter.status = "blocked";
  if (query.status === "active") filter.status = { $ne: "blocked" };
  if (query.q) {
    const pattern = { $regex: escapeRegex(query.q), $options: "i" };
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const [docs, total] = await Promise.all([
    users()
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    users().countDocuments(filter),
  ]);
  return toPage(docs.map(toPublicUser), total, query.page, query.limit);
}

export async function updateProfile(id: string, changes: Record<string, string>) {
  const doc = await users().findOneAndUpdate(
    { _id: toObjectId(id, "User") },
    { $set: { ...changes, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw notFound("User");
  return toPublicUser(doc);
}

/** Admin changes to another account. Admins cannot lock or demote themselves. */
export async function setUserField(actorId: string, targetId: string, change: { status: UserStatus } | { role: Role }) {
  if (actorId === targetId) throw new AppError(400, "You cannot change your own role or status");
  const doc = await users().findOneAndUpdate(
    { _id: toObjectId(targetId, "User") },
    { $set: { ...change, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw notFound("User");
  return toPublicUser(doc);
}

export async function searchDonors(query: {
  bloodGroup: string;
  district: string;
  upazila: string;
}) {
  const docs = await users()
    .find({ ...query, role: { $in: ["donor", "volunteer"] }, status: { $ne: "blocked" } })
    .sort({ name: 1 })
    .limit(100)
    .toArray();
  return docs.map(toPublicUser);
}
