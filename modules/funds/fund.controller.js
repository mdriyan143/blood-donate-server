import { getPaging, httpError } from "../../utils/helpers.js";
import * as funds from "./fund.service.js";

// GET /api/funds?page=&limit=   (every signed in user sees the public list)
export async function getFunds(req, res) {
  res.json(await funds.listFunds(getPaging(req.query)));
}

// POST /api/funds/checkout   body: { amount }   (whole taka, 100 to 500000)
export async function checkout(req, res) {
  const amount = Number(req.body?.amount);
  if (!Number.isInteger(amount)) throw httpError(400, "Enter a whole amount in taka");
  if (amount < 100) throw httpError(400, "The smallest fund is ৳100");
  if (amount > 500_000) throw httpError(400, "The largest online fund is ৳5,00,000");

  res.status(201).json({ url: await funds.createCheckout(req.user, amount) });
}

// POST /api/funds/confirm   body: { sessionId }   (called by the funding page after Stripe)
export async function confirm(req, res) {
  const sessionId = String(req.body?.sessionId ?? "");
  if (!/^cs_\w+$/.test(sessionId)) throw httpError(400, "Invalid payment reference");

  res.json({ amount: await funds.confirmPayment(req.user, sessionId) });
}

// POST /api/funds/webhook   (Stripe calls this. It needs the RAW body, see index.js)
export async function stripeWebhook(req, res) {
  await funds.handleWebhook(req.body, String(req.headers["stripe-signature"] ?? ""));
  res.json({ received: true });
}
