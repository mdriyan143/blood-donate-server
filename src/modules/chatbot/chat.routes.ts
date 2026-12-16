import { Router } from "express";
import { z } from "zod";
import { limiter } from "../../middlewares/rateLimit.js";
import { parse } from "../../utils/request.js";
import { reply } from "./chat.service.js";

const schema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1500) }))
    .min(1, "Ask a question")
    .max(12)
    .refine((m) => m.at(-1)?.role === "user", "The last message must be your question"),
});

export const chatRouter = Router();

chatRouter.post("/", limiter(15), async (req, res) => {
  res.json(await reply(parse(schema, req.body).messages));
});
