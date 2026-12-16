import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { getStripe } from "../../lib/stripe.js";
import { currentUser, requireAuth } from "../../middlewares/auth.js";
import { AppError } from "../../utils/AppError.js";
import { paginationSchema, parse } from "../../utils/request.js";
import * as service from "./funding.service.js";

const checkoutSchema = z.object({
  amount: z.coerce
    .number({ error: "Enter an amount" })
    .int("Enter a whole amount in taka")
    .min(100, "The smallest fund is ৳100")
    .max(500_000, "The largest online fund is ৳5,00,000"),
});

const confirmSchema = z.object({ sessionId: z.string().regex(/^cs_[\w]+$/, "Invalid payment reference") });

/** Mounted with express.raw() because Stripe signs the exact request bytes. */
export const stripeWebhook: RequestHandler = async (req, res) => {
  if (!env.STRIPE_WEBHOOK_SECRET) throw new AppError(503, "Webhook is not configured");
  let event;
  try {
    event = getStripe().webhooks.constructEvent(
      req.body,
      String(req.headers["stripe-signature"] ?? ""),
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    throw new AppError(400, "Invalid webhook signature");
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await service.recordSession(event.data.object);
  }
  res.json({ received: true });
};

export const fundingRouter = Router();
fundingRouter.use(requireAuth);

fundingRouter.get("/", async (req, res) => {
  const { page, limit } = parse(paginationSchema, req.query);
  res.json(await service.listFunds(page, limit));
});

fundingRouter.post("/checkout", async (req, res) => {
  const { amount } = parse(checkoutSchema, req.body);
  res.status(201).json(await service.createCheckout(currentUser(req), amount));
});

fundingRouter.post("/confirm", async (req, res) => {
  const { sessionId } = parse(confirmSchema, req.body);
  res.json(await service.confirmCheckout(currentUser(req), sessionId));
});
