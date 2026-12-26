import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";

import { Toaster } from "~/core/ui/components/sonner";
import { TooltipProvider } from "~/core/ui/components/tooltip";

import { QueryProvider } from "./query-provider";

type AppProvidersProps = { children: ReactNode };

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <QueryProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        disableTransitionOnChange
        enableColorScheme
        enableSystem
      >
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
      </ThemeProvider>
    </QueryProvider>
  );
}
