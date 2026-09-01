import { describe, expect, test } from "bun:test";

import {
  WORKSPACE_READ_PERMISSION,
  WORKSPACE_WRITE_PERMISSION,
  assertWorkspacePermission,
  createMcpWorkspaceActor,
  getCurrentWorkspaceActor,
  runWorkspaceAction,
} from "~/features/workspace/server/application/workspace-actor.server";

const userId = "00000000-0000-4000-8000-000000000001";

describe("workspace actor authorization", () => {
  test("maps MCP scopes to internal permissions", () => {
    const reader = createMcpWorkspaceActor({
      scopes: [WORKSPACE_READ_PERMISSION],
      tokenId: "reader",
      userId,
    });

    expect(() => assertWorkspacePermission(reader, WORKSPACE_READ_PERMISSION)).not.toThrow();
    expect(() => assertWorkspacePermission(reader, WORKSPACE_WRITE_PERMISSION)).toThrow(
      "workspace:write",
    );
  });

  test("binds and restores the actor around one authorized action", () => {
    const actor = createMcpWorkspaceActor({
      scopes: [WORKSPACE_READ_PERMISSION, WORKSPACE_WRITE_PERMISSION],
      tokenId: "writer",
      userId,
    });

    expect(getCurrentWorkspaceActor()).toBeNull();
    const result = runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () => {
      expect(getCurrentWorkspaceActor()).toBe(actor);
      return "updated";
    });
    expect(result).toBe("updated");
    expect(getCurrentWorkspaceActor()).toBeNull();
  });
});
