import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { geoRouter } from "./modules/geo/geo.routes.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", env.TRUST_PROXY);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigins, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: "32kb" }));

  app.get("/", (_req, res) => {
    res.json({ name: "Raktosetu API", status: "ok" });
  });
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  app.use("/api/geo", geoRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
