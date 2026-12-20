import { ObjectId } from "mongodb";

// an error with a status code. index.js sends it back as JSON: { message }
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// turns an id from the URL into an ObjectId, or a 404 when it is not a valid id
export function toObjectId(id, what = "Record") {
  if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) throw httpError(404, `${what} not found`);
  return new ObjectId(id);
}

// ?page=2&limit=10  ->  { page: 2, limit: 10 } (page 1+, limit 1 to 50)
export function getPaging(query) {
  const page = Math.min(10000, Math.max(1, parseInt(query.page, 10) || 1));
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  return { page, limit };
}

export const toPage = (items, total, page, limit) => ({
  items,
  total,
  page,
  limit,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
