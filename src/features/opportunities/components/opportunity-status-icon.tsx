import type { OpportunityStatus } from "~/features/opportunities/opportunity.contracts";

/** Circle initiative status mark adapted to Nia's open/closed opportunity lifecycle. */
export function OpportunityStatusIcon({
  status,
  size = 14,
}: {
  status: OpportunityStatus;
  size?: number;
}) {
  if (status === "closed") {
    return (
      <svg aria-label="Closed" height={size} viewBox="0 0 16 16" width={size}>
        <circle cx="8" cy="8" fill="#5e6ad2" r="7" />
        <path
          d="M5 8.2 7.2 10.4 11 6.2"
          fill="none"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
        />
      </svg>
    );
  }
  return (
    <svg aria-label="Open" height={size} viewBox="0 0 16 16" width={size}>
      <circle cx="8" cy="8" fill="none" r="5.5" stroke="#f2c94c" strokeWidth="1.6" />
      <path d="M8 8 L8 3.6 A4.4 4.4 0 0 1 12.4 8 Z" fill="#f2c94c" />
    </svg>
  );
}
