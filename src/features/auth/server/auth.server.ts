import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { getDatabase } from "~/core/lib/db/client.server";
import * as schema from "~/core/lib/db/schema";

import { sendPasswordResetEmail } from "./password-reset-email.server";
import { resolveBaseUrl, resolveTrustedOrigins } from "./trusted-origins";

const secret = process.env.BETTER_AUTH_SECRET;
const baseUrl = process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000";
const trustedOrigins = resolveTrustedOrigins({
  baseUrl,
  extraOrigins: process.env.BETTER_AUTH_TRUSTED_ORIGINS,
  isDevelopment: import.meta.env.DEV,
});

if (!secret) {
  throw new Error("BETTER_AUTH_SECRET is required for authentication");
}

export const auth = betterAuth({
  advanced: {
    database: {
      generateId: "uuid",
    },
  },
  appName: "Nia",
  baseURL: resolveBaseUrl({ baseUrl, isDevelopment: import.meta.env.DEV }),
  database: drizzleAdapter(getDatabase(), {
    provider: "pg",
    schema,
    usePlural: true,
  }),
  emailAndPassword: {
    disableSignUp: true,
    enabled: true,
    resetPasswordTokenExpiresIn: 30 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ url, user }) => {
      await sendPasswordResetEmail({
        email: user.email,
        name: user.name,
        url,
      });
    },
  },
  plugins: [tanstackStartCookies()],
  secret,
  trustedOrigins,
});
