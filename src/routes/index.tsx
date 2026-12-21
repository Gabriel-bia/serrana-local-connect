import { createFileRoute, Link, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { Search, ShoppingBag, Store as StoreIcon, Wrench, MapPin } from "lucide-react";
import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import * as Icons from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CategoryCarousel } from "@/components/CategoryCarousel";
import { ProviderCarousel } from "@/components/ProviderCarousel";
import { ServiceCarousel } from "@/components/ServiceCarousel";
import { groupProviderServices } from "@/lib/service-discovery";
import { loadPriorityCatalog } from "@/lib/catalog.functions";
import heroBanner from "@/assets/hero-banner-serrana-v2.webp.asset.json";
import { useDiscovery } from "@/components/DiscoveryProvider";
import { orderBySeed, partitionPublicProducts } from "@/lib/discovery";
import { AdBannerCarousel } from "@/components/AdBannerCarousel";
import { visibleBanners } from "@/lib/banners";


export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      { rel: "preload", as: "image", href: heroBanner.url, fetchpriority: "high" },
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
  // Carrega o catálogo no servidor: o primeiro HTML já vem com produtos e lojas.
  loader: async () => loadPriorityCatalog(),
  pendingMs: 0,
  pendingComponent: LoadingScreen,
  errorComponent: CatalogError,
  component: Index,
});

const shortcuts = [
  { icon: ShoppingBag, label: "Produtos", href: "/produtos" },
  { icon: StoreIcon, label: "Lojas", href: "/lojas" },
  { icon: Wrench, label: "Serviços", href: "/prestadores" },
  { icon: MapPin, label: "Perto de Você", href: "/categorias" },
] as const;

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-background px-4 text-center">
      <span className="inline-flex h-20 w-20 animate-pulse items-center justify-center rounded-2xl bg-primary text-3xl font-extrabold text-primary-foreground shadow-[var(--shadow-glow)]">
        SE
      </span>
      <div className="space-y-1">
        <p className="text-lg font-semibold text-foreground sm:text-xl">
          Personalizando os melhores produtos para você
        </p>
        <p className="text-sm text-muted-foreground">Serrana Express — preparando o catálogo…</p>
      </div>
      <div className="h-1 w-44 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full w-1/3 rounded-full bg-primary [animation:loading-slide_1.1s_ease-in-out_infinite]" />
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

function Index() {
  const {
    categories,
    stores: allStores,
    products: allProducts,
    providers: allProviders,
    serviceCategories,
    providerServices,
    banners,
  } = Route.useLoaderData();
  const adBanners = useMemo(() => visibleBanners(banners, Date.now()), [banners]);
  const [q, setQ] = useState("");
  const { seed } = useDiscovery();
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


        <div className="container mx-auto px-4 -mt-4 md:-mt-8 relative z-10">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              window.location.href = `/produtos?q=${encodeURIComponent(q)}`;
            }}
            className="flex w-full items-center gap-2 rounded-full bg-white p-1.5 shadow-[var(--shadow-glow)] ring-1 ring-primary/10 md:max-w-2xl md:mx-auto"
          >
            <Search className="ml-3 h-5 w-5 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="O que você procura hoje?"
              className="min-w-0 flex-1 bg-transparent px-2 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <button className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 sm:px-5">
              <Search className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">Buscar</span>
              <span className="sm:hidden">Buscar</span>
            </button>
          </form>
        </div>

        <div className="container mx-auto px-4 pt-6 pb-8 md:pb-12">
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            {shortcuts.map((s) => (
              <Link key={s.label} to={s.href} className="flex flex-col items-center gap-2 text-center">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white text-primary shadow-[var(--shadow-card)] ring-1 ring-primary/20 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-glow)] sm:h-16 sm:w-16">
                  <s.icon className="h-6 w-6 sm:h-7 sm:w-7" />
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-foreground sm:text-xs">
                  {s.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <AdBannerCarousel banners={adBanners} />

      {featured.length > 0 && <section className="container mx-auto px-4 py-6" aria-label="Produtos em destaque">
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Icons.Star className="h-4 w-4" /></span>
          <h2 className="text-lg font-bold sm:text-xl md:text-2xl">Produtos em destaque</h2>
        </div>
        <CategoryCarousel products={featured} storeById={storeById} />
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
                <section key={`services-${category.id}`} className="container mx-auto px-4 py-6" aria-label={`Serviços — ${category.name}`}>
                  <div className="mb-4 flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Icon className="h-4 w-4" /></span>
                    <h2 className="min-w-0 text-lg font-bold sm:text-xl md:text-2xl">Serviços — {category.name}</h2>
                  </div>
                  <ServiceCarousel services={services} providerById={providerById} />
                </section>
              );
            }
            if (item.kind === "product") {
              const { category, products } = item.data;
              const Icon =
                (Icons as unknown as Record<string, Icons.LucideIcon>)[category.icon] ?? Icons.Tag;
              return (
                <section key={`p-${category.id}`} className="container mx-auto px-4 py-6">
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
                  <CategoryCarousel products={products} storeById={storeById} />
                </section>
              );
            }
            const { category, providers: catProviders } = item.data;
            const Icon =
              (Icons as unknown as Record<string, Icons.LucideIcon>)[category.icon] ?? Icons.Wrench;
            return (
              <section key={`sp-${category.id}`} className="container mx-auto px-4 py-6">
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
                <ProviderCarousel providers={catProviders} categoryName={category.name} />
              </section>
            );
          });
        })()
      )}


      <Footer />
    </div>
  );
}
