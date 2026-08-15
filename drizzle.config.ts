import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/core/lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgresql://nia:nia@localhost:5432/nia',
  },
  strict: true,
  verbose: true,
})
