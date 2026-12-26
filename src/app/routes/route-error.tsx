import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";

import { LoadErrorState } from "~/core/ui/components/load-error-state";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <LoadErrorState
      error={error}
      onRetry={() => {
        reset();
        void router.invalidate();
      }}
    />
  );
}
