import { getPaging } from "../../utils/helpers.js";
import * as contact from "./contact.service.js";
import { cleanContact } from "./contact.validation.js";

// POST /api/contact   (public)
export async function send(req, res) {
  await contact.saveMessage(cleanContact(req.body));
  res.status(201).json({ message: "Message sent" });
}

// GET /api/contact?page=&limit=   (admin inbox)
export async function getMessages(req, res) {
  res.json(await contact.listMessages(getPaging(req.query)));
}

// DELETE /api/contact/:id   (admin)
export async function remove(req, res) {
  await contact.deleteMessage(req.params.id);
  res.status(204).end();
}
