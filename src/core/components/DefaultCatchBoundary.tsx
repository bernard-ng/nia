import type { ErrorComponentProps } from "@tanstack/react-router";
import { ErrorComponent, Link, useLocation, useRouter } from "@tanstack/react-router";
import { ArrowLeft, RefreshCw } from "lucide-react";

import { Button } from "~/core/components/ui/button";

export function DefaultCatchBoundary({ error }: ErrorComponentProps) {
  const router = useRouter();
  const isRoot = useLocation({ select: (location) => location.pathname === "/" });
  console.error("DefaultCatchBoundary Error:", error);
  return (
    <div className="flex min-h-[440px] flex-col items-center justify-center gap-5 p-6">
      <div className="w-full max-w-lg overflow-hidden rounded-md border">
        <div className="border-b px-4 py-3">
          <h1 className="text-sm font-semibold">Something went wrong</h1>
          <p className="text-xs text-muted-foreground">The workspace could not render this view.</p>
        </div>
        <div className="p-4 text-xs text-muted-foreground">
          <ErrorComponent error={error} />
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => router.invalidate()} size="sm">
          <RefreshCw />
          Try again
        </Button>
        {isRoot ? (
          <Button asChild size="sm" variant="outline">
            <Link to="/">Overview</Link>
          </Button>
        ) : (
          <Button onClick={() => window.history.back()} size="sm" variant="outline">
            <ArrowLeft />
            Go back
          </Button>
        )}
      </div>
    </div>
  );
}
