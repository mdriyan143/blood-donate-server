import { col } from "../../config/db.js";
import { httpError, toObjectId, toPage } from "../../utils/helpers.js";

const messages = () => col("contactMessages");

export async function saveMessage(data) {
  await messages().insertOne({ ...data, createdAt: new Date() });
}

export async function listMessages({ page, limit }) {
  const [docs, total] = await Promise.all([
    messages()
      .find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    messages().countDocuments(),
  ]);
  return toPage(docs.map(({ _id, ...d }) => ({ id: String(_id), ...d })), total, page, limit);
}

export async function deleteMessage(id) {
  const { deletedCount } = await messages().deleteOne({ _id: toObjectId(id, "Message") });
  if (!deletedCount) throw httpError(404, "Message not found");
}
