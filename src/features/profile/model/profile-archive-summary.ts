import type { ProfileArchive } from "../profile-archive.contracts";

/** What a file holds. An entry that several profiles share counts once. */
export function countArchiveRecords({ links, profiles }: ProfileArchive) {
  return {
    experiences: countKeys(profiles.flatMap(({ experiences }) => experiences)),
    items: countKeys(profiles.flatMap(({ items }) => items)),
    links: countKeys(links),
    profiles: countKeys(profiles),
  };
}

function countKeys(records: readonly { key: string }[]) {
  return new Set(records.map(({ key }) => key)).size;
}
