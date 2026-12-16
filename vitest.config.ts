import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
    env: {
      NODE_ENV: "test",
      MONGODB_URI: process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017",
      DB_NAME: "raktosetu_test",
      BETTER_AUTH_URL: "http://localhost:3000",
      BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-123",
      CLIENT_URL: "http://localhost:3000",
      IMGBB_API_KEY: "test-key",
      IMGBB_UPLOAD_URL: "http://127.0.0.1:4570/1/upload",
      STRIPE_SECRET_KEY: "sk_test_fake",
      STRIPE_WEBHOOK_SECRET: "whsec_test",
      STRIPE_API_BASE: "http://127.0.0.1:4570",
      GEMINI_API_KEY: "",
    },
  },
});
