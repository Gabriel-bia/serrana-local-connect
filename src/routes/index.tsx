import { Await, createFileRoute, Link, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { Suspense, useMemo, useRef, useEffect, useCallback } from "react";
import * as Icons from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CategoryCarousel } from "@/components/CategoryCarousel";
import { ProviderCarousel } from "@/components/ProviderCarousel";
import { ServiceCarousel } from "@/components/ServiceCarousel";
import { groupProviderServices } from "@/lib/service-discovery";
import { loadPriorityCatalog, type CatalogData } from "@/lib/catalog.functions";
import { primeCatalog } from "@/lib/store";
import heroBanner from "@/assets/hero-banner-serrana-v2.webp.asset.json";
import { useDiscovery } from "@/components/DiscoveryProvider";
import { orderBySeed, partitionPublicProducts } from "@/lib/discovery";
import { AdBannerCarousel } from "@/components/AdBannerCarousel";
import { bannersFor, carouselTiming, promotedBanners } from "@/lib/banners";
import { HomeCategoryMenu } from "@/components/HomeCategoryMenu";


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

      {/* Hero */}
      <section className="relative bg-white">
        <div className="relative">
          <img
            src={heroBanner.url}
            alt="Serrana Express — Encontre produtos e serviços da sua cidade em um só lugar"
            className="block w-full h-auto object-cover"
            width={1717}
            height={916}
            loading="eager"
            fetchPriority="high"
          />
          {/* Acesso administrativo oculto: pressione e segure por 3s */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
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

      </section>

      <Suspense fallback={<CatalogFallback />}>
        <Await promise={catalog}>
          {(data) => <CatalogContent data={data} />}
        </Await>
      </Suspense>

      <Footer />
    </div>
  );
}

function CatalogContent({ data }: { data: CatalogData }) {
  const {
    categories,
    stores: allStores,
    products: allProducts,
    providers: allProviders,
    serviceCategories,
    providerServices,
    banners,
  } = data;
  // As próximas telas reaproveitam este catálogo e abrem sem nova espera.
  useEffect(() => { primeCatalog(data); }, [data]);
  const adBanners = useMemo(
    () => [
      ...bannersFor(banners, { placement: "inicio" }, Date.now()),
      ...promotedBanners(allStores, allProviders, allProducts, providerServices),
    ],
    [banners, allStores, allProviders, allProducts, providerServices],
  );
  const bannerTiming = carouselTiming(banners);
  const { seed } = useDiscovery();

  const stores = allStores.filter((s) => !s.blocked);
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

  return (
    <>
      <HomeCategoryMenu
        productCategories={sections.map((section) => section.category)}
        providerCategories={providerSections.map((section) => section.category)}
        seed={seed}
      />
      <AdBannerCarousel banners={adBanners} {...bannerTiming} />

      {featured.length > 0 && <section className="container mx-auto px-4 py-4 md:py-6" aria-label="Produtos em destaque">
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Icons.Star className="h-4 w-4" /></span>
          <h2 className="text-base font-bold sm:text-xl md:text-2xl">Em destaque</h2>
        </div>
        <CategoryCarousel products={featured} storeById={storeById} compact />
      </section>}
      {/* Produtos comuns intercalados com prestadores */}
      {sections.length === 0 && providerSections.length === 0 && serviceSections.length === 0 && featured.length === 0 ? (
        <section className="container mx-auto px-4 py-16 text-center">
          <p className="text-muted-foreground">Nenhum produto cadastrado ainda.</p>
        </section>
      ) : (
        (() => {
          const interleaved: Array<
            | { kind: "product"; data: (typeof sections)[number] }
            | { kind: "provider"; data: (typeof providerSections)[number] }
            | { kind: "service"; data: (typeof serviceSections)[number] }
          > = [];
          const max = Math.max(sections.length, providerSections.length, serviceSections.length);
          for (let i = 0; i < max; i++) {
            const productSection = sections[i];
            const providerSection = providerSections[i];
            const serviceSection = serviceSections[i];
            if (productSection) interleaved.push({ kind: "product", data: productSection });
            if (providerSection) interleaved.push({ kind: "provider", data: providerSection });
            if (serviceSection) interleaved.push({ kind: "service", data: serviceSection });
          }
          return interleaved.map((item) => {
            if (item.kind === "service") {
              const { category, services } = item.data;
              const Icon = (Icons as unknown as Record<string, Icons.LucideIcon>)[category.icon] ?? Icons.Wrench;
              return (
                <section key={`services-${category.id}`} className="container mx-auto px-4 py-4 md:py-6" aria-label={`Serviços — ${category.name}`}>
                  <div className="mb-4 flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Icon className="h-4 w-4" /></span>
                    <h2 className="min-w-0 text-lg font-bold sm:text-xl md:text-2xl">Serviços — {category.name}</h2>
                  </div>
                  <ServiceCarousel services={services} providerById={providerById} compact />
                </section>
              );
            }
            if (item.kind === "product") {
              const { category, products } = item.data;
              const Icon =
                (Icons as unknown as Record<string, Icons.LucideIcon>)[category.icon] ?? Icons.Tag;
              return (
                <section key={`p-${category.id}`} className="container mx-auto px-4 py-4 md:py-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h2 className="truncate text-lg sm:text-xl md:text-2xl font-bold">
                        {category.name}
                      </h2>
                    </div>
                    <Link
                      to="/categoria/$slug"
                      params={{ slug: category.slug }}
                      className="shrink-0 text-sm font-semibold text-primary hover:underline"
                    >
                      Ver todos
                    </Link>
                  </div>
                  <CategoryCarousel products={products} storeById={storeById} compact />
                </section>
              );
            }
            const { category, providers: catProviders } = item.data;
            const Icon =
              (Icons as unknown as Record<string, Icons.LucideIcon>)[category.icon] ?? Icons.Wrench;
            return (
              <section key={`sp-${category.id}`} className="container mx-auto px-4 py-4 md:py-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h2 className="truncate text-lg sm:text-xl md:text-2xl font-bold">
                      {category.name}
                    </h2>
                  </div>
                  <Link
                    to="/prestadores"
                    search={{ q: "", cat: category.id, city: "" }}
                    className="shrink-0 text-sm font-semibold text-primary hover:underline"
                  >
                    Ver todos
                  </Link>
                </div>
                <ProviderCarousel providers={catProviders} categoryName={category.name} compact />
              </section>
            );
          });
        })()
      )}
    </>
  );
}
