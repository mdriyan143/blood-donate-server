import Stripe from "stripe";
import { httpError } from "../utils/helpers.js";

let stripe;

// created on first use, so the server still starts when the Stripe key is not set yet
export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw httpError(503, "Online funding is not configured yet");
  stripe ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripe;
}
