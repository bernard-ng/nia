import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "~/core/components/ui/button";

export function NotFound({ children }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-[440px] items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <span className="text-xs font-medium text-muted-foreground">404</span>
        <h1 className="mt-2 text-lg font-semibold">Page not found</h1>
        <div className="mt-1 text-sm text-muted-foreground">
          {children || <p>The page you are looking for does not exist.</p>}
        </div>
        <div className="mt-5 flex justify-center gap-2">
          <Button onClick={() => window.history.back()} size="sm" variant="outline">
            <ArrowLeft />
            Go back
          </Button>
          <Button asChild size="sm">
            <Link to="/">Overview</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
