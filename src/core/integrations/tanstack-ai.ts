import type { UIMessage } from "@tanstack/ai";

/**
 * Provider-neutral AI boundary. Nia intentionally has no configured model,
 * credentials, chat route, or automatic actions yet.
 */
export const niaAiIntegration = {
  enabled: false,
  provider: null,
  transport: null,
} as const;

export type NiaAiMessage = UIMessage<{ workspace: "nia" }>;
