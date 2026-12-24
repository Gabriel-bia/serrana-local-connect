import { normalizeSearch } from "@/lib/admin-search";

export function matchesCatalogSearch(fields: (string | undefined)[], query: string) {
  const haystack = normalizeSearch(fields.filter(Boolean).join(" "));
  return normalizeSearch(query).split(/\s+/).every((word) => haystack.includes(word));
}
