import { getMcpAccessTokens } from "~/core/mcp/mcp.functions";
import { getAccountLinks, getAccountSettings } from "~/features/account/account.functions";

export async function loadSettingsPage() {
  const [account, links, mcpTokens] = await Promise.all([
    getAccountSettings(),
    getAccountLinks(),
    getMcpAccessTokens(),
  ]);
  return { account, links, mcpTokens };
}
