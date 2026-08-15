import { Markdown, type MarkdownComponents } from "@tanstack/markdown/react";

import { cn } from "~/core/lib/utils";

const components = {
  a: ({ children, href }) => (
    <a
      className="text-indigo-400 underline underline-offset-2"
      href={href}
      rel="noreferrer"
      target="_blank"
    >
      {children}
    </a>
  ),
  code: ({ children }) => (
    <code className="rounded bg-accent px-1 py-0.5 font-mono text-xs text-foreground">
      {children}
    </code>
  ),
  h1: ({ children }) => <h2 className="text-lg font-semibold text-foreground">{children}</h2>,
  h2: ({ children }) => <h3 className="text-base font-semibold text-foreground">{children}</h3>,
  h3: ({ children }) => <h4 className="text-sm font-semibold text-foreground">{children}</h4>,
  ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
} satisfies MarkdownComponents;

export function MarkdownContent({
  markdown,
  compact = false,
  className,
}: {
  markdown: string;
  compact?: boolean;
  className?: string;
}) {
  if (!markdown.trim())
    return (
      <p className={cn("text-sm text-muted-foreground", className)}>No description provided.</p>
    );
  return (
    <div
      className={cn(
        "space-y-3 text-sm leading-6 text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground",
        compact && "line-clamp-2 space-y-0 text-xs leading-5",
        className,
      )}
    >
      <Markdown components={components}>{markdown}</Markdown>
    </div>
  );
}
