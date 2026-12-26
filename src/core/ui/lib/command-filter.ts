/**
 * Keeps the items whose keywords hold every word of the search. The value of an item is its id, which nobody types.
 * Give it to a `CommandDialog` whose items have `keywords`.
 */
export function matchKeywords(_value: string, search: string, keywords: string[] = []) {
  const text = normalize(keywords.join(" "));
  const isFound = normalize(search)
    .split(/\s+/)
    .every((word) => text.includes(word));

  return isFound ? 1 : 0;
}

/** "Zürich" is found by "zurich". */
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}
