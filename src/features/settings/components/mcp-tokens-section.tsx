import { useMutation, useQuery } from "@tanstack/react-query";
import { KeyRoundIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { formatDay } from "~/core/lib/dates";
import { Button } from "~/core/ui/components/button";
import { ConfirmDialog } from "~/core/ui/components/confirm-dialog";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import {
  SettingsCard,
  SettingsNote,
  SettingsRow,
  SettingsSection,
} from "~/core/ui/components/settings";
import { StatusDot } from "~/core/ui/components/status-dot";

import {
  type McpAccessToken,
  mcpAccessTokensQuery,
  revokeMcpAccessTokenMutation,
} from "../mcp-token.queries";
import { CreateTokenDialog } from "./create-token-dialog";

type McpTokensSectionProps = { initialTokens: McpAccessToken[] };

export function McpTokensSection({ initialTokens }: McpTokensSectionProps) {
  const { data: tokens } = useQuery({ ...mcpAccessTokensQuery(), initialData: initialTokens });
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [tokenToRevoke, setTokenToRevoke] = useState<McpAccessToken>();
  const revokeToken = useMutation(revokeMcpAccessTokenMutation());

  return (
    <SettingsSection
      actions={
        <ToolbarIconButton
          label="Create a token"
          onClick={() => setIsCreateOpen(true)}
          type="button"
        >
          <PlusIcon />
        </ToolbarIconButton>
      }
      description="A token lets an assistant such as Codex read your data. It asks you before it writes."
      title="MCP access"
    >
      <SettingsCard>
        {tokens.map((token) => (
          <SettingsRow
            description={
              <>
                <span className="font-mono">{token.tokenPrefix}</span>
                {` · expires ${formatDay(token.expiresAt)} · ${
                  token.lastUsedAt ? `last used ${formatDay(token.lastUsedAt)}` : "never used"
                }`}
              </>
            }
            key={token.id}
            label={token.name}
            media={<KeyRoundIcon className="size-4 text-muted-foreground" />}
          >
            {token.revokedAt ? (
              <StatusDot tone="neutral">Revoked</StatusDot>
            ) : (
              <Button
                onClick={() => setTokenToRevoke(token)}
                size="sm"
                type="button"
                variant="outline"
              >
                Revoke
              </Button>
            )}
          </SettingsRow>
        ))}
        {tokens.length === 0 ? <SettingsNote>No tokens.</SettingsNote> : null}
      </SettingsCard>

      <CreateTokenDialog onOpenChange={setIsCreateOpen} open={isCreateOpen} />
      <ConfirmDialog
        confirmLabel="Revoke"
        confirmVariant="destructive"
        description="The client that uses it loses access at once."
        onConfirm={async () => {
          if (tokenToRevoke) {
            await revokeToken.mutateAsync(tokenToRevoke.id);
          }
        }}
        onOpenChange={(open) => {
          if (!open) {
            setTokenToRevoke(undefined);
          }
        }}
        open={tokenToRevoke !== undefined}
        title={tokenToRevoke ? `Revoke “${tokenToRevoke.name}”?` : "Revoke this token?"}
      />
    </SettingsSection>
  );
}
