import { rateLimit } from "express-rate-limit";

// per-IP limit for public endpoints that cost money or storage. Example: limiter(5, 10)
export const limiter = (limit, windowMinutes = 1) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many requests. Please wait a moment and try again." },
  });
