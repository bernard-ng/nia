# Nia

## Unreleased

### Added

- `docker compose --file compose.production.yaml up --detach` runs the complete production stack: it builds the image, generates the secrets, applies the migrations, creates the document bucket and starts Nia behind Nginx.
- `/health/live` and `/health/ready` say whether the process and the database answer.
- Opportunities can be imported from a CSV or Excel file. The rows with an error are listed before the import, and the opportunities already in the account are left out.
- Applications, opportunities and profiles can be exported as JSON or Excel. The JSON file of the profiles has the format of `data.json`.
- A file in the format of `data.json` can be imported from the profiles page.
- `bun run db:create-user` creates an account, because registration is closed.

### Changed

- `Dockerfile` is now `Dockerfile.prod`. Its image has a health check, runs as a non-root user and does not contain any personal file.
- The project uses Bun 1.4.2.
- Nia has a new logo, in the style of Leganews Pro. The mark follows the light and dark themes, and the favicon uses it too.
- The interface uses the design system of Basango and the LegalterLaw platform: sidebar and panel, tables, detail pages with properties, forms, sign-in and onboarding, in light and dark.
- The bar of a page starts with the button that adds a record, then import and export, then filters and display.
- Lists of documents, opportunities and profiles are tables with saved sorting and columns. Their search and filters are in the URL.
- Search (`Ctrl+K` or `Cmd+K`) finds pages, applications, opportunities, documents and profiles.
- The shell moved from `src/core` to `src/app`, and the components to `src/core/ui`. The architecture tests check the layers.
- Silo replaces MinIO, whose maintainers stopped publishing community images. The credentials and the `nia_minio_data` volume stay. The Compose services are now `silo` and `silo-init`, and the ports are set with `SILO_API_PORT` and `SILO_CONSOLE_PORT`. Run `docker compose up -d --remove-orphans` once to remove the old containers.

### Fixed

- Signing in works when the development server runs on another port than 3000.
- The password reset link opens the development server that sent it, whatever its port.
- The resume export works in the production build.
- The overview lists the nearest deadline first.
- Moving an application on the board is saved.
- An application can be created from the applications page.
- An application without requirements shows 0% instead of an invalid number.
- A failed change shows an error instead of nothing.
- Retrying an upload no longer sends the files that were already stored.
