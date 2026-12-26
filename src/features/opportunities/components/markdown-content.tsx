import { Markdown, type MarkdownComponents } from "@tanstack/markdown/react";

import { EmptyNote } from "~/core/ui/components/empty-note";

const components = {
  a: ({ children, href }) => (
    <a className="type-link" href={href} rel="noreferrer" target="_blank">
      {children}
    </a>
  ),
  code: ({ children }) => (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">{children}</code>
  ),
  h1: ({ children }) => <h3 className="type-title-part">{children}</h3>,
  h2: ({ children }) => <h4 className="type-title-section">{children}</h4>,
  h3: ({ children }) => <h5 className="type-title-card">{children}</h5>,
  ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
} satisfies MarkdownComponents;

type MarkdownContentProps = { markdown: string };

export function MarkdownContent({ markdown }: MarkdownContentProps) {
  if (!markdown.trim()) {
    return <EmptyNote>No description.</EmptyNote>;
  }

  return (
    <div className="space-y-3 text-sm leading-6 [&_strong]:font-semibold">
      <Markdown components={components}>{markdown}</Markdown>
    </div>
  );
}
