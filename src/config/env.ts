import "dotenv/config";
import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((v) => (v?.trim() ? v.trim() : undefined));

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  DB_NAME: z.string().default("raktosetu"),
  /** Public origin where browsers reach /api/auth (the client origin when proxied). */
  BETTER_AUTH_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  /** Comma separated list of allowed client origins. */
  CLIENT_URL: z.string().min(1),
  TRUST_PROXY: z.coerce.number().default(1),
  IMGBB_API_KEY: optional,
  IMGBB_UPLOAD_URL: z.url().default("https://api.imgbb.com/1/upload"),
  STRIPE_SECRET_KEY: optional,
  STRIPE_WEBHOOK_SECRET: optional,
  STRIPE_API_BASE: optional,
  GEMINI_API_KEY: optional,
  GEMINI_MODEL: z.string().default("gemini-flash-latest"),
  ADMIN_NAME: z.string().default("Site Admin"),
  ADMIN_EMAIL: optional,
  ADMIN_PASSWORD: optional,
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
  throw new Error(`Invalid environment configuration:\n${issues.join("\n")}`);
}

export const env = {
  ...parsed.data,
  clientOrigins: parsed.data.CLIENT_URL.split(",").map((o) => o.trim().replace(/\/$/, "")),
  isProduction: parsed.data.NODE_ENV === "production",
};
