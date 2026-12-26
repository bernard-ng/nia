# Nia

## Unreleased

### Changed

- The interface uses the design system of Basango and the LegalterLaw platform: sidebar and panel, tables, detail pages with properties, forms, sign-in and onboarding, in light and dark.
- Lists of documents, opportunities and profiles are tables with saved sorting and columns. Their search and filters are in the URL.
- Search (`Ctrl+K` or `Cmd+K`) finds pages, applications, opportunities, documents and profiles.
- The shell moved from `src/core` to `src/app`, and the components to `src/core/ui`. The architecture tests check the layers.

### Fixed

- The resume export works in the production build.
- The overview lists the nearest deadline first.
- Moving an application on the board is saved.
- An application can be created from the applications page.
- An application without requirements shows 0% instead of an invalid number.
- A failed change shows an error instead of nothing.
- Retrying an upload no longer sends the files that were already stored.
