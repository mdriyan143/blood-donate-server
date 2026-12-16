import { Router } from "express";
import { z } from "zod";
import { db } from "../../lib/db.js";
import { requireAuth, requireRole } from "../../middlewares/auth.js";
import { limiter } from "../../middlewares/rateLimit.js";
import { notFound } from "../../utils/AppError.js";
import { paginationSchema, parse, toObjectId, toPage } from "../../utils/request.js";

const messageSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(60),
  email: z.email("Enter a valid email address").max(120),
  message: z.string().trim().min(10, "Write at least 10 characters").max(1500),
});

const messages = () => db.collection("contactMessages");

export const contactRouter = Router();

contactRouter.post("/", limiter(5, 10), async (req, res) => {
  await messages().insertOne({ ...parse(messageSchema, req.body), createdAt: new Date() });
  res.status(201).json({ message: "Message sent" });
});

contactRouter.get("/", requireAuth, requireRole("admin"), async (req, res) => {
  const { page, limit } = parse(paginationSchema, req.query);
  const [docs, total] = await Promise.all([
    messages()
      .find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    messages().countDocuments(),
  ]);
  res.json(toPage(docs.map(({ _id, ...d }) => ({ id: String(_id), ...d })), total, page, limit));
});

contactRouter.delete("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const { deletedCount } = await messages().deleteOne({ _id: toObjectId(req.params.id, "Message") });
  if (!deletedCount) throw notFound("Message");
  res.status(204).end();
});
