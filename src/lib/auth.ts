import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { env } from "../config/env.js";
import { profileSchema } from "../modules/user/user.validation.js";
import { db } from "./db.js";

export const auth = betterAuth({
  appName: "Raktosetu",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: env.clientOrigins,
  database: mongodbAdapter(db),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },

  user: {
    additionalFields: {
      bloodGroup: { type: "string", required: true },
      district: { type: "string", required: true },
      upazila: { type: "string", required: true },
      // Server controlled: clients can never set these through the auth API.
      role: { type: "string", required: false, defaultValue: "donor", input: false },
      status: { type: "string", required: false, defaultValue: "active", input: false },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const result = profileSchema.safeParse(user);
          if (!result.success) {
            throw new APIError("BAD_REQUEST", { message: result.error.issues[0]?.message });
          }
          return { data: { ...user, ...result.data, role: "donor", status: "active" } };
        },
      },
    },
  },

  // Profile changes go through PATCH /api/users/me, which validates them.
  disabledPaths: ["/update-user"],

  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },

  rateLimit: {
    enabled: env.NODE_ENV !== "test",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
    },
  },

  plugins: [
    jwt({
      jwt: {
        expirationTime: "15m",
        definePayload: ({ user }) => ({ id: user.id, email: user.email }),
      },
    }),
  ],
});
