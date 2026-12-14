import type { Provider, ProviderService, ServiceCategory } from "@/data/seed";

export function groupProviderServices(
  services: ProviderService[],
  categories: ServiceCategory[],
  providers: Provider[],
) {
  const visibleProviders = new Set(providers.filter((p) => !p.blocked).map((p) => p.id));
  const visible = [...new Map(services.filter((s) => s.active && visibleProviders.has(s.providerId)).map((s) => [s.id, s])).values()];
  const categoryIds = new Set(categories.map((c) => c.id));
  const sections = categories.map((category) => ({
    category,
    services: visible.filter((s) => s.categoryId === category.id),
  })).filter((section) => section.services.length > 0);
  const other = visible.filter((s) => !categoryIds.has(s.categoryId));
  if (other.length > 0) sections.push({ category: { id: "uncategorized-services", name: "Outros serviços", slug: "", icon: "Wrench" }, services: other });
  return sections;
}