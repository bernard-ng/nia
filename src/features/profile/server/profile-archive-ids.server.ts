import { createHash } from "node:crypto";

import { and, inArray, ne } from "drizzle-orm";
import { z } from "zod";

import type { Transaction } from "~/core/api/repository.server";
import { profileExperiences, profileItems, profiles, userLinks } from "~/core/lib/db/schema";

import type { ProfileArchive } from "../profile-archive.contracts";

export type ArchiveOwner = { email: string; id: string };

const tables = {
  experience: profileExperiences,
  item: profileItems,
  link: userLinks,
  profile: profiles,
} as const;

type RecordKind = keyof typeof tables;

export type ArchiveIds = (kind: RecordKind, key: string) => string;

/**
 * Finds the record that each key stands for. An export uses the ids of the records as keys, and they are taken as they
 * are; any other key gives the same id each time for the same account. An id that another account already uses is
 * replaced, so a file never changes the records of somebody else.
 */
export async function resolveArchiveIds(
  transaction: Transaction,
  owner: ArchiveOwner,
  archive: ProfileArchive,
): Promise<ArchiveIds> {
  const keys = {
    experience: archive.profiles.flatMap(({ experiences }) => experiences.map(({ key }) => key)),
    item: archive.profiles.flatMap(({ items }) => items.map(({ key }) => key)),
    link: archive.links.map(({ key }) => key),
    profile: archive.profiles.map(({ key }) => key),
  } satisfies Record<RecordKind, string[]>;
  const ids = new Map<string, string>();

  for (const kind of Object.keys(tables) as RecordKind[]) {
    const candidates = new Map(keys[kind].map((key) => [key, candidateId(owner, kind, key)]));

    if (candidates.size === 0) {
      continue;
    }

    const table = tables[kind];
    const taken = await transaction
      .select({ id: table.id })
      .from(table)
      .where(and(inArray(table.id, [...candidates.values()]), ne(table.userId, owner.id)));
    const takenIds = new Set(taken.map(({ id }) => id));

    for (const [key, id] of candidates) {
      ids.set(
        `${kind}:${key}`,
        takenIds.has(id) ? deterministicUuid(`nia-import:${owner.id}:${kind}:${key}`) : id,
      );
    }
  }

  return (kind, key) => {
    const id = ids.get(`${kind}:${key}`);

    if (!id) {
      throw new Error(`The file refers to an unknown ${kind}: ${key}`);
    }

    return id;
  };
}

function candidateId(owner: ArchiveOwner, kind: RecordKind, key: string) {
  return z.uuid().safeParse(key).success
    ? key.toLowerCase()
    : deterministicUuid(`nia-seed:${owner.email.toLowerCase()}:${kind}:${key}`);
}

function deterministicUuid(seed: string) {
  const bytes = createHash("sha256").update(seed).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
