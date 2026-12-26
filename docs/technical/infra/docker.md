# Docker

| File | Purpose | Data |
| --- | --- | --- |
| `compose.yaml` | The services that development needs. The application runs on the host with `bun run dev` | `nia_postgres_data`, `nia_minio_data` |
| `compose.production.yaml` | The complete production stack | `postgres_data`, `silo_data`, `secrets` |

## Production stack

```bash
docker compose --file compose.production.yaml up --detach
```

This is the complete setup. It builds the image from the checked-out code, creates the secrets, applies the migrations,
creates the private bucket and starts the application.

| Service | Does |
| --- | --- |
| `secrets` | Creates the missing secrets, then stops |
| `migrate` | Applies the [migrations](#migrations), then stops |
| `silo-init` | Creates the bucket of the documents, then stops |
| `app` | Serves Nia |
| `postgres`, `silo` | Keep the records and the documents |

- The application listens on `127.0.0.1:3002`, where `deploy/nginx/nia.ngandu.dev.conf` forwards the public domain. No
  other service is published.
- The public address is `BETTER_AUTH_URL` in `compose.production.yaml`. Sign-in accepts only this address. It is also
  the `server_name` of the Nginx file.
- The secrets are generated at the first start and kept in the `secrets` volume. `BETTER_AUTH_SECRET` can be set in
  `.env.local` instead. The credentials of PostgreSQL and Silo are always the generated ones.
- The `.env` of a development machine is never used.
- The image runs as a non-root user. It contains the built server, the SQL migrations and three bundled commands, without
  the sources or `node_modules`.

### Email

Password reset emails need an SMTP server. Without one, a request to reset a password sends nothing. Set it in `.env.local`,
which Git ignores, then run the `up` command again:

```dotenv
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_FROM=Nia <noreply@nia.ngandu.dev>
SMTP_USERNAME=replace-with-the-smtp-username
SMTP_PASSWORD=replace-with-the-smtp-password
```

`SMTP_SECURE=true` is for implicit TLS, normally on port 465. Keep it `false` for STARTTLS, normally on port 587.

### Accounts

Registration is closed. Create an account with:

```bash
docker compose --file compose.production.yaml exec app nia-entrypoint bun .output/commands/create-user.js
```

`nia-entrypoint` gives a command the secrets of the stack. To add a profile file, import it on the profiles page, or:

```bash
docker compose --file compose.production.yaml exec --no-TTY --env SEED_USER_EMAIL=you@example.com app \
  nia-entrypoint bun .output/commands/seed.js /dev/stdin < data.json
```

### Migrations

`migrate` runs `scripts/migrate.ts` at each start. It applies the files of `drizzle/` with the migrator of Drizzle, because
the image does not have `drizzle-kit`. Both use the same journal. If a migration fails, the application does not start.

### Backup

Back up `postgres_data`, `silo_data` and `secrets` together: the database keeps the password it was created with, and its
records point to the documents. `down --volumes` deletes all three.

## Health endpoints

| Endpoint | Answers 200 when |
| --- | --- |
| `/health/live` | the process runs |
| `/health/ready` | PostgreSQL answers too, 503 otherwise |
