import type Stripe from "stripe";
import { env } from "../../config/env.js";
import { db } from "../../lib/db.js";
import { getStripe } from "../../lib/stripe.js";
import type { AuthUser } from "../../middlewares/auth.js";
import { AppError, forbidden } from "../../utils/AppError.js";
import { toPage } from "../../utils/request.js";

export interface Fund {
  userId: string;
  userName: string;
  userEmail: string;
  /** Whole taka. */
  amount: number;
  currency: string;
  stripeSessionId: string;
  createdAt: Date;
}

const funds = () => db.collection<Fund>("funds");

export async function totalFunding(): Promise<number> {
  const [row] = await funds()
    .aggregate<{ total: number }>([{ $group: { _id: null, total: { $sum: "$amount" } } }])
    .toArray();
  return row?.total ?? 0;
}

export async function listFunds(page: number, limit: number) {
  const [docs, total, totalAmount] = await Promise.all([
    funds()
      .find({}, { projection: { userName: 1, amount: 1, currency: 1, createdAt: 1 } })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    funds().countDocuments(),
    totalFunding(),
  ]);
  const items = docs.map((d) => ({
    id: String(d._id),
    userName: d.userName,
    amount: d.amount,
    currency: d.currency,
    createdAt: d.createdAt,
  }));
  return { ...toPage(items, total, page, limit), totalAmount };
}

export async function createCheckout(user: AuthUser, amount: number) {
  const origin = env.clientOrigins[0];
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "bdt",
          unit_amount: amount * 100,
          product_data: { name: "Raktosetu community fund" },
        },
      },
    ],
    metadata: { userId: user.id, userName: user.name, userEmail: user.email },
    success_url: `${origin}/funding?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/funding?canceled=1`,
  });
  if (!session.url) throw new AppError(502, "Stripe did not return a checkout page");
  return { url: session.url };
}

/** Record a paid session exactly once, whether the webhook or the redirect arrives first. */
export async function recordSession(session: Stripe.Checkout.Session): Promise<boolean> {
  const { userId, userName, userEmail } = session.metadata ?? {};
  if (session.payment_status !== "paid" || !userId || !userName || !session.amount_total) return false;

  await funds().updateOne(
    { stripeSessionId: session.id },
    {
      $setOnInsert: {
        userId,
        userName,
        userEmail: userEmail ?? "",
        amount: session.amount_total / 100,
        currency: session.currency ?? "bdt",
        stripeSessionId: session.id,
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
  return true;
}

export async function confirmCheckout(user: AuthUser, sessionId: string) {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  if (session.metadata?.userId !== user.id) throw forbidden("This payment belongs to another account");
  if (!(await recordSession(session))) throw new AppError(402, "This payment has not been completed");
  return { amount: (session.amount_total ?? 0) / 100 };
}
