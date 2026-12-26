import { mutationOptions, queryOptions } from "@tanstack/react-query";

import {
  createMcpAccessToken,
  getMcpAccessTokens,
  revokeMcpAccessToken,
} from "~/core/mcp/mcp.functions";
import { queryKeys } from "~/core/query/query-keys";

export type McpAccessToken = Awaited<ReturnType<typeof getMcpAccessTokens>>[number];

export function mcpAccessTokensQuery() {
  return queryOptions({
    queryFn: () => getMcpAccessTokens(),
    queryKey: queryKeys.mcpAccessTokens,
  });
}

/** The form shows its error next to the name. */
export function createMcpAccessTokenMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.mcpAccessTokens] },
    mutationFn: (data: Parameters<typeof createMcpAccessToken>[0]["data"]) =>
      createMcpAccessToken({ data }),
  });
}

export function revokeMcpAccessTokenMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not revoke the token. Try again.",
      invalidates: [queryKeys.mcpAccessTokens],
      successMessage: "Token revoked",
    },
    mutationFn: (id: string) => revokeMcpAccessToken({ data: { id } }),
  });
}
