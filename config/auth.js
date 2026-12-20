import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { db } from "./db.js";
import { CLIENT_ORIGINS } from "../utils/urls.js";
import { cleanProfile } from "../modules/users/user.validation.js";

export const auth = betterAuth({
  appName: "Raktosetu",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: CLIENT_ORIGINS,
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
      // set by the server only: clients can never send these through the auth API
      role: { type: "string", required: false, defaultValue: "donor", input: false },
      status: { type: "string", required: false, defaultValue: "active", input: false },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          try {
            return { data: { ...user, ...cleanProfile(user), role: "donor", status: "active" } };
          } catch (err) {
            throw new APIError("BAD_REQUEST", { message: err.message });
          }
        },
      },
    },
  },

  // profile changes go through PATCH /api/users/me, which checks them
  disabledPaths: ["/update-user"],

  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },

  rateLimit: {
    enabled: true,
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
