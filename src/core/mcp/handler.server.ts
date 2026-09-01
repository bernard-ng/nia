import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { authenticateMcpRequest } from "./auth.server";
import { createMcp, createMcpServer } from "./mcp.server";

function jsonRpcError(status: number, message: string, authenticate = false) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
  });
  if (authenticate) headers.set("WWW-Authenticate", 'Bearer realm="nia-mcp"');
  return new Response(
    JSON.stringify({
      error: { code: status === 401 ? -32001 : -32603, message },
      id: null,
      jsonrpc: "2.0",
    }),
    { headers, status },
  );
}

export async function handleMcpRequest(request: Request) {
  const actor = await authenticateMcpRequest(request);
  if (!actor) return jsonRpcError(401, "Unauthorized", true);

  const server = createMcpServer(
    createMcp({
      scopes: actor.scopes,
      tokenId: actor.tokenId,
      userId: actor.userId,
    }),
  );
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
    sessionIdGenerator: undefined,
  });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request, {
      authInfo: {
        clientId: `nia-token:${actor.tokenId}`,
        expiresAt: actor.expiresAt,
        extra: { userId: actor.userId },
        scopes: actor.scopes,
        token: actor.rawToken,
      },
    });
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    headers.set("X-Content-Type-Options", "nosniff");
    return new Response(response.body, { headers, status: response.status });
  } catch (error) {
    console.error("MCP request failed", error instanceof Error ? error.message : "Unknown error");
    return jsonRpcError(500, "Internal server error");
  }
}
