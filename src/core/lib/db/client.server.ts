import { createServerOnlyFn } from "@tanstack/react-start";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

let database: ReturnType<typeof drizzle> | undefined;

export const getDatabase = createServerOnlyFn(() => {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required for persistent data access");
  database ??= drizzle(postgres(databaseUrl, { max: 10 }), { schema });
  return database;
});
