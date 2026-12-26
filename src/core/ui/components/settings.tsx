import { useRender } from "@base-ui/react/use-render";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

import { cn } from "../lib/utils";
import { Button } from "./button";
import { CardFrame } from "./card-frame";
import { Skeleton } from "./skeleton";

type SettingsDocumentProps = {
  /** What acts on the whole page, beside its title. */
  actions?: ReactNode;
  /** The way back, for a page under another one. */
  back?: ReactNode;
  /** The sections of the page, under its title. */
  children: ReactNode;
  description?: string;
  title: string;
};

type SettingsBackLinkProps = {
  /** The name of the page above. */
  children: string;
  /** The router link to it. */
  render: ReactElement;
};

type SettingsSectionProps = {
  /** What acts on the whole section, beside its title. */
  actions?: ReactNode;
  children: ReactNode;
  count?: number;
  description?: ReactNode;
  title: string;
};

type SettingsCardProps = {
  children: ReactNode;
  className?: string;
};

type SettingsRowProps = {
  /** What changes the setting, on the right. */
  children?: ReactNode;
  description?: ReactNode;
  label: ReactNode;
  /** A tile before the label, such as the logo of a service. */
  media?: ReactNode;
};

type SettingsLinkRowProps = {
  description?: ReactNode;
  label: string;
  /** The link to the page that the row opens. */
  render: ReactElement;
};

type SettingsFieldRowProps = { render: ReactElement };

type SettingsFormActionsProps = {
  children: ReactNode;
  isVisible: boolean;
};

/**
 * A settings page: its name, then its sections in one narrow column.
 *
 * The titles start where the text of the cards starts, so the edges of the cards stand outside the text.
 */
export function SettingsDocument({
  actions,
  back,
  children,
  description,
  title,
}: SettingsDocumentProps) {
  return (
    <main className="mx-auto w-full max-w-[640px] pt-2 pb-16 md:pt-11">
      {back ? <div className="mb-3 px-1.5 md:-mt-9 md:mb-2">{back}</div> : null}
      <div className="flex flex-wrap items-end gap-3 pr-1 pl-4">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="type-title-page">{title}</h1>
          {description ? <p className="type-body-muted mt-1">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      <div className="mt-7 flex flex-col gap-12">{children}</div>
    </main>
  );
}

/** The `back` of a `SettingsDocument`. */
export function SettingsBackLink({ children, render }: SettingsBackLinkProps) {
  return (
    <Button
      className="text-muted-foreground"
      nativeButton={false}
      render={render}
      size="sm"
      variant="ghost"
    >
      <ChevronLeftIcon />
      {children}
    </Button>
  );
}

export function SettingsSection({
  actions,
  children,
  count,
  description,
  title,
}: SettingsSectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex min-h-7 items-end gap-3 pr-1 pl-4">
        <div className="min-w-0 flex-1">
          <h2 className="type-title-part">
            {title}
            {count === undefined ? null : (
              <span className="ml-2 font-normal text-muted-foreground text-xs tabular-nums">
                {count}
              </span>
            )}
          </h2>
          {description ? <p className="type-body-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** The settings of one section, one row each. */
export function SettingsCard({ children, className }: SettingsCardProps) {
  return (
    <CardFrame className={cn("@container/settings flex flex-col", className)}>{children}</CardFrame>
  );
}

// The hairline over each row of a card but the first. It starts and ends with the text.
const dividerClassName =
  "relative not-first:before:absolute not-first:before:inset-x-4 not-first:before:top-0 not-first:before:border-border not-first:before:border-t";

const rowClassName = cn(dividerClassName, "min-h-16 px-4 py-3");

const fieldRowClassName = cn(
  rowClassName,
  "flex flex-col gap-0.5 *:data-[slot=field-description]:mt-0 *:data-[slot=field-description]:text-xs *:data-[slot=field-error]:text-xs",
  "@max-lg/settings:*:data-[slot=field-error]:order-1 @max-lg/settings:*:data-[slot=input]:order-1 @max-lg/settings:*:data-[slot=input]:mt-2",
  "@lg/settings:grid @lg/settings:grid-cols-[minmax(0,1fr)_260px] @lg/settings:content-center @lg/settings:gap-x-6",
  "@lg/settings:*:data-[slot=input]:col-start-2 @lg/settings:*:data-[slot=input]:row-span-2 @lg/settings:*:data-[slot=input]:row-start-1 @lg/settings:*:data-[slot=input]:self-center",
  "@lg/settings:not-has-data-[slot=field-description]:*:data-[slot=field-label]:row-span-2 @lg/settings:*:data-[slot=field-label]:self-center",
  "@lg/settings:*:data-[slot=field-error]:col-start-2 @lg/settings:*:data-[slot=field-error]:mt-1",
);

/** A row of a card that lays out its own content. It only brings the line that separates it from the row above. */
export function SettingsCardItem({ className, render, ...props }: useRender.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: { className: cn(dividerClassName, className), ...props },
    render,
  });
}

/** The control goes under the text when a word of the text, such as an e-mail address, needs its width. */
export function SettingsRow({ children, description, label, media }: SettingsRowProps) {
  return (
    <div className={cn(rowClassName, "flex flex-wrap items-center gap-x-4 gap-y-2")}>
      <div className="flex min-w-min max-w-full flex-1 basis-36 items-center gap-3.5">
        {media ? (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background">
            {media}
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="break-words font-medium text-sm">{label}</div>
          {description ? (
            <div className="mt-0.5 break-words text-muted-foreground text-xs">{description}</div>
          ) : null}
        </div>
      </div>
      {children ? <div className="flex shrink-0 items-center gap-3">{children}</div> : null}
    </div>
  );
}

/** A row that opens the page where the reader manages what it names. */
export function SettingsLinkRow({ description, label, render }: SettingsLinkRowProps) {
  return useRender({
    props: {
      children: (
        <>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-sm">{label}</span>
            {description ? (
              <span className="mt-0.5 block text-muted-foreground text-xs">{description}</span>
            ) : null}
          </span>
          <ChevronRightIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/link-row:translate-x-0.5 motion-reduce:transition-none"
          />
        </>
      ),
      className: cn(
        rowClassName,
        "group/link-row flex items-center gap-4 outline-none transition-colors duration-150 first:rounded-t-xl last:rounded-b-xl hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring/50",
      ),
    },
    render,
  });
}

/** What saves a form, under its card. It shows only while there is something to save. */
export function SettingsFormActions({ children, isVisible }: SettingsFormActionsProps) {
  return (
    <div
      className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-200 ease-out data-open:grid-rows-[1fr] data-open:opacity-100 motion-reduce:transition-none"
      data-open={isVisible ? "" : undefined}
      inert={!isVisible}
    >
      <div className="-mx-1 min-h-0 overflow-hidden">
        <div className="flex justify-end gap-2 px-1 pt-3 pb-1">{children}</div>
      </div>
    </div>
  );
}

/** A form field as a row, given in `render`: its label and its description on the left, its control on the right. */
export function SettingsFieldRow({ render }: SettingsFieldRowProps) {
  return useRender({ props: { className: fieldRowClassName }, render });
}

/** Says that a card has nothing to show, or that it could not load. */
export function SettingsNote({ children }: { children: ReactNode }) {
  return (
    <p className={cn(rowClassName, "flex items-center text-muted-foreground text-sm")}>
      {children}
    </p>
  );
}

export function SettingsCardSkeleton({ rows }: { rows: number }) {
  return (
    <SettingsCard>
      <div aria-busy="true" className="contents">
        {Array.from({ length: rows }, (_, index) => (
          <div className={cn(rowClassName, "flex items-center")} key={index.toString()}>
            <div className="grid flex-1 gap-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <Skeleton className="h-7 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </SettingsCard>
  );
}
