import { AsyncLocalStorage } from "node:async_hooks";

import { requireAuthenticatedUser } from "~/features/auth/server/auth.functions";

export const WORKSPACE_READ_PERMISSION = "workspace:read";
export const WORKSPACE_WRITE_PERMISSION = "workspace:write";

export type WorkspacePermission =
  | typeof WORKSPACE_READ_PERMISSION
  | typeof WORKSPACE_WRITE_PERMISSION;

export type WorkspaceActor = {
  channel: "app" | "mcp" | "system";
  credentialId?: string;
  permissions: ReadonlySet<WorkspacePermission>;
  userId: string;
};

const actorStorage = new AsyncLocalStorage<WorkspaceActor>();

export function getCurrentWorkspaceActor() {
  return actorStorage.getStore() ?? null;
}

export function assertWorkspacePermission(actor: WorkspaceActor, permission: WorkspacePermission) {
  if (!actor.permissions.has(permission))
    throw new Error(`Workspace actor is missing ${permission} permission`);
}

export function runWorkspaceAction<T>(
  actor: WorkspaceActor,
  permission: WorkspacePermission,
  action: () => T,
) {
  assertWorkspacePermission(actor, permission);
  return actorStorage.run(actor, action);
}

export async function createAppWorkspaceActor(): Promise<WorkspaceActor> {
  const user = await requireAuthenticatedUser();
  return {
    channel: "app",
    permissions: new Set([WORKSPACE_READ_PERMISSION, WORKSPACE_WRITE_PERMISSION]),
    userId: user.id,
  };
}

export function createMcpWorkspaceActor(input: {
  scopes: string[];
  tokenId: string;
  userId: string;
}): WorkspaceActor {
  const permissions = new Set<WorkspacePermission>();
  if (input.scopes.includes(WORKSPACE_READ_PERMISSION)) permissions.add(WORKSPACE_READ_PERMISSION);
  if (input.scopes.includes(WORKSPACE_WRITE_PERMISSION))
    permissions.add(WORKSPACE_WRITE_PERMISSION);
  return {
    channel: "mcp",
    credentialId: input.tokenId,
    permissions,
    userId: input.userId,
  };
}
