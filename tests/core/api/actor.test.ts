import { describe, expect, test } from "bun:test";

import {
  READ_PERMISSION,
  WRITE_PERMISSION,
  assertPermission,
  createMcpActor,
  getCurrentActor,
  runAction,
} from "~/core/api/actor.server";

const userId = "00000000-0000-4000-8000-000000000001";

describe("API actor authorization", () => {
  test("maps MCP scopes to internal permissions", () => {
    const reader = createMcpActor({
      scopes: [READ_PERMISSION],
      tokenId: "reader",
      userId,
    });

    expect(() => assertPermission(reader, READ_PERMISSION)).not.toThrow();
    expect(() => assertPermission(reader, WRITE_PERMISSION)).toThrow("workspace:write");
  });

  test("binds and restores the actor around one authorized action", () => {
    const actor = createMcpActor({
      scopes: [READ_PERMISSION, WRITE_PERMISSION],
      tokenId: "writer",
      userId,
    });

    expect(getCurrentActor()).toBeNull();
    const result = runAction(actor, WRITE_PERMISSION, () => {
      expect(getCurrentActor()).toBe(actor);
      return "updated";
    });
    expect(result).toBe("updated");
    expect(getCurrentActor()).toBeNull();
  });
});
