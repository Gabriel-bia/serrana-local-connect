import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { Search } from "lucide-react";
import { z } from "zod";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { StoreCard } from "@/components/StoreCard";
import { ServiceOfferCard } from "@/components/ServiceOfferCard";
import { useData, useDataReady, loadCatalogSeed } from "@/lib/store";
import { useDiscovery } from "@/components/DiscoveryProvider";
import { orderBySeed } from "@/lib/discovery";
import { matchesCatalogSearch } from "@/lib/catalog-search";

const searchSchema = z.object({
  q: z.string().default(""),
  type: z.string().default("produtos"),
  cat: z.string().default(""),
  loja: z.string().default(""),
  ord: z.string().default("relevancia"),
});

export const Route = createFileRoute("/busca")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Buscar — Serrana Express" },
      { name: "description", content: "Busque produtos, lojas e serviços locais e filtre por categoria." },
      { property: "og:title", content: "Buscar — Serrana Express" },
      { property: "og:description", content: "Encontre produtos, lojas e serviços da sua cidade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: loadCatalogSeed,
  component: BuscaPage,
});

function BuscaPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/busca" });
  const ready = useDataReady();
  const { seed } = useDiscovery();
  const { products: allProducts, stores: allStores, providers: allProviders, providerServices: allServices, categories, serviceCategories } = useData();
  const type = search.type === "lojas" || search.type === "servicos" ? search.type : "produtos";

  const update = (patch: Partial<typeof search>) => {
    void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) });
  };

  const stores = useMemo(() => allStores.filter((store) => !store.blocked), [allStores]);
  const storeById = useMemo(() => Object.fromEntries(stores.map((store) => [store.id, store])), [stores]);
  const providers = useMemo(() => allProviders.filter((provider) => !provider.blocked), [allProviders]);
  const providerById = useMemo(() => Object.fromEntries(providers.map((provider) => [provider.id, provider])), [providers]);

  const results = useMemo(() => {
    if (type === "lojas") {
      const filtered = stores.filter((store) => {
        if (search.cat && store.categoryId !== search.cat) return false;
        const category = categories.find((item) => item.id === store.categoryId);
        return matchesCatalogSearch([store.name, store.description, category?.name], search.q);
      });
      return { kind: "lojas" as const, items: orderBySeed(filtered, seed, (store) => `store:${store.id}`) };
    }
    if (type === "servicos") {
      const filtered = allServices.filter((service) => {
        const provider = providerById[service.providerId];
        if (!service.active || !provider) return false;
        if (search.cat && service.categoryId !== search.cat) return false;
        const category = serviceCategories.find((item) => item.id === service.categoryId);
        return matchesCatalogSearch([service.name, service.description, provider.name, category?.name], search.q);
      });
      return { kind: "servicos" as const, items: orderBySeed(filtered, seed, (service) => `service:${service.id}`) };
    }
    const filtered = allProducts.filter((product) => {
      const store = storeById[product.storeId];
      if (product.active === false || !store) return false;
      if (search.cat && product.categoryId !== search.cat) return false;
      if (search.loja && product.storeId !== search.loja) return false;
      const category = categories.find((item) => item.id === product.categoryId);
      return matchesCatalogSearch([product.name, product.description, store.name, category?.name], search.q);
    });
    const ordered = orderBySeed(filtered, seed, (product) => `product:${product.id}`);
    if (search.ord === "preco-asc") ordered.sort((a, b) => (a.price > 0 ? a.price : Infinity) - (b.price > 0 ? b.price : Infinity));
    if (search.ord === "preco-desc") ordered.sort((a, b) => (b.price > 0 ? b.price : -1) - (a.price > 0 ? a.price : -1));
    return { kind: "produtos" as const, items: ordered };
  }, [type, stores, categories, search, allServices, providerById, serviceCategories, seed, allProducts, storeById]);

  const activeCategories = type === "servicos" ? serviceCategories : categories;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="container mx-auto flex-1 px-4 py-6">
        <h1 className="text-2xl font-bold md:text-3xl">Buscar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Encontre produtos, lojas e serviços locais.</p>

        <div className="relative mt-5">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search.q}
            onChange={(event) => update({ q: event.target.value })}
            placeholder="O que você procura?"
            aria-label="Buscar no catálogo"
            className="w-full rounded-full border border-border bg-card py-3 pl-10 pr-4 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="mt-4 grid grid-cols-3 rounded-xl bg-muted p-1" aria-label="Tipo de busca">
          {([{ id: "produtos", label: "Produtos" }, { id: "lojas", label: "Lojas" }, { id: "servicos", label: "Serviços" }] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => update({ type: item.id, cat: "", loja: "", ord: "relevancia" })}
              className={`rounded-lg px-2 py-2 text-sm font-semibold ${type === item.id ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
              aria-pressed={type === item.id}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className={`mt-4 grid gap-3 ${type === "produtos" ? "sm:grid-cols-3" : ""}`}>
          <select aria-label="Filtrar categoria" value={search.cat} onChange={(event) => update({ cat: event.target.value })} className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm">
            <option value="">Todas as categorias</option>
            {activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          {type === "produtos" && (
            <>
              <select aria-label="Filtrar por loja" value={search.loja} onChange={(event) => update({ loja: event.target.value })} className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm">
                <option value="">Todas as lojas</option>
                {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
              </select>
              <select aria-label="Ordenar produtos" value={search.ord} onChange={(event) => update({ ord: event.target.value })} className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm">
                <option value="relevancia">Ordem da vitrine</option>
                <option value="preco-asc">Menor preço</option>
                <option value="preco-desc">Maior preço</option>
              </select>
            </>
          )}
        </div>

        {!ready ? (
          <p className="py-16 text-center text-muted-foreground" role="status">Carregando o catálogo…</p>
        ) : (
          <>
            <p className="mt-6 text-sm text-muted-foreground">{results.items.length} {results.items.length === 1 ? "resultado" : "resultados"}</p>
            {results.items.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">Nenhum resultado com esses filtros.</div>
            ) : results.kind === "lojas" ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {results.items.map((store) => <StoreCard key={store.id} store={store} categoryName={categories.find((category) => category.id === store.categoryId)?.name} />)}
              </div>
            ) : results.kind === "servicos" ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {results.items.map((service) => <ServiceOfferCard key={service.id} service={service} provider={providerById[service.providerId]} />)}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {results.items.map((product) => <ProductCard key={product.id} product={product} store={storeById[product.storeId]} />)}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
