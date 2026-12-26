const numberFormatter = new Intl.NumberFormat("en-US");

const compactNumberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  notation: "compact",
});

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatCompactNumber(value: number): string {
  return compactNumberFormatter.format(value);
}

export function formatPercent(value: number): string {
  return `${numberFormatter.format(value)}%`;
}

export function formatSignedPercent(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";

  return `${sign}${formatPercent(Math.abs(value))}`;
}

const fileSizeUnits = ["B", "KB", "MB", "GB"] as const;

export function formatFileSize(bytes: number): string {
  const unit = Math.min(
    bytes > 0 ? Math.floor(Math.log(bytes) / Math.log(1024)) : 0,
    fileSizeUnits.length - 1,
  );
  const size = bytes / 1024 ** unit;

  return `${size.toFixed(unit === 0 || size >= 10 ? 0 : 1)} ${fileSizeUnits[unit]}`;
}
