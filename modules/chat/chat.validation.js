import { httpError } from "../../utils/helpers.js";

// checks body: { messages: [{ role: "user" | "assistant", content }] }
export function cleanMessages(body) {
  const list = body?.messages;
  if (!Array.isArray(list) || list.length < 1) throw httpError(400, "Ask a question");
  if (list.length > 12) throw httpError(400, "Too many messages");

  const messages = list.map((m) => ({ role: m?.role, content: String(m?.content ?? "").trim() }));
  for (const m of messages) {
    if (m.role !== "user" && m.role !== "assistant") throw httpError(400, "Invalid message");
    if (m.content.length < 1 || m.content.length > 1500) throw httpError(400, "Each message must be 1 to 1500 characters");
  }
  if (messages.at(-1).role !== "user") throw httpError(400, "The last message must be your question");
  return messages;
}
