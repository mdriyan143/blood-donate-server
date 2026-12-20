import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.js";
import { connectDB } from "./config/db.js";
import { CLIENT_ORIGINS } from "./utils/urls.js";
import geo from "./modules/geo/geo.routes.js";
import users from "./modules/users/user.routes.js";
import donors from "./modules/donors/donor.routes.js";
import requests from "./modules/requests/request.routes.js";
import funds from "./modules/funds/fund.routes.js";
import { stripeWebhook } from "./modules/funds/fund.controller.js";
import stats from "./modules/stats/stats.routes.js";
import uploads from "./modules/uploads/upload.routes.js";
import contact from "./modules/contact/contact.routes.js";
import chat from "./modules/chat/chat.routes.js";

if (CLIENT_ORIGINS.length === 0) console.warn("WARNING: CLIENT_URL is empty, browsers will get CORS errors");

const app = express();
// how many proxies sit in front of the server (1 = only the host, 2 = client rewrite + host)
app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: CLIENT_ORIGINS, credentials: true }));

// make sure MongoDB is connected before any route runs (also needed on serverless hosts)
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// BetterAuth and the Stripe webhook need the raw body, so they come before express.json()
app.all("/api/auth/{*path}", toNodeHandler(auth));
app.post("/api/funds/webhook", express.raw({ type: "application/json" }), stripeWebhook);
app.use(express.json({ limit: "32kb" }));

app.get("/", (req, res) => res.json({ name: "LifePulse API", status: "ok" }));
app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

app.use("/api/geo", geo);
app.use("/api/users", users);
app.use("/api/donors", donors);
app.use("/api/requests", requests);
app.use("/api/funds", funds);
app.use("/api/stats", stats);
app.use("/api/uploads", uploads);
app.use("/api/contact", contact);
app.use("/api/chat", chat);

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// any error thrown inside a route lands here and is sent as JSON, never as an HTML page
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status < 500 ? err.message : "Something went wrong on our side. Please try again.",
  });
});

const port = process.env.PORT || 5000;
// normal hosts (Render, Railway, your PC) start a server. Vercel runs the exported app instead
if (!process.env.VERCEL) {
  connectDB()
    .then(() => app.listen(port, () => console.log(`Server running on port ${port}`)))
    .catch((err) => {
      console.error("Could not start the server:", err.message);
      process.exit(1);
    });
}

export default app;
