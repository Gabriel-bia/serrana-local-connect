export type AdminFacet = "store" | "storeCategory" | "provider" | "featured" | "placement";
export type AdminFilters = { query: string; category: string; status: string } & Partial<Record<AdminFacet, string>>;
export const FEATURED_OPTIONS = [{ id: "yes", name: "Em destaque" }, { id: "no", name: "Sem destaque" }];
/** Filtros extras da lista: cada um escolhido precisa coincidir, junto com a busca por nome. */
export function matchesAdminFacets(filters: AdminFilters, record: Partial<Record<Exclude<AdminFacet, "featured">, string | undefined>> & { featured?: boolean }) {
  for (const key of ["store", "storeCategory", "provider", "placement"] as const) {
    if (filters[key] && filters[key] !== (record[key] ?? "")) return false;
  }
  if (filters.featured && (filters.featured === "yes") !== Boolean(record.featured)) return false;
  return true;
}
export function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
}
export function matchesAdminSearch(fields: (string | undefined)[], filters: AdminFilters, categoryIds: string[] = [], active?: boolean) {
  if (filters.category && !categoryIds.includes(filters.category)) return false;
  if (filters.status && active !== (filters.status === "active")) return false;
  const haystack = normalizeSearch(fields.filter(Boolean).join(" "));
  return normalizeSearch(filters.query).split(/\s+/).every((word) => haystack.includes(word) || (/^\d+$/.test(word) && haystack.replace(/\D/g, "").includes(word)));
}
export function isProductActive(product: { active?: boolean }) { return product.active !== false; }