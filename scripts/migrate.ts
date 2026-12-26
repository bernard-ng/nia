import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

/** Applies the migrations in production, where drizzle-kit is not installed. Both keep the same journal. */
async function applyMigrations() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to apply the migrations.");
  }

  const sql = postgres(databaseUrl, { max: 1, onnotice: () => undefined });

  try {
    await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
  } finally {
    await sql.end();
  }

  console.info("The database is up to date.");
}

applyMigrations().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
