import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { eq } from "drizzle-orm";

import { getDatabase } from "~/core/lib/db/client.server";
import { users } from "~/core/lib/db/schema";

import { auth } from "./auth.server";

async function readSession() {
  return auth.api.getSession({ headers: getRequestHeaders() });
}

export const getSession = createServerFn({ method: "GET" }).handler(readSession);

export const getOnboardingStatus = createServerFn({ method: "GET" }).handler(async () => {
  const session = await readSession();
  if (!session) return { completed: false, personalComplete: false };
  const db = getDatabase();
  const [user] = await db
    .select({
      email: users.email,
      name: users.name,
      onboardingCompletedAt: users.onboardingCompletedAt,
      phoneNumber: users.phoneNumber,
      physicalAddress: users.physicalAddress,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);
  return {
    completed: Boolean(user?.onboardingCompletedAt),
    personalComplete: Boolean(
      user?.name.trim() &&
        user.email.trim() &&
        user.phoneNumber.trim() &&
        user.physicalAddress.trim(),
    ),
  };
});

export const requireAuthenticatedUser = createServerOnlyFn(async () => {
  const session = await readSession();
  if (!session) throw new Error("Unauthorized");
  return session.user;
});
