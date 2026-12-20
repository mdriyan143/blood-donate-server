import { col } from "../../config/db.js";
import { escapeRegex, httpError, toObjectId, toPage } from "../../utils/helpers.js";

const users = () => col("user");

export const toPublicUser = (doc) => ({
  id: String(doc._id),
  name: doc.name,
  email: doc.email,
  image: doc.image ?? "",
  bloodGroup: doc.bloodGroup,
  district: doc.district,
  upazila: doc.upazila,
  role: doc.role ?? "donor",
  status: doc.status ?? "active",
  createdAt: doc.createdAt,
});

// role and email can never change here
export async function updateProfile(userId, changes) {
  const doc = await users().findOneAndUpdate(
    { _id: toObjectId(userId, "User") },
    { $set: { ...changes, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw httpError(404, "User not found");
  return toPublicUser(doc);
}

export async function listUsers({ page, limit, status, q }) {
  const filter = {};
  if (status === "blocked") filter.status = "blocked";
  if (status === "active") filter.status = { $ne: "blocked" };
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const [docs, total] = await Promise.all([
    users()
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    users().countDocuments(filter),
  ]);
  return toPage(docs.map(toPublicUser), total, page, limit);
}

// admins change another account, never their own role or status
export async function changeUser(adminId, targetId, change) {
  if (adminId === targetId) throw httpError(400, "You cannot change your own role or status");
  const doc = await users().findOneAndUpdate(
    { _id: toObjectId(targetId, "User") },
    { $set: { ...change, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!doc) throw httpError(404, "User not found");
  return toPublicUser(doc);
}
