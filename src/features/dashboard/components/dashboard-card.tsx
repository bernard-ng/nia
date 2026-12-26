import type { ReactNode } from "react";

import { CardFrame } from "~/core/ui/components/card-frame";

type DashboardCardProps = {
  /** The link to the page that shows everything. */
  action?: ReactNode;
  children: ReactNode;
  title: string;
};

export function DashboardCard({ action, children, title }: DashboardCardProps) {
  return (
    <CardFrame className="flex min-w-0 flex-col px-4 pt-3 pb-4" render={<section />}>
      <div className="mb-2 flex min-h-7 items-center justify-between gap-3">
        <h2 className="type-title-card">{title}</h2>
        {action}
      </div>
      {children}
    </CardFrame>
  );
}
