# Import and export

| Records | Import | Export |
| --- | --- | --- |
| Opportunities | CSV, Excel | JSON, Excel |
| Applications | | JSON, Excel |
| Profiles | JSON (`data.json` format) | JSON (`data.json` format), Excel |

An export holds every record of the account, whatever the filters on screen. The export of a profile page holds that
profile only.

## Where the files are read and written

The browser reads and writes the files (`src/core/lib/files`); the server only receives and sends records. A file is
checked before anything is sent, and the server never opens an archive that somebody uploaded. The server checks the
records again with the same Zod schemas. The Excel and CSV libraries load with the first file.

A file has 2 MB at most. In an Excel export every text stays a text, so a value that starts with `=` is not a formula.

## Opportunities

`model/opportunity-import.ts` reads the first sheet.

- The first row names the columns, in any order: Title, Organization, Deadline, Location and Description are required.
  Type, Language and Status default to Job, English and Open. Some French names are accepted.
- A deadline is an Excel date or a text such as `2027-01-31`. `01/02/2027` is refused, because it is two different days.
- A row with an error is shown with its number and left out. The other rows can be imported, 500 at most.
- An opportunity with the same title, organization and deadline as one of the account is left out. An import never
  changes an opportunity.
- An opportunity whose deadline has passed is closed.

## Profiles

`profile-archive.contracts.ts` is the format, for the application and for `bun run db:seed`. The file goes to the account
that imports it: `ownerEmail` only matters to the seed command.

- An import merges: it adds and updates, and deletes nothing. It also replaces the contact details that the file has.
- A `key` names a record from one import to the next. An export uses the id of each record as its key, so importing it
  again updates the same records. Another key gives an id made from the address of the account and the key.
- An id that belongs to another account is replaced by a new one. A file never changes the records of somebody else.
- The format holds the entries that a profile uses. A career entry that no profile uses is not exported.
