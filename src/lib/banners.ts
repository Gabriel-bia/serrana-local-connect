import type { Banner, Product, Provider, ProviderService, Store } from "@/data/seed";

/** Banners ativos, com imagem e dentro do período programado, ordenados. */
export function visibleBanners(banners: Banner[], now: number): Banner[] {
  return banners
    .filter((b) => b.active !== false && !!b.image)
    .filter((b) => !b.startsAt || new Date(b.startsAt).getTime() <= now)
    .filter((b) => !b.endsAt || new Date(b.endsAt).getTime() > now)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

export type BannerPlace = { placement: "inicio" } | { placement: "loja"; storeId: string };

/** Banners visíveis no local pedido: página inicial ou a página de uma loja específica. */
export function bannersFor(banners: Banner[], place: BannerPlace, now: number): Banner[] {
  return visibleBanners(banners, now).filter((b) =>
    place.placement === "loja"
      ? b.placement === "loja" && b.displayStoreId === place.storeId
      : (b.placement ?? "inicio") === "inicio",
  );
}

/** Banners automáticos das lojas e prestadores marcados com "Destacar no banner". */
export function promotedBanners(
  stores: Store[],
  providers: Provider[],
  products: Product[],
  services: ProviderService[],
): Banner[] {
  const fromStores = stores
    .filter((s) => s.bannerFeatured && !s.blocked)
    .map((s): Banner => ({
      id: `auto-loja-${s.id}`,
      auto: true,
      title: s.name,
      subtitle: s.description,
      image: s.logo,
      photos: products.filter((p) => p.storeId === s.id && p.active !== false && p.image).slice(0, 3).map((p) => p.image),
      profileKind: "loja",
      profileId: s.id,
    }));
  const fromProviders = providers
    .filter((p) => p.bannerFeatured && !p.blocked)
    .map((p): Banner => ({
      id: `auto-prestador-${p.id}`,
      auto: true,
      title: p.name,
      subtitle: p.description,
      image: p.photo,
      photos: services.filter((s) => s.providerId === p.id && s.active !== false && s.image).slice(0, 3).map((s) => s.image),
      profileKind: "prestador",
      profileId: p.id,
    }));
  return [...fromStores, ...fromProviders];
}

/** Monta a rolagem da inicial somente com os banners cadastrados e os destaques automáticos. */
export function homeBanners(
  banners: Banner[],
  stores: Store[],
  providers: Provider[],
  products: Product[],
  services: ProviderService[],
  now: number,
): Banner[] {
  return [
    ...bannersFor(banners, { placement: "inicio" }, now),
    ...promotedBanners(stores, providers, products, services),
  ];
}

/** Rolagem automática definida no painel; o tempo fica sempre entre 3 e 10 segundos. */
export function carouselTiming(banners: Banner[]): { autoplay: boolean; intervalSeconds: number } {
  const first = banners.find((b) => !b.auto);
  const seconds = Number(first?.intervalSeconds ?? 5);
  return {
    autoplay: first ? first.autoplay !== false : true,
    intervalSeconds: Math.min(10, Math.max(3, Number.isFinite(seconds) ? seconds : 5)),
  };
}

export function isExternalLink(link: string) {
  return /^https?:\/\//i.test(link);
}
