import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

export const workspaceQueryKeys = {
  application: (id: string) => ["workspace", "applications", id] as const,
  applications: ["workspace", "applications"] as const,
  career: ["workspace", "career"] as const,
  documentFile: (id: string) => ["workspace", "documents", id, "file"] as const,
  documents: ["workspace", "documents"] as const,
  openOpportunities: ["workspace", "opportunities", "open"] as const,
  opportunities: ["workspace", "opportunities"] as const,
  opportunity: (id: string) => ["workspace", "opportunities", id] as const,
  profile: ["workspace", "profile"] as const,
};

export function TanStackQueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          mutations: { retry: false },
          queries: { refetchOnWindowFocus: false, staleTime: 30_000 },
        },
      }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
