import { getMcpAccessTokens } from "~/features/mcp/server/mcp.functions.server";
import {
  getAccountLinks,
  getAccountSettings,
} from "~/features/workspace/server/controllers/account.functions";

export async function loadSettingsPage() {
  const [account, links, mcpTokens] = await Promise.all([
    getAccountSettings(),
    getAccountLinks(),
    getMcpAccessTokens(),
  ]);
  return { account, links, mcpTokens };
}
