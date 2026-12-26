import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
  type QueryKey,
} from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

declare module "@tanstack/react-query" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: only an interface can be merged.
  interface Register {
    mutationMeta: {
      /** Shown in a toast when the mutation fails. A form that shows its error inline leaves it out. */
      errorMessage?: string;
      /** The cached data that the mutation makes stale. */
      invalidates?: readonly QueryKey[];
      /** Shown in a toast when the mutation succeeds. */
      successMessage?: string;
    };
  }
}

type QueryProviderProps = { children: ReactNode };

/** The cache of the server data, and what every mutation does when it ends. */
export function QueryProvider({ children }: QueryProviderProps) {
  const router = useRouter();
  const [queryClient] = useState(() => createQueryClient(() => router.invalidate()));

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function createQueryClient(refreshLoaders: () => Promise<void>) {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { refetchOnWindowFocus: false, staleTime: 30_000 },
    },
    mutationCache: new MutationCache({
      onError: (_error, _variables, _onMutateResult, mutation) => {
        if (mutation.meta?.errorMessage) {
          toast.error(mutation.meta.errorMessage);
        }
      },
      onSuccess: async (_data, _variables, _onMutateResult, mutation) => {
        const { invalidates, successMessage } = mutation.meta ?? {};

        if (successMessage) {
          toast.success(successMessage);
        }

        if (!invalidates) {
          return;
        }

        await Promise.all(
          invalidates.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        );
        // The first render of a page reads its loader, which also keeps its data.
        await refreshLoaders();
      },
    }),
  });

  return queryClient;
}
