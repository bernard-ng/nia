import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { users } from "~/core/lib/db/schema";
import { countArchiveRecords } from "~/features/profile/model/profile-archive-summary";
import { profileArchiveSchema } from "~/features/profile/profile-archive.contracts";
import { writeProfileArchive } from "~/features/profile/server/profile-archive-import.server";

async function readSeed(filePath: string) {
  const input = JSON.parse(await readFile(filePath, "utf8"));

  if (process.env.SEED_USER_EMAIL) {
    input.ownerEmail = process.env.SEED_USER_EMAIL;
  }

  return profileArchiveSchema.parse(input);
}

const seedPath = resolve(process.cwd(), process.argv[2] ?? "data.json");
const seed = await readSeed(seedPath);
const sql = postgres(process.env.DATABASE_URL ?? "postgresql://nia:nia@localhost:5432/nia", {
  max: 1,
});
const db = drizzle(sql);

try {
  const [owner] = await db
    .select({ email: users.email, id: users.id })
    .from(users)
    .where(eq(users.email, seed.ownerEmail.toLowerCase()))
    .limit(1);

  if (!owner) {
    throw new Error(
      `No account exists for ${seed.ownerEmail}. Create the account first, then run the seed again.`,
    );
  }

  await writeProfileArchive(db, owner, seed);

  const counts = countArchiveRecords(seed);
  console.info(
    `Seeded ${counts.profiles} profile(s), ${counts.experiences} experience(s), ${counts.items} career item(s), and ${counts.links} link(s) from ${seedPath}.`,
  );
} finally {
  await sql.end();
}
