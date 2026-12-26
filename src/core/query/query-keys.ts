/** The keys of the cached server data. A key invalidates every key that starts with it. */
export const queryKeys = {
  accountLinks: ["account-links"] as const,
  application: (id: string) => ["applications", id] as const,
  applications: ["applications"] as const,
  career: ["career"] as const,
  documents: ["documents"] as const,
  mcpAccessTokens: ["mcp-access-tokens"] as const,
  openOpportunities: ["opportunities", "open"] as const,
  opportunities: ["opportunities"] as const,
  opportunity: (id: string) => ["opportunities", id] as const,
  profile: (id: string) => ["profiles", id] as const,
  profiles: ["profiles"] as const,
};
