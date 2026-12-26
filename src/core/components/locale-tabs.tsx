import type { ReactNode } from "react";

import type { ContentLocale } from "~/core/api/contracts";
import { localeOptions } from "~/core/lib/locales";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/core/ui/components/tabs";

type LocaleTabsProps = {
  /** The fields of one language. */
  children: (locale: ContentLocale) => ReactNode;
  onChange: (locale: ContentLocale) => void;
  /** The language that must be complete. */
  primaryLocale?: ContentLocale;
  value: ContentLocale;
};

/** The part of a form that is written once per language. */
export function LocaleTabs({ children, onChange, primaryLocale, value }: LocaleTabsProps) {
  return (
    <Tabs className="gap-4" onValueChange={onChange} value={value}>
      <TabsList variant="line">
        {localeOptions.map((locale) => (
          <TabsTrigger key={locale.value} value={locale.value}>
            {locale.label}
            {locale.value === primaryLocale ? (
              <span className="font-normal text-muted-foreground">· primary</span>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {localeOptions.map((locale) => (
        <TabsContent className="flex flex-col gap-4" key={locale.value} value={locale.value}>
          {children(locale.value)}
        </TabsContent>
      ))}
    </Tabs>
  );
}
