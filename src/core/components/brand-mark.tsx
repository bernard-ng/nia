import { cn } from "~/core/ui/lib/utils";

type BrandMarkProps = { className?: string };

/**
 * The mark of Nia. Its body is navy on a light theme and blue on a dark one, where navy disappears.
 * The same drawing is in `src/assets/brand`, for what does not follow the theme, such as the favicon.
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-5 shrink-0", className)}
      data-slot="brand-mark"
      fill="none"
      viewBox="0 0 172.00 234.11"
    >
      <path
        className="fill-[#051336] dark:fill-[#007aff]"
        d="M0.00 36.11Q0.00 26.11 9.33 22.51L58.27 3.60Q67.60 0.00 76.65 4.25L162.95 44.75Q172.00 49.00 172.00 59.00L172.00 198.00Q172.00 208.00 162.67 211.60L113.73 230.51Q104.40 234.11 95.35 229.86L9.05 189.36Q0.00 185.11 0.00 175.11Z"
      />
      <path
        d="M22.00 42.61L61.00 27.50L111.00 140.61L111.00 80.61L150.00 65.50L150.00 191.50L111.00 206.61L61.00 93.50L61.00 153.50L22.00 168.61Z"
        fill="#ffffff"
      />
    </svg>
  );
}
