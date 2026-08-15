# Nia

A TanStack Start application for organizing reusable profile facts, English/French document variants, opportunities, applications, requirements, and application history.

The interface directly reuses the MIT-licensed Circle layout and component language, mapped to Nia's application-tracking domain. It keeps Circle's compact navigation, grouped list views, board columns, detail panels, controls, tokens, and dark mode.

## Application architecture

- TanStack Start with full-document SSR and streamed loader data
- File-based TanStack Router routes
- Zod-validated URL search parameters and server-function inputs
- Typed route loaders and typed GET/POST server functions
- Explicit `.server.ts` boundaries for repository and database access
- Route-specific rendering modes:
  - full SSR for overview, lists, application detail, and profile
  - data-only SSR for the private document preview
  - client-only rendering for device-local settings
- PostgreSQL schema modeled with Drizzle ORM
- Better Auth email/password sessions persisted in PostgreSQL
- Private object-storage interface for S3-compatible implementations
- Nitro Node server output for self-hosting
- Docker production image

All workspace reads and mutations cross typed TanStack server functions and use the Drizzle PostgreSQL repository. No application data is held in browser or process-memory fixtures.

## Local development

```sh
bun install
docker compose up -d postgres minio minio-init adminer
bun run db:migrate
bun run dev
```

The default local URL is `http://localhost:3000`. MinIO's S3 API is available at `http://localhost:9000`, and its console is at `http://localhost:9001`. The `minio-init` service creates the private `application-workspace` bucket automatically. Adminer is available at `http://localhost:8080`; use system `PostgreSQL`, server `postgres` when Adminer runs in Compose (or `localhost` outside Compose), username/password `nia`, and database `nia`.

To run the complete application stack, including automatic migrations:

```sh
docker compose up --build
```

PostgreSQL data is retained in the `nia_postgres_data` named volume, and MinIO objects are retained in `nia_minio_data`. Nia starts with an empty workspace. Create an account at `/signup`; profiles, opportunities, applications, and documents are then created through the interface and belong only to that account.

## Production build

```sh
bun run build
bun run start
```

The build produces a portable Node server at `.output/server/index.mjs` and public assets under `.output/public`.

## UI components

shadcn/ui is configured for TanStack Start, Tailwind CSS v4, Radix primitives, and the existing Zinc/New York theme. Add a component with Bun:

```sh
bun run ui:add card
```

Use `bun run ui:info` to inspect the configuration or `bun run ui:diff button` before replacing a customized Circle component. Generated components are placed in `src/components/ui` and use the existing `~/core` aliases.

## Self-host with Docker

```sh
docker build -t nia .
docker run --env-file .env -p 3000:3000 nia
```

Copy `.env.example` to `.env` and replace the placeholder values. Keep `DATABASE_URL`, S3 credentials, and `BETTER_AUTH_SECRET` server-only. Set `BETTER_AUTH_URL` to the public origin of your self-hosted instance.

## Main routes

- `/` — attention-focused overview with streamed recent activity
- `/login` and `/signup` — session login and account registration
- `/applications` — validated search, schema-backed priority/status filters, list/board views
- `/applications/:applicationId` — requirements, documents, timeline, and notes
- `/opportunities` — Markdown descriptions, open/closed lifecycle, deadline expiry, and typed create workflow
- `/documents` — evidence and artifact library
- `/documents/:documentId` — private, data-only-rendered document preview
- `/profile` — side-by-side English/French structured content
- `/settings` — client-only device preferences

## Security and data model notes

- File selections reference immutable evidence or artifact versions.
- Every repository read and mutation derives its owner from the authenticated server session; client-supplied user IDs are never trusted.
- Every application is linked to one opportunity; only open, unlinked opportunities can start an application.
- Expired opportunities close at the server boundary and can also be synchronized by a self-hosted scheduled job.
- Translation certification is advisory and produces warnings rather than attachment blocks.
- Profile facts are stored once; only descriptive content is localized.
- AI is intentionally outside the MVP runtime boundary and may only operate on stored facts when added.
