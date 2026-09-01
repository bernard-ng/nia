import { createHash, randomBytes } from "node:crypto";

import { and, desc, eq } from "drizzle-orm";

import { READ_PERMISSION, WRITE_PERMISSION } from "~/core/api/actor.server";
import { getDatabase } from "~/core/lib/db/client.server";
import { mcpAccessTokens } from "~/core/lib/db/schema";
import { requireAuthenticatedUser } from "~/features/auth/server/auth.functions";

export const MCP_READ_SCOPE = READ_PERMISSION;
export const MCP_WRITE_SCOPE = WRITE_PERMISSION;
export const MCP_TOKEN_PREFIX = "nia_mcp_";

const TOKEN_SECRET_LENGTH = 43;
const TOKEN_PATTERN = new RegExp(`^${MCP_TOKEN_PREFIX}[A-Za-z0-9_-]{${TOKEN_SECRET_LENGTH}}$`);
const LAST_USED_WRITE_INTERVAL_MS = 15 * 60 * 1000;

export type McpAuthenticatedActor = {
  expiresAt: number;
  rawToken: string;
  scopes: string[];
  tokenId: string;
  userId: string;
};

export function hashMcpToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function readBearerToken(headers: Headers) {
  const value = headers.get("authorization")?.trim();
  if (!value) return null;
  const parts = value.split(/\s+/);
  if (parts.length !== 2 || parts[0]?.toLowerCase() !== "bearer") return null;
  return TOKEN_PATTERN.test(parts[1] ?? "") ? (parts[1] ?? null) : null;
}

export function createMcpTokenMaterial() {
  const secret = randomBytes(32).toString("base64url");
  const rawToken = `${MCP_TOKEN_PREFIX}${secret}`;
  return {
    rawToken,
    tokenHash: hashMcpToken(rawToken),
    tokenPrefix: `${MCP_TOKEN_PREFIX}${secret.slice(0, 6)}…`,
  };
}

export function isMcpAccessTokenUsable(
  token: { expiresAt: Date; revokedAt: Date | null; scopes: string[] },
  now = new Date(),
) {
  return !token.revokedAt && token.expiresAt > now && token.scopes.includes(MCP_READ_SCOPE);
}

export function hasMcpWriteScope(scopes: string[]) {
  return scopes.includes(MCP_WRITE_SCOPE);
}

function tokenSummary(token: typeof mcpAccessTokens.$inferSelect) {
  return {
    createdAt: token.createdAt.toISOString(),
    expiresAt: token.expiresAt.toISOString(),
    id: token.id,
    lastUsedAt: token.lastUsedAt?.toISOString() ?? null,
    name: token.name,
    revokedAt: token.revokedAt?.toISOString() ?? null,
    scopes: token.scopes,
    tokenPrefix: token.tokenPrefix,
  };
}

export async function listMcpAccessTokensForCurrentUser() {
  const authenticated = await requireAuthenticatedUser();
  const rows = await getDatabase()
    .select()
    .from(mcpAccessTokens)
    .where(eq(mcpAccessTokens.userId, authenticated.id))
    .orderBy(desc(mcpAccessTokens.createdAt));
  return rows.map(tokenSummary);
}

export async function createMcpAccessTokenForCurrentUser(input: {
  expiresInDays: number;
  name: string;
}) {
  const authenticated = await requireAuthenticatedUser();
  const material = createMcpTokenMaterial();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + input.expiresInDays * 24 * 60 * 60 * 1000);
  const [created] = await getDatabase()
    .insert(mcpAccessTokens)
    .values({
      expiresAt,
      name: input.name.trim(),
      scopes: [MCP_READ_SCOPE, MCP_WRITE_SCOPE],
      tokenHash: material.tokenHash,
      tokenPrefix: material.tokenPrefix,
      userId: authenticated.id,
    })
    .returning();
  if (!created) throw new Error("MCP access token could not be created");
  return { ...tokenSummary(created), token: material.rawToken };
}

export async function revokeMcpAccessTokenForCurrentUser(tokenId: string) {
  const authenticated = await requireAuthenticatedUser();
  const [revoked] = await getDatabase()
    .update(mcpAccessTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(mcpAccessTokens.id, tokenId), eq(mcpAccessTokens.userId, authenticated.id)))
    .returning();
  if (!revoked) throw new Error("MCP access token not found");
  return tokenSummary(revoked);
}

export async function authenticateMcpRequest(
  request: Request,
): Promise<McpAuthenticatedActor | null> {
  const rawToken = readBearerToken(request.headers);
  if (!rawToken) return null;

  const db = getDatabase();
  const [token] = await db
    .select()
    .from(mcpAccessTokens)
    .where(eq(mcpAccessTokens.tokenHash, hashMcpToken(rawToken)))
    .limit(1);
  const now = new Date();
  if (!token || !isMcpAccessTokenUsable(token, now)) return null;

  if (
    !token.lastUsedAt ||
    now.getTime() - token.lastUsedAt.getTime() >= LAST_USED_WRITE_INTERVAL_MS
  ) {
    await db
      .update(mcpAccessTokens)
      .set({ lastUsedAt: now })
      .where(eq(mcpAccessTokens.id, token.id));
  }

  return {
    expiresAt: Math.floor(token.expiresAt.getTime() / 1000),
    rawToken,
    scopes: token.scopes,
    tokenId: token.id,
    userId: token.userId,
  };
}
