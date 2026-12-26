# Architecture

Nia is one TanStack Start application. `tests/core/architecture/architecture.test.ts` checks the rules marked **checked**.

## Layers

Each layer imports only from the ones below it. **Checked.**

| Folder | Owns |
| --- | --- |
| `src/routes` | The URL, its search parameters, its loader and its breadcrumb. A page route has 25 lines at most. |
| `src/app` | The frame around every page: navigation, header, search window, account menu, providers, error pages. |
| `src/features/<domain>` | One domain: its contracts, server functions, service, repository, pages and components. |
| `src/core` | What no domain owns: the design system (`core/ui`), dates, files, query keys, database, storage, API and MCP. |

`core/ui` imports nothing else from Nia, so it can be compared file by file with the design systems it comes from.

`core/api` and `core/mcp` are the exception: they compose the services of every feature, so they import `features`. They
run on the server only.

## Inside a feature

| File or folder | Role |
| --- | --- |
| `<module>.contracts.ts` | Zod schemas, and the types inferred from them |
| `<module>.functions.ts` | Server functions |
| `<module>.service.server.ts` | Permissions and rules; uses the repository, never the database |
| `<module>.repository.server.ts` | Database access |
| `<module>.queries.ts` | Query and mutation options for the browser |
| `<module>.store.ts` | Preferences kept in the browser, such as a grouping. Never server data |
| `loaders/`, `pages/`, `components/` | What the route loads and shows |
| `model/` | Pure functions: labels, filters, groups, form values |

## Data in the browser

- TanStack Query is the only copy of server data. The route loader fills it through `initialData`.
- A mutation lists the keys it changes in `meta.invalidates`. `src/app/query-provider.tsx` refreshes those queries, then
  the loaders.
- A mutation that fails shows a toast from `meta.errorMessage`, or an error inside its form.
- Search, tabs and filters of a list are in the URL. Sorting, columns and grouping are preferences of the browser.

## Dependencies between features

```text
dashboard    -> account, applications, opportunities, profile
applications -> opportunities, profile
opportunities -> applications
profile      -> account, career
onboarding   -> account, auth
settings     -> account
```

`career` does not import `profile`. **Checked.** `opportunities` and `applications` still depend on each other: an
opportunity shows its application, and an application takes its title and deadline from its opportunity.
