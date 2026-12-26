type TrustedOriginsInput = {
  baseUrl: string;
  /** A list separated by commas, as in `BETTER_AUTH_TRUSTED_ORIGINS`. */
  extraOrigins: string | undefined;
  isDevelopment: boolean;
};

type BaseUrlInput = Pick<TrustedOriginsInput, "baseUrl" | "isDevelopment">;

/**
 * The address that emailed links open. In development it follows the port of the request, for the same reason as the
 * trusted origins. In production it is fixed, so that a forged host never ends up in an email.
 */
export function resolveBaseUrl({ baseUrl, isDevelopment }: BaseUrlInput) {
  if (!isDevelopment) {
    return baseUrl;
  }

  return {
    allowedHosts: ["localhost:*", "127.0.0.1:*"],
    fallback: baseUrl,
    protocol: "http" as const,
  };
}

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
