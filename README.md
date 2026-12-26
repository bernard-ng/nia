# Nia - Purpose in one focused workspace.

---

A TanStack Start application for organizing reusable profile facts, English/French document variants, opportunities, applications, requirements, and application history.

The interface uses the same design system as Basango and the LegalterLaw platform: one panel beside a sidebar, compact tables, detail pages with a properties panel, and light and dark themes. See the [documentation](docs/README.md) for the design system and the architecture.

## Application architecture

The rules are in the [architecture guide](docs/technical/architecture.md).

- TanStack Start with full-document SSR and streamed loader data
- File-based TanStack Router routes
- Zod-validated URL search parameters and server-function inputs
- Typed route loaders and typed GET/POST server functions
- Feature-local contracts, server functions, services, and repositories under `src/features/<domain>`
- A single namespaced internal API and actor boundary under `src/core/api`
- MCP authentication, transport, and tools under `src/core/mcp`
- Explicit `.server.ts` boundaries for server-only implementation files
- Route-specific rendering modes:
  - full SSR for overview, lists, application detail, and profile
  - data-only SSR for the private document preview
- PostgreSQL schema modeled with Drizzle ORM
- Better Auth email/password sessions persisted in PostgreSQL
- Private S3 document storage through the official AWS SDK for JavaScript, with [Silo](https://silo.pgsty.com) as the local server
- Nitro Node server output for self-hosting
- Docker production image

All application reads and mutations cross typed TanStack server functions and feature-local Drizzle repositories. No application data is held in browser or process-memory fixtures.

## Local development

```sh
bun install
docker compose up -d postgres silo silo-init adminer
bun run db:migrate
bun run db:create-user
bun run dev
```

The default local URL is `http://localhost:3000`. Silo's S3 API is available at `http://localhost:9000`, and its console is at `http://localhost:9001`. The `silo-init` service creates the private `application-workspace` bucket automatically. Adminer is available at `http://localhost:8080`; use system `PostgreSQL`, server `postgres` when Adminer runs in Compose (or `localhost` outside Compose), username/password `nia`, and database `nia`.

Document bytes are stored only in that private bucket. PostgreSQL keeps the document metadata and
an `s3://bucket/key` URL.

PostgreSQL data is retained in the `nia_postgres_data` named volume, and Silo objects are retained in `nia_minio_data`. Silo is a maintained fork of MinIO, so the volume keeps its first name and its documents. Nia starts with an empty workspace. Registration is closed: `/signup` does not exist, and `bun run db:create-user` creates an account. Profiles, opportunities, applications, and documents are then created through the interface and belong only to that account.

### Seed a profile from JSON

The seed command imports account links, localized profiles, experience, education, skills, and
other career entries from a validated JSON file. The account must exist first;
identify it without storing its email address in the seed fixture:

```sh
SEED_USER_EMAIL=you@example.com bun run db:seed
```

The default fixture is `data.json`. Pass another file to reuse the importer:

```sh
SEED_USER_EMAIL=you@example.com bun run db:seed -- data/my-profile.seed.json
```

Every record has a stable `key`. The importer derives deterministic IDs from the account email and
those keys, so rerunning the same seed updates its records instead of creating duplicates. It merges
seeded records into the account and does not delete data created through the interface.

The same file can be imported and exported from the profiles page. See [Import and export](docs/technical/import-export.md).

## MCP server

Nia exposes an authenticated Streamable HTTP MCP endpoint at `http://localhost:3000/mcp`. Its
tools cover dashboard summaries, account contact and links, reusable career facts, profiles,
opportunities, applications, and requirements. Documents and document metadata are entirely
outside the MCP server's scope. The app and MCP tools share one actor-aware internal API so domain
logic and persistence are implemented only once. See the
[MCP integration architecture and reusable guide](docs/mcp-integration-guide.md) for the complete
design, security decisions, and an implementation checklist for other applications.

After applying migrations and starting Nia:

1. Open `/settings` and create a token under **MCP access**.
2. Copy the token when it appears. Nia stores only its hash and cannot display it again.
3. Export the token before starting Codex:

   ```sh
   export NIA_MCP_TOKEN="nia_mcp_..."
   ```

4. Trust this project and restart Codex. The checked-in `.codex/config.toml` connects the `nia` MCP
   server to the local endpoint. Use `/mcp` to confirm that it is active.

Codex is configured with `default_tools_approval_mode = "writes"`: read tools run without a prompt,
while every state-changing MCP tool asks for permission. Tokens include `workspace:read` and
`workspace:write`, expire after 90 days, and can be revoked immediately from `/settings`. Generate a
separate token for each MCP client so access can be revoked independently.

## Production build

```sh
bun run build
bun run start
```

The build produces a portable Node server at `.output/server/index.mjs` and public assets under `.output/public`.

## UI components

The components are in `src/core/ui`, on Tailwind CSS v4 and Base UI. They are copied from the design systems of Basango and the platform, so change them there first. The [design system guide](docs/technical/design-system.md) says which component to use where. To compare or add a shadcn/ui component:

```sh
bun run ui:diff button
bun run ui:add card
```

## Self-host with Docker

```sh
docker compose --file compose.production.yaml up --detach
```

This builds Nia, generates its secrets, applies the migrations and starts it on `127.0.0.1:3002`, behind the Nginx configuration of `deploy/nginx`. See the [production stack](docs/technical/infra/docker.md) and the [deployment guide](docs/technical/infra/deployment.md). For another domain, change `BETTER_AUTH_URL` in `compose.production.yaml` and `server_name` in the Nginx file.

## Main routes

- `/` — attention-focused overview with streamed recent activity
- `/login`, `/forgot-password` and `/reset-password` — session login and password reset
- `/onboarding` — identity and first career entries
- `/career` — roles, education, skills and other facts that profiles share
- `/applications` — validated search, schema-backed priority/status filters, list/board views
- `/applications/:applicationId` — requirements, documents, timeline, and notes
- `/opportunities` — Markdown descriptions, open/closed lifecycle, deadline expiry, and typed create workflow
- `/documents` — evidence and artifact library
- `/documents/:documentId` — private, data-only-rendered document preview
- `/profile` — English and French profiles built from the career library, with PDF export
- `/settings` — account, links and MCP access tokens

## Security and data model notes

- File selections reference immutable evidence or artifact versions.
- Every repository read and mutation derives its owner from the authenticated server session; client-supplied user IDs are never trusted.
- Every application is linked to one opportunity; only open, unlinked opportunities can start an application.
- Expired opportunities close at the server boundary and can also be synchronized by a self-hosted scheduled job.
- Translation certification is advisory and produces warnings rather than attachment blocks.
- Profile facts are stored once; only descriptive content is localized.
- AI is intentionally outside the MVP runtime boundary and may only operate on stored facts when added.


## Contributors

<a href="https://github.com/bernard-ng/nia/graphs/contributors" title="show all contributors">
  <img src="https://contrib.rocks/image?repo=bernard-ng/nia" alt="contributors"/>
</a>
