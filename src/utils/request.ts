import { ObjectId } from "mongodb";
import { z } from "zod";
import { AppError, notFound } from "./AppError.js";

/** Parse untrusted input and turn Zod failures into a readable 400. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) fields[issue.path.join(".") || "body"] ??= issue.message;
  throw new AppError(400, Object.values(fields)[0] ?? "Invalid input", fields);
}

export function toObjectId(id: unknown, what = "Record"): ObjectId {
  if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) throw notFound(what);
  return new ObjectId(id);
}

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function toPage<T>(items: T[], total: number, page: number, limit: number): Page<T> {
  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
