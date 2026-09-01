import { describe, expect, test } from "bun:test";

import {
  MCP_READ_SCOPE,
  MCP_WRITE_SCOPE,
  createMcpTokenMaterial,
  hasMcpWriteScope,
  hashMcpToken,
  isMcpAccessTokenUsable,
  readBearerToken,
} from "~/features/mcp/server/mcp-auth.server";

describe("MCP access tokens", () => {
  test("creates high-entropy tokens and stores only a deterministic hash and short prefix", () => {
    const first = createMcpTokenMaterial();
    const second = createMcpTokenMaterial();

    expect(first.rawToken).toMatch(/^nia_mcp_[A-Za-z0-9_-]{43}$/);
    expect(first.rawToken).not.toBe(second.rawToken);
    expect(first.tokenHash).toBe(hashMcpToken(first.rawToken));
    expect(first.tokenPrefix).not.toContain(first.rawToken.slice(-20));
  });

  test("accepts only a well-formed bearer token", () => {
    const token = createMcpTokenMaterial().rawToken;

    expect(readBearerToken(new Headers({ Authorization: `Bearer ${token}` }))).toBe(token);
    expect(readBearerToken(new Headers({ Authorization: `Basic ${token}` }))).toBeNull();
    expect(readBearerToken(new Headers({ Authorization: "Bearer malformed" }))).toBeNull();
  });

  test("rejects expired, revoked, and unscoped records", () => {
    const now = new Date("2026-08-31T12:00:00.000Z");
    const valid = {
      expiresAt: new Date("2026-09-01T12:00:00.000Z"),
      revokedAt: null,
      scopes: [MCP_READ_SCOPE],
    };

    expect(isMcpAccessTokenUsable(valid, now)).toBe(true);
    expect(isMcpAccessTokenUsable({ ...valid, expiresAt: now }, now)).toBe(false);
    expect(isMcpAccessTokenUsable({ ...valid, revokedAt: now }, now)).toBe(false);
    expect(isMcpAccessTokenUsable({ ...valid, scopes: [] }, now)).toBe(false);
  });

  test("requires an explicit write scope for mutation tools", () => {
    expect(hasMcpWriteScope([MCP_READ_SCOPE])).toBe(false);
    expect(hasMcpWriteScope([MCP_READ_SCOPE, MCP_WRITE_SCOPE])).toBe(true);
  });
});
