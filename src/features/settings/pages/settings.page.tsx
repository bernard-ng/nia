import { getRouteApi } from "@tanstack/react-router";

import { SettingsDocument } from "~/core/ui/components/settings";

import { AccountLinksSection } from "../components/account-links-section";
import { AccountSection } from "../components/account-section";
import { McpTokensSection } from "../components/mcp-tokens-section";

const routeApi = getRouteApi("/settings");

export function SettingsPage() {
  const { account, links, mcpTokens } = routeApi.useLoaderData();

  return (
    <SettingsDocument
      description="What every profile and every resume share, and who can read it."
      title="Settings"
    >
      <AccountSection account={account} />
      <AccountLinksSection initialLinks={links} />
      <McpTokensSection initialTokens={mcpTokens} />
    </SettingsDocument>
  );
}
