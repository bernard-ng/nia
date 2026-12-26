import { LOCALE_LABELS } from "~/core/lib/locales";
import { BreakdownList } from "~/core/ui/components/charts/breakdown-list";
import { PropertyPanel, PropertyPanelCard } from "~/core/ui/components/property-panel";

import { OPPORTUNITY_TYPE_LABELS } from "../model/opportunity-labels";
import type { OpportunitySummary } from "../opportunity.contracts";

type OpportunitiesBreakdownProps = { opportunities: readonly OpportunitySummary[] };

const mostRows = 8;

export function OpportunitiesBreakdown({ opportunities }: OpportunitiesBreakdownProps) {
  const cards = [
    {
      buckets: countLabels(opportunities.map(({ type }) => OPPORTUNITY_TYPE_LABELS[type])),
      title: "By type",
    },
    {
      buckets: countLabels(opportunities.map(({ organization }) => organization)),
      title: "By organization",
    },
    {
      buckets: countLabels(opportunities.map(({ sourceLocale }) => LOCALE_LABELS[sourceLocale])),
      title: "By language",
    },
  ];

  return (
    <PropertyPanel isSticky label="Breakdown">
      {cards.map(({ buckets, title }) => (
        <PropertyPanelCard key={title} title={title}>
          <div className="px-3 pb-2">
            {buckets.length > 0 ? (
              <BreakdownList buckets={buckets} limit={mostRows} />
            ) : (
              <p className="type-body-muted">No opportunities</p>
            )}
          </div>
        </PropertyPanelCard>
      ))}
    </PropertyPanel>
  );
}

function countLabels(labels: readonly string[]) {
  const counts = new Map<string, number>();

  for (const label of labels) {
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  return [...counts]
    .map(([label, count]) => ({ count, key: label, label }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label));
}
