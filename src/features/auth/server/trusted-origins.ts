type TrustedOriginsInput = {
  baseUrl: string;
  /** A list separated by commas, as in `BETTER_AUTH_TRUSTED_ORIGINS`. */
  extraOrigins: string | undefined;
  isDevelopment: boolean;
};

/**
 * The sites that may sign in. The development server takes the next port when its own is in use, so any port of this
 * machine is accepted there, and never in production.
 */
export function resolveTrustedOrigins({
  baseUrl,
  extraOrigins = "",
  isDevelopment,
}: TrustedOriginsInput) {
  const origins = [baseUrl, ...extraOrigins.split(",").map((origin) => origin.trim())];

  if (isDevelopment) {
    origins.push("http://localhost:*", "http://127.0.0.1:*");
  }

  return [...new Set(origins.filter(Boolean))];
}
