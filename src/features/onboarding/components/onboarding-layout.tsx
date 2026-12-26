import type { ReactNode } from "react";

import { BrandMark } from "~/core/components/brand-mark";

type OnboardingLayoutProps = {
  children: ReactNode;
  description: string;
  step: 1 | 2;
  title: string;
};

/** One narrow column, like the sign-in screens, with the place of the reader in the two steps. */
export function OnboardingLayout({ children, description, step, title }: OnboardingLayoutProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-background px-6 py-12 text-foreground dark:bg-linear-to-b dark:from-background dark:to-50% dark:to-sidebar">
      <div className="flex w-full max-w-130 flex-col gap-8">
        <BrandMark className="size-12 self-center" />
        <header className="flex flex-col gap-1 text-center">
          <p className="type-caption tabular-nums">Step {step} of 2</p>
          <h1 className="type-title-page">{title}</h1>
          <p className="type-body-muted text-balance">{description}</p>
        </header>
        {children}
      </div>
    </main>
  );
}
