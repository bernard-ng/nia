import {
  type WorkspaceApi,
  createMcpWorkspaceActor,
  createWorkspaceApi,
} from "~/features/workspace/server/application/workspace-api.server";

export function createMcpWorkspaceApi(input: {
  scopes: string[];
  tokenId: string;
  userId: string;
}) {
  return createWorkspaceApi(createMcpWorkspaceActor(input));
}

export type McpWorkspaceApi = WorkspaceApi;
