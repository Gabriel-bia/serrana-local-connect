export const PUBLIC_ORIGIN = "https://serrana-express.lovable.app";

export function profileShareImage(profile: { logo?: string; photo?: string; banner?: string; cover?: string }) {
  return profile.logo || profile.photo || profile.banner || profile.cover || "";
}

export function publicProfileUrl(kind: "loja" | "prestador", id: string) {
  return `${PUBLIC_ORIGIN}/${kind}/${encodeURIComponent(id)}`;
}

export function publicProductUrl(id: string) {
  return `${PUBLIC_ORIGIN}/produto/${encodeURIComponent(id)}`;
}

export function publicServiceUrl(id: string) {
  return `${PUBLIC_ORIGIN}/servico/${encodeURIComponent(id)}`;
}

export function productShareMessage(product: { id: string; name: string; price: number }) {
  const price = Number.isFinite(product.price) && product.price > 0
    ? ` — ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(product.price)}`
    : " — valor a combinar";
  return `Confira este produto que encontrei no Serrana Express!\n\n• ${product.name}${price}\n\nVeja todos os detalhes:\n${publicProductUrl(product.id)}`;
}

export function serviceShareMessage(service: { id: string; name: string; price?: number | null }, provider?: { name: string }) {
  const price = service.price != null && Number.isFinite(service.price) && service.price > 0
    ? ` — ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(service.price)}`
    : " — valor a combinar";
  const by = provider?.name ? `\nPrestador: ${provider.name}` : "";
  return `Confira este serviço que encontrei no Serrana Express!\n\n• ${service.name}${price}${by}\n\nVeja todos os detalhes:\n${publicServiceUrl(service.id)}`;
}

export function providerShareMessage(provider: { id: string; name: string; city?: string }) {
  const city = provider.city ? `\n${provider.city}` : "";
  return `Conheça ${provider.name} no Serrana Express!${city}\n\nVeja o perfil completo:\n${publicProfileUrl("prestador", provider.id)}`;
}

export function storeShareMessage(store: { id: string; name: string; description?: string }) {
  const description = store.description?.trim() ? `\n${store.description.trim()}` : "";
  return `Conheça a loja ${store.name} no Serrana Express!${description}\n\nVeja todos os produtos:\n${publicProfileUrl("loja", store.id)}`;
}

export function workShareMessage(work: { providerId: string; title: string; description?: string }) {
  const description = work.description?.trim() ? `\n${work.description.trim()}` : "";
  return `Olha este trabalho que encontrei no Serrana Express!\n\n• ${work.title}${description}\n\nVeja mais no perfil do prestador:\n${publicProfileUrl("prestador", work.providerId)}`;
}

function rank(value: string, seed: number) {
  let hash = seed >>> 0;
  for (let i = 0; i < value.length; i++) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  return hash >>> 0;
}

export function orderBySeed<T>(items: T[], seed: number | null, key: (item: T) => string) {
  const unique = [...new Map(items.map((item) => [key(item), item])).values()];
  if (seed === null) return unique;
  return unique.sort((a, b) => {
    const keyA = key(a);
    const keyB = key(b);
    return rank(keyA, seed) - rank(keyB, seed) || keyA.localeCompare(keyB);
  });
}

/** Alterna dois grupos já ordenados e sorteia apenas qual grupo abre a sequência. */
export function alternateBySeed<First, Second>(first: First[], second: Second[], seed: number | null): (First | Second)[] {
  const secondFirst = seed !== null && rank("store-provider-topic-start", seed) % 2 === 1;
  const a: (First | Second)[] = secondFirst ? second : first;
  const b: (First | Second)[] = secondFirst ? first : second;
  const alternated: (First | Second)[] = [];
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index++) {
    const fromA = a[index];
    if (fromA !== undefined) alternated.push(fromA);
    const fromB = b[index];
    if (fromB !== undefined) alternated.push(fromB);
  }
  return alternated;
}

type StoreProviderTopic<Store, Provider> =
  | { kind: "store"; items: Store[] }
  | { kind: "provider"; items: Provider[] };

function splitEvenly<T>(items: T[], count: number) {
  if (count <= 0) return [];
  return Array.from({ length: count }, (_, index) => items.slice(
    Math.floor(index * items.length / count),
    Math.floor((index + 1) * items.length / count),
  ));
}

/** Divide os dois cadastros em faixas equilibradas para alternar sem esconder ninguém. */
export function alternateStoreProviderTopics<Store, Provider>(
  stores: Store[],
  providers: Provider[],
  seed: number | null,
  maxPerTopic = 6,
): StoreProviderTopic<Store, Provider>[] {
  const size = Math.max(1, maxPerTopic);
  if (stores.length === 0) {
    return splitEvenly(providers, Math.ceil(providers.length / size)).map((items) => ({ kind: "provider", items }));
  }
  if (providers.length === 0) {
    return splitEvenly(stores, Math.ceil(stores.length / size)).map((items) => ({ kind: "store", items }));
  }
  const topicCount = Math.min(
    Math.max(Math.ceil(stores.length / size), Math.ceil(providers.length / size)),
    Math.min(stores.length, providers.length),
  );
  const storeTopics = splitEvenly(stores, topicCount).map((items): StoreProviderTopic<Store, Provider> => ({ kind: "store", items }));
  const providerTopics = splitEvenly(providers, topicCount).map((items): StoreProviderTopic<Store, Provider> => ({ kind: "provider", items }));
  return alternateBySeed(storeTopics, providerTopics, seed);
}

export function orderProducts<T extends { id: string; featured?: boolean }>(products: T[], seed: number | null) {
  const unique = [...new Map(products.map((product) => [product.id, product])).values()];
  return orderBySeed(unique, seed, (product) => `${product.featured ? "featured" : "common"}:${product.id}`);
}

export function partitionProducts<T extends { id: string; featured?: boolean }>(products: T[], seed: number | null) {
  const ordered = orderProducts(products, seed);
  return { featured: ordered.filter((p) => p.featured), common: ordered.filter((p) => !p.featured) };
}

/** Destaque herdado da loja apenas para exibição; nunca altera o cadastro do produto. */
export function partitionPublicProducts<T extends { id: string; storeId: string; featured?: boolean; active?: boolean }>(
  products: T[],
  stores: { id: string; featured?: boolean; blocked?: boolean }[],
  seed: number | null,
) {
  const visibleStores = new Map(stores.filter((s) => !s.blocked).map((s) => [s.id, s]));
  const visible = products
    .filter((p) => p.active !== false && visibleStores.has(p.storeId))
    .map((p) => ({ ...p, featured: !!p.featured || !!visibleStores.get(p.storeId)?.featured }));
  return partitionProducts(visible, seed);
}

export function toggleProduct(ids: Set<string>, id: string) {
  const next = new Set(ids);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function selectedProductsMessage(store: { id: string; name: string }, products: { storeId: string; name: string; price: number; image?: string }[]) {
  const selected = products.filter((p) => p.storeId === store.id);
  const items = selected.map((p) => {
    const price = Number.isFinite(p.price) && p.price > 0 ? ` — ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(p.price)}` : " — valor a combinar";
    return `• ${p.name}${price}`;
  });
  const photos = selected.flatMap((p) => {
    if (!p.image) return [];
    try {
      const image = new URL(p.image);
      return image.protocol === "https:" ? [`• ${p.name}: ${image.href}`] : [];
    } catch {
      return [];
    }
  });
  const photoSection = photos.length > 0 ? `\n\nFotos dos produtos:\n${photos.join("\n")}` : "";
  return `Confira estes produtos que encontrei na loja ${store.name}!\n\n${items.join("\n")}${photoSection}\n\nVeja todos os detalhes diretamente na loja:\n${publicProfileUrl("loja", store.id)}`;
}