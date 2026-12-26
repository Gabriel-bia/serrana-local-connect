import { Await, createFileRoute, Link, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { Suspense, useMemo, useRef, useEffect, useCallback, useState } from "react";
import * as Icons from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CategoryCarousel } from "@/components/CategoryCarousel";
import { ProviderCarousel } from "@/components/ProviderCarousel";
import { ServiceCarousel } from "@/components/ServiceCarousel";
import { StoreCarousel } from "@/components/StoreCarousel";
import { groupProviderServices } from "@/lib/service-discovery";
import { loadPriorityCatalog, type CatalogData } from "@/lib/catalog.functions";
import { primeCatalog } from "@/lib/store";
import heroBanner from "@/assets/hero-banner-serrana-v2.webp.asset.json";
import { useDiscovery } from "@/components/DiscoveryProvider";
import { alternateBySeed, orderBySeed, partitionPublicProducts } from "@/lib/discovery";
import { AdBannerCarousel } from "@/components/AdBannerCarousel";
import { bannersFor, carouselTiming, promotedBanners } from "@/lib/banners";
import { HomeCategoryMenu } from "@/components/HomeCategoryMenu";
import type { Banner } from "@/data/seed";

const HOME_HERO_BANNER: Banner = {
  id: "inicio-serrana-express",
  title: "Serrana Express — Encontre produtos e serviços da sua cidade em um só lugar",
  subtitle: "",
  image: heroBanner.url,
};


export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      { rel: "preload", as: "image", href: heroBanner.url, fetchPriority: "high" },
    ],
    meta: [
      { title: "Serrana Express — Vitrine digital da sua cidade" },
      { name: "description", content: "Encontre produtos, lojas e serviços locais em um só lugar. Fale direto com a loja pelo WhatsApp." },
      { property: "og:title", content: "Serrana Express" },
      { property: "og:description", content: "Vitrine digital de produtos, lojas e serviços locais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  // O banner é renderizado imediatamente; o catálogo chega em streaming.
  loader: () => ({ catalog: loadPriorityCatalog() }),
  errorComponent: CatalogError,
  component: HomePage,
});

function CatalogFallback() {
  return (
    <div className="container mx-auto flex min-h-[360px] items-center justify-center px-4 py-12 text-center" role="status">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-muted-foreground">Personalizando os melhores produtos para você</p>
        <div className="mx-auto h-1 w-44 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full w-1/3 rounded-full bg-primary [animation:loading-slide_1.1s_ease-in-out_infinite]" />
        </div>
      </div>
      <style>{`@keyframes loading-slide { 0% { transform: translateX(-110%); } 100% { transform: translateX(340%); } }`}</style>
    </div>
  );
}

function CatalogError({ reset }: ErrorComponentProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 bg-background px-4 text-center">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-2xl font-extrabold text-primary-foreground">
        SE
      </span>
      <p className="text-lg font-semibold text-foreground">
        Não foi possível carregar o catálogo agora.
      </p>
      <p className="text-sm text-muted-foreground">Verifique sua conexão e tente novamente.</p>
      <button
        onClick={reset}
        className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
      >
        Tentar novamente
      </button>
    </div>
  );
}

function HomePage() {
  const { catalog } = Route.useLoaderData();
  const navigate = useNavigate();
  const secretTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelSecretPress = useCallback(() => {
    if (secretTimer.current) {
      clearTimeout(secretTimer.current);
      secretTimer.current = null;
    }
  }, []);

  const startSecretPress = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    cancelSecretPress();
    secretTimer.current = setTimeout(() => {
      secretTimer.current = null;
      navigate({ to: "/dashboard" });
    }, 3000);
  }, [cancelSecretPress, navigate]);

  useEffect(() => cancelSecretPress, [cancelSecretPress]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      {/* A imagem institucional abre a rolagem; não há mais um banner fixo separado. */}
      <div className="container relative mx-auto px-4 pt-2 pb-4">
        <Suspense fallback={<AdBannerCarousel banners={[HOME_HERO_BANNER]} autoplay={false} bare heroLayout />}>
          <Await promise={catalog}>
            {(data) => <HomeBannerCarousel data={data} />}
          </Await>
        </Suspense>

        {/* Acesso administrativo oculto: pressione e segure por 3s */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          data-testid="acesso-admin-banner"
          onPointerDown={startSecretPress}
          onPointerUp={(event) => {
            event.preventDefault();
            event.stopPropagation();
            cancelSecretPress();
          }}
          onPointerLeave={cancelSecretPress}
          onPointerCancel={cancelSecretPress}
          onLostPointerCapture={cancelSecretPress}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="absolute right-0 top-0 z-20 h-[18%] w-[18%] cursor-default select-none border-0 bg-transparent p-0 outline-none"
          style={{ WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}
        />
      </div>

      <Suspense fallback={<CatalogFallback />}>
        <Await promise={catalog}>
          {(data) => <CatalogContent data={data} />}
        </Await>
      </Suspense>

      <Footer />
    </div>
  );
}

function HomeBannerCarousel({ data }: { data: CatalogData }) {
  const { banners, stores, products, providers, providerServices } = data;
  const adBanners = useMemo(
    () => [
      HOME_HERO_BANNER,
      ...bannersFor(banners, { placement: "inicio" }, Date.now()),
      ...promotedBanners(stores, providers, products, providerServices),
    ],
    [banners, stores, providers, products, providerServices],
  );
  const bannerTiming = carouselTiming(banners);
  return <AdBannerCarousel banners={adBanners} {...bannerTiming} bare heroLayout />;
}

function CatalogContent({ data }: { data: CatalogData }) {
  const {
    categories,
    stores: allStores,
    products: allProducts,
    providers: allProviders,
    serviceCategories,
    providerServices,
  } = data;
  // As próximas telas reaproveitam este catálogo e abrem sem nova espera.
  useEffect(() => { primeCatalog(data); }, [data]);
  const { seed: discoverySeed } = useDiscovery();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const seed = hydrated ? discoverySeed : null;

  const stores = useMemo(
    () => orderBySeed(allStores.filter((s) => !s.blocked), seed, (store) => `store:${store.id}`),
    [allStores, seed],
  );
  const { featured, common } = useMemo(() => partitionPublicProducts(allProducts, allStores, seed), [allProducts, allStores, seed]);
  const products = [...featured, ...common];
  const providers = useMemo(
    () => orderBySeed(allProviders.filter((p) => !p.blocked), seed, (provider) => `provider:${provider.id}`),
    [allProviders, seed],
  );
  const providerById = Object.fromEntries(providers.map((provider) => [provider.id, provider]));
  const serviceSections = useMemo(() => {
    const grouped = groupProviderServices(providerServices, serviceCategories, providers);
    return orderBySeed(grouped, seed, (section) => `service-topic:${section.category.id}`).map((section) => ({
      ...section,
      services: orderBySeed(section.services, seed, (service) => `service:${service.id}`),
    }));
  }, [providerServices, serviceCategories, providers, seed]);
  const storeById = useMemo(
    () => Object.fromEntries(stores.map((s) => [s.id, s])),
    [stores],
  );

  // Agrupar produtos por categoria (dinâmico, ignora vazias)
  const sections = useMemo(() => {
    const byCat = new Map<string, typeof products>();
    for (const p of common) {
      const list = byCat.get(p.categoryId) ?? [];
      list.push(p);
      byCat.set(p.categoryId, list);
    }
    const grouped = categories
      .map((cat) => {
        const list = byCat.get(cat.id) ?? [];
        return { category: cat, products: list };
      })
      .filter((s) => s.products.length > 0);
    return orderBySeed(grouped, seed, (section) => `product-topic:${section.category.id}`);
  }, [common, categories, seed]);

  // Uma sequência única de categorias: produtos e serviços se alternam, sem títulos genéricos.
  const categoryTopics = useMemo(() => {
    const productTopics = sections.map((section) => ({ kind: "product" as const, section }));
    const serviceTopics = serviceSections.map((section) => ({ kind: "service" as const, section }));
    return alternateBySeed(productTopics, serviceTopics, seed);
  }, [sections, serviceSections, seed]);

  // Agrupar prestadores por categoria de serviço (dinâmico, ignora vazias)
  const providerSections = useMemo(() => {
    const byCat = new Map<string, typeof providers>();
    for (const p of providers) {
      for (const cid of p.categoryIds ?? []) {
        const list = byCat.get(cid) ?? [];
        list.push(p);
        byCat.set(cid, list);
      }
    }
    const grouped = serviceCategories
      .map((cat) => ({ category: cat, providers: (byCat.get(cat.id) ?? []).slice(0, 20) }))
      .filter((s) => s.providers.length > 0);
    return orderBySeed(grouped, seed, (section) => `provider-topic:${section.category.id}`);
  }, [providers, serviceCategories, seed]);

  // Lojas e prestadores também aparecem por categoria, alternados e sem rótulos genéricos.
  const storeSections = useMemo(() => {
    const byCat = new Map<string, typeof stores>();
    for (const store of stores) {
      const list = byCat.get(store.categoryId) ?? [];
      list.push(store);
      byCat.set(store.categoryId, list);
    }
    const grouped = categories
      .map((category) => ({ category, stores: byCat.get(category.id) ?? [] }))
      .filter((section) => section.stores.length > 0);
    return orderBySeed(grouped, seed, (section) => `store-topic:${section.category.id}`);
  }, [stores, categories, seed]);
  const profileTopics = useMemo(() => {
    const storeTopics = storeSections.map((section) => ({ kind: "store" as const, section }));
    const providerTopics = providerSections.map((section) => ({ kind: "provider" as const, section }));
    return alternateBySeed(storeTopics, providerTopics, seed);
  }, [storeSections, providerSections, seed]);

  return (
    <>
      <HomeCategoryMenu
        productCategories={sections.map((section) => section.category)}
        providerCategories={providerSections.map((section) => section.category)}
        seed={seed}
      />
      {featured.length > 0 && <section className="container mx-auto px-4 py-4 md:py-6" aria-label="Produtos em destaque">
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Icons.Star className="h-4 w-4" /></span>
          <h2 className="text-base font-bold sm:text-xl md:text-2xl">Em destaque</h2>
        </div>
        <CategoryCarousel products={featured} storeById={storeById} compact />
      </section>}
      {profileTopics.map((topic) => {
        const category = topic.section.category;
        const Icon = (Icons as unknown as Record<string, Icons.LucideIcon>)[category.icon] ?? Icons.Tag;
        return (
          <section
            key={`${topic.kind}-${category.id}`}
            className="container mx-auto px-4 py-4 md:py-6"
            aria-label={category.name}
            data-discovery-topic={topic.kind}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <h2 className="min-w-0 text-lg font-bold sm:text-xl md:text-2xl">{category.name}</h2>
              </div>
              {topic.kind === "store" ? (
                <Link to="/lojas" className="shrink-0 text-sm font-semibold text-primary hover:underline">Ver todas</Link>
              ) : (
                <Link to="/prestadores" search={{ q: "", cat: category.id, city: "" }} className="shrink-0 text-sm font-semibold text-primary hover:underline">Ver todos</Link>
              )}
            </div>
            {topic.kind === "store" ? (
              <StoreCarousel stores={topic.section.stores} />
            ) : (
              <ProviderCarousel providers={topic.section.providers} categoryName={category.name} compact />
            )}
          </section>
        );
      })}

      {categoryTopics.map((topic) => {
        const category = topic.section.category;
        const Icon = (Icons as unknown as Record<string, Icons.LucideIcon>)[category.icon] ?? Icons.Tag;
        return (
          <section
            key={`${topic.kind}-${category.id}`}
            className="container mx-auto px-4 py-4 md:py-6"
            aria-label={category.name}
            data-category-topic={topic.kind}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Icon className="h-4 w-4 shrink-0 text-primary" />
                <h2 className="min-w-0 text-base font-bold sm:text-lg">{category.name}</h2>
              </div>
              {topic.kind === "product" ? (
                <Link to="/categoria/$slug" params={{ slug: category.slug }} className="shrink-0 text-sm font-semibold text-primary hover:underline">Ver todos</Link>
              ) : (
                <Link to="/prestadores" search={{ q: "", cat: category.id, city: "" }} className="shrink-0 text-sm font-semibold text-primary hover:underline">Ver todos</Link>
              )}
            </div>
            {topic.kind === "product" ? (
              <CategoryCarousel products={topic.section.products} storeById={storeById} compact />
            ) : (
              <ServiceCarousel services={topic.section.services} providerById={providerById} compact />
            )}
          </section>
        );
      })}

      {stores.length === 0 && providers.length === 0 && sections.length === 0 && serviceSections.length === 0 && featured.length === 0 && (
        <section className="container mx-auto px-4 py-16 text-center">
          <p className="text-muted-foreground">Nenhum produto, loja ou serviço cadastrado ainda.</p>
        </section>
      )}
    </>
  );
}
