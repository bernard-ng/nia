import { createServerOnlyFn } from "@tanstack/react-start";
import { and, asc, eq } from "drizzle-orm";
import type { z } from "zod";

import { currentUser, findUser } from "~/core/api/repository.server";
import { getDatabase } from "~/core/lib/db/client.server";
import { userLinks, users } from "~/core/lib/db/schema";

import type { accountSettingsSchema, saveAccountLinkSchema } from "./account.contracts";

export const readUser = createServerOnlyFn(async () => {
  const user = await currentUser(getDatabase());
  return userView(user);
});

export async function readUserById(userId: string) {
  const user = await findUser(getDatabase(), userId);
  return userView(user);
}

export const readAccountSettings = createServerOnlyFn(async () => {
  const user = await currentUser(getDatabase());
  return accountSettingsView(user);
});

export const updateAccountSettingsRecord = createServerOnlyFn(
  async (input: z.output<typeof accountSettingsSchema>) => {
    const db = getDatabase();
    const current = await currentUser(db);
    const [updated] = await db
      .update(users)
      .set({
        email: input.email,
        emailVerified: input.email === current.email ? current.emailVerified : false,
        name: input.name,
        phoneNumber: input.phoneNumber,
        physicalAddress: input.physicalAddress,
        updatedAt: new Date(),
      })
      .where(eq(users.id, current.id))
      .returning();
    if (!updated) throw new Error("Account could not be updated");
    return accountSettingsView(updated);
  },
);

export const readAccountLinks = createServerOnlyFn(async () => {
  const db = getDatabase();
  const user = await currentUser(db);
  return db
    .select({ id: userLinks.id, label: userLinks.label, url: userLinks.url })
    .from(userLinks)
    .where(eq(userLinks.userId, user.id))
    .orderBy(asc(userLinks.position), asc(userLinks.createdAt));
});

export const saveAccountLinkRecord = createServerOnlyFn(
  async (input: z.output<typeof saveAccountLinkSchema>) => {
    const db = getDatabase();
    const user = await currentUser(db);
    if (input.id) {
      const [updated] = await db
        .update(userLinks)
        .set({ label: input.label, updatedAt: new Date(), url: input.url })
        .where(and(eq(userLinks.id, input.id), eq(userLinks.userId, user.id)))
        .returning({ id: userLinks.id, label: userLinks.label, url: userLinks.url });
      if (!updated) throw new Error("Link not found");
      return updated;
    }

    const existing = await db
      .select({ id: userLinks.id })
      .from(userLinks)
      .where(eq(userLinks.userId, user.id))
      .orderBy(asc(userLinks.position));
    const [created] = await db
      .insert(userLinks)
      .values({ label: input.label, position: existing.length, url: input.url, userId: user.id })
      .returning({ id: userLinks.id, label: userLinks.label, url: userLinks.url });
    return created;
  },
);

export const deleteAccountLinkRecord = createServerOnlyFn(async (linkId: string) => {
  const db = getDatabase();
  const user = await currentUser(db);
  const [deleted] = await db
    .delete(userLinks)
    .where(and(eq(userLinks.id, linkId), eq(userLinks.userId, user.id)))
    .returning({ id: userLinks.id });
  if (!deleted) throw new Error("Link not found");
  return deleted;
});

function userView(user: typeof users.$inferSelect) {
  return {
    email: user.email,
    id: user.id,
    name: user.name,
    phoneNumber: user.phoneNumber,
    physicalAddress: user.physicalAddress,
  };
}

function accountSettingsView(user: typeof users.$inferSelect) {
  return {
    email: user.email,
    image: user.image,
    name: user.name,
    phoneNumber: user.phoneNumber,
    physicalAddress: user.physicalAddress,
  };
}
