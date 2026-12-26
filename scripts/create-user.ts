import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

import { hashPassword } from "better-auth/crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { z } from "zod";

import { accounts, users } from "~/core/lib/db/schema";

const newUserSchema = z.object({
  email: z.email("Enter a valid email address.").toLowerCase(),
  name: z.string().trim().min(2, "Use at least 2 characters for the name."),
  password: z.string().min(8, "Use at least 8 characters for the password."),
});

/** Registration is closed in the interface, so accounts are created here. */
async function createUser() {
  const input = newUserSchema.safeParse(await askForUser());

  if (!input.success) {
    throw new Error(input.error.issues.map(({ message }) => message).join("\n"));
  }

  const { email, name, password } = input.data;
  const passwordHash = await hashPassword(password);
  const sql = postgres(process.env.DATABASE_URL ?? "postgresql://nia:nia@localhost:5432/nia", {
    max: 1,
  });

  try {
    await drizzle(sql).transaction(async (transaction) => {
      const [user] = await transaction
        .insert(users)
        .values({ email, emailVerified: true, name })
        .onConflictDoNothing()
        .returning({ id: users.id });

      if (!user) {
        throw new Error(`An account already exists for ${email}.`);
      }

      await transaction.insert(accounts).values({
        accountId: user.id,
        password: passwordHash,
        providerId: "credential",
        userId: user.id,
      });
    });
  } finally {
    await sql.end();
  }

  console.info(`Created the account of ${email}.`);
}

async function askForUser() {
  let isHidden = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!isHidden) {
        process.stdout.write(chunk);
      }

      done();
    },
  });
  const terminal = createInterface({
    input: process.stdin,
    output,
    terminal: process.stdin.isTTY === true,
  });
  // One iterator for all the answers: `question` loses the lines that a pipe sends before it is asked.
  const lines = terminal[Symbol.asyncIterator]();

  async function ask(label: string) {
    terminal.setPrompt(label);
    terminal.prompt();
    const line = await lines.next();

    if (line.done) {
      throw new Error("No account was created: an answer is missing.");
    }

    return line.value;
  }

  try {
    const name = await ask("Name: ");
    const email = await ask("Email: ");

    process.stdout.write("Password (hidden): ");
    isHidden = true;
    const password = await ask("");
    process.stdout.write("\n");

    return { email, name, password };
  } finally {
    terminal.close();
  }
}

createUser().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
