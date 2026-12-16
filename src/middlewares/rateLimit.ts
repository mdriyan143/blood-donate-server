import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

/** Per-IP limiter for unauthenticated endpoints that cost money or storage. */
export const limiter = (limit: number, windowMinutes = 1) =>
  rateLimit({
    windowMs: windowMinutes * 60_000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.NODE_ENV === "test",
    message: { message: "Too many requests. Please wait a moment and try again." },
  });
