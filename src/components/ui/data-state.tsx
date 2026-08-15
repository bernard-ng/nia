import { AlertCircle, Inbox } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "~/core/lib/utils";

import { Button } from "./button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./empty";
import { Skeleton } from "./skeleton";

export function PageSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex h-full flex-col p-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-8 w-28" />
      </div>
      <div className="mt-8 space-y-3">
        {Array.from({ length: rows }, (_, index) => (
          <div className="flex items-center gap-3 rounded-md px-2 py-3" key={index}>
            <Skeleton className="size-9 rounded-md" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <Empty className={cn("min-h-72", className)}>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon ?? <Inbox className="size-5" />}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}

export function RouteErrorState({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
      <AlertCircle className="size-6 text-destructive" />
      <h2 className="mt-3 text-sm font-semibold">Could not load this view</h2>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">
        {error.message || "An unexpected error occurred."}
      </p>
      <Button className="mt-4" onClick={reset} size="sm" variant="outline">
        Try again
      </Button>
    </div>
  );
}
