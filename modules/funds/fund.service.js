import { col } from "../../config/db.js";
import { getStripe } from "../../config/stripe.js";
import { httpError, toPage } from "../../utils/helpers.js";
import { MAIN_CLIENT } from "../../utils/urls.js";

const funds = () => col("funds");

// total taka given so far
export async function totalFunding() {
  const [row] = await funds()
    .aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }])
    .toArray();
  return row?.total ?? 0;
}

// the public list of donors with the running total
export async function listFunds({ page, limit }) {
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

// saves a paid Stripe session exactly once, whether the webhook or the redirect arrives first
export async function recordSession(session) {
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

// starts a Stripe Checkout page and returns its address
export async function createCheckout(user, amount) {
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "bdt",
          unit_amount: amount * 100,
          product_data: { name: "LifePulse community fund" },
        },
      },
    ],
    metadata: { userId: user.id, userName: user.name, userEmail: user.email },
    success_url: `${MAIN_CLIENT}/funding?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${MAIN_CLIENT}/funding?canceled=1`,
  });
  if (!session.url) throw httpError(502, "Stripe did not return a checkout page");
  return session.url;
}

// called after the Stripe redirect, so a payment is saved even without the webhook
export async function confirmPayment(user, sessionId) {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  if (session.metadata?.userId !== user.id) throw httpError(403, "This payment belongs to another account");
  if (!(await recordSession(session))) throw httpError(402, "This payment has not been completed");
  return (session.amount_total ?? 0) / 100;
}

// checks the Stripe signature, then records completed payments
export async function handleWebhook(rawBody, signature) {
  if (!process.env.STRIPE_WEBHOOK_SECRET) throw httpError(503, "Webhook is not configured");

  let event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw httpError(400, "Invalid webhook signature");
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await recordSession(event.data.object);
  }
}
