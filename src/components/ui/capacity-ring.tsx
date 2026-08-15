type CapacityRingProps = {
  value: number;
  size?: number;
  color?: string;
  trackColor?: string;
};

export function CapacityRing({
  value,
  size = 16,
  color = "#5e6ad2",
  trackColor = "var(--border)",
}: CapacityRingProps) {
  const clamped = Math.max(0, Math.min(value, 100));
  const radius = 6;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  return (
    <svg
      aria-label={`${clamped}%`}
      className="shrink-0"
      height={size}
      role="img"
      viewBox="0 0 16 16"
      width={size}
    >
      <circle cx="8" cy="8" fill="none" r={radius} stroke={trackColor} strokeWidth="2" />
      <circle
        cx="8"
        cy="8"
        fill="none"
        r={radius}
        stroke={color}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        strokeWidth="2"
        transform="rotate(-90 8 8)"
      />
    </svg>
  );
}
