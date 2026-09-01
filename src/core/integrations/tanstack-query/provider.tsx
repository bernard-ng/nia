import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

export const queryKeys = {
  application: (id: string) => ["applications", id] as const,
  applications: ["applications"] as const,
  career: ["career"] as const,
  documentFile: (id: string) => ["documents", id, "file"] as const,
  documents: ["documents"] as const,
  openOpportunities: ["opportunities", "open"] as const,
  opportunities: ["opportunities"] as const,
  opportunity: (id: string) => ["opportunities", id] as const,
  profile: ["profile"] as const,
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
