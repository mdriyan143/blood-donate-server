import { httpError } from "../../utils/helpers.js";
import { checkText } from "../../utils/validate.js";

export function cleanContact(input = {}) {
  const name = checkText(input.name, "Name", 2, 60);
  const email = String(input.email ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    throw httpError(400, "Enter a valid email address");
  }
  const message = checkText(input.message, "Message", 10, 1500);
  return { name, email, message };
}
