import { AsyncLocalStorage } from "node:async_hooks";

import { requireAuthenticatedUser } from "~/features/auth/server/auth.functions";

export const READ_PERMISSION = "workspace:read";
export const WRITE_PERMISSION = "workspace:write";

export type Permission = typeof READ_PERMISSION | typeof WRITE_PERMISSION;

export type Actor = {
  channel: "app" | "mcp" | "system";
  credentialId?: string;
  permissions: ReadonlySet<Permission>;
  userId: string;
};

const actorStorage = new AsyncLocalStorage<Actor>();

export function getCurrentActor() {
  return actorStorage.getStore() ?? null;
}

export function assertPermission(actor: Actor, permission: Permission) {
  if (!actor.permissions.has(permission))
    throw new Error(`Actor is missing ${permission} permission`);
}

export function runAction<T>(actor: Actor, permission: Permission, action: () => T) {
  assertPermission(actor, permission);
  return actorStorage.run(actor, action);
}

export async function createAppActor(): Promise<Actor> {
  const user = await requireAuthenticatedUser();

  return {
    channel: "app",
    permissions: new Set([READ_PERMISSION, WRITE_PERMISSION]),
    userId: user.id,
  };
}

export function createMcpActor(input: {
  scopes: string[];
  tokenId: string;
  userId: string;
}): Actor {
  const permissions = new Set<Permission>();

  if (input.scopes.includes(READ_PERMISSION)) permissions.add(READ_PERMISSION);
  if (input.scopes.includes(WRITE_PERMISSION)) permissions.add(WRITE_PERMISSION);

  return {
    channel: "mcp",
    credentialId: input.tokenId,
    permissions,
    userId: input.userId,
  };
}
