import { sql } from "drizzle-orm";

import { getDatabase } from "~/core/lib/db/client.server";

/** The process runs. */
export function reportLiveness() {
  return healthResponse(200, "ok");
}

/** The process can serve a page, so PostgreSQL answers too. */
export async function reportReadiness() {
  try {
    await getDatabase().execute(sql`select 1`);

    return healthResponse(200, "ok");
  } catch (error) {
    // Drizzle wraps the error of the driver, which says why.
    console.error("The database does not answer", error instanceof Error ? error.cause : error);

    return healthResponse(503, "unavailable");
  }
}

function healthResponse(status: number, message: string) {
  return Response.json({ status: message }, { headers: { "Cache-Control": "no-store" }, status });
}
