import { toNodeHandler } from "better-auth/node";
import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { auth } from "./lib/auth.js";
import { ensureIndexes } from "./lib/db.js";
import { geoRouter } from "./modules/geo/geo.routes.js";
import { userRouter } from "./modules/user/user.routes.js";
import { donorRouter } from "./modules/user/donor.routes.js";
import { requestRouter } from "./modules/donationRequest/request.routes.js";
import { fundingRouter, stripeWebhook } from "./modules/funding/funding.routes.js";
import { statsRouter } from "./modules/stats/stats.routes.js";
import { uploadRouter } from "./modules/upload/upload.routes.js";
import { contactRouter } from "./modules/contact/contact.routes.js";
import { chatRouter } from "./modules/chatbot/chat.routes.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", env.TRUST_PROXY);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigins, credentials: true }));
  app.use(compression());

  // Serverless platforms skip server.ts, so indexes are ensured lazily too.
  app.use(async (_req, _res, next) => {
    await ensureIndexes();
    next();
  });

  // BetterAuth reads the raw body, so it must be mounted before express.json().
  app.all("/api/auth/{*path}", toNodeHandler(auth));
  app.post("/api/funds/webhook", express.raw({ type: "application/json" }), stripeWebhook);
  app.use(express.json({ limit: "32kb" }));

  app.get("/", (_req, res) => {
    res.json({ name: "Raktosetu API", status: "ok" });
  });
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });
  app.use("/api/geo", geoRouter);
  app.use("/api/users", userRouter);
  app.use("/api/donors", donorRouter);
  app.use("/api/requests", requestRouter);
  app.use("/api/funds", fundingRouter);
  app.use("/api/stats", statsRouter);
  app.use("/api/uploads", uploadRouter);
  app.use("/api/contact", contactRouter);
  app.use("/api/chat", chatRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
