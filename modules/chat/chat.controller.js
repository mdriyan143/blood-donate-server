import { reply } from "./chat.service.js";
import { cleanMessages } from "./chat.validation.js";

// POST /api/chat   (public)
export async function chat(req, res) {
  res.json(await reply(cleanMessages(req.body)));
}
