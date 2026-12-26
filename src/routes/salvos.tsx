import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { ServiceOfferCard } from "@/components/ServiceOfferCard";
import { useBag, useBagReady } from "@/lib/bag-store";
import { savedKey } from "@/lib/session-bag";
import { loadCatalogSeed, useData, useDataReady } from "@/lib/store";

export const Route = createFileRoute("/salvos")({
  head: () => ({
    meta: [
      { title: "Salvos — Serrana Express" },
      { name: "description", content: "Veja os produtos e serviços salvos nesta visita ao Serrana Express." },
      { property: "og:title", content: "Salvos — Serrana Express" },
      { property: "og:description", content: "Sua lista temporária de favoritos locais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: loadCatalogSeed,
  component: SalvosPage,
});

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5";

function SalvosPage() {
  const { saved } = useBag();
  const bagReady = useBagReady();
  const dataReady = useDataReady();
  const { products, stores, providerServices, providers } = useData();
  const visibleStores = new Map(stores.filter((s) => !s.blocked).map((s) => [s.id, s]));
  const visibleProviders = new Map(providers.filter((p) => !p.blocked).map((p) => [p.id, p]));
  const savedProducts = products.filter((p) => p.active !== false && visibleStores.has(p.storeId) && saved.includes(savedKey("produto", p.id)));
  const savedServices = providerServices.filter((s) => s.active && visibleProviders.has(s.providerId) && saved.includes(savedKey("servico", s.id)));

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {!bagReady || !dataReady ? (
        <main className="container mx-auto grid flex-1 place-items-center px-4 py-16 text-sm text-muted-foreground">Carregando seus salvos…</main>
      ) : savedProducts.length + savedServices.length === 0 ? (
        <main className="container mx-auto flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary"><Heart className="h-8 w-8" /></span>
          <h1 className="mt-5 text-2xl font-bold">Seus salvos</h1>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">Nenhum item salvo nesta visita. Toque no coração de um produto ou serviço para guardar aqui.</p>
          <Link to="/produtos" className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Explorar produtos</Link>
        </main>
      ) : (
        <main className="container mx-auto flex-1 space-y-8 px-4 py-6">
          <div>
            <h1 className="text-2xl font-bold">Seus salvos</h1>
            <p className="mt-1 text-sm text-muted-foreground">Ficam guardados somente nesta visita.</p>
          </div>
          {savedProducts.length > 0 && (
            <section aria-label="Produtos salvos">
              <h2 className="mb-3 text-base font-bold">Produtos</h2>
              <div className={grid}>{savedProducts.map((p) => { const store = visibleStores.get(p.storeId); return <ProductCard key={p.id} product={p} {...(store ? { store } : {})} compact />; })}</div>
            </section>
          )}
          {savedServices.length > 0 && (
            <section aria-label="Serviços salvos">
              <h2 className="mb-3 text-base font-bold">Serviços</h2>
              <div className={grid}>{savedServices.map((s) => { const provider = visibleProviders.get(s.providerId); return <ServiceOfferCard key={s.id} service={s} {...(provider ? { provider } : {})} compact />; })}</div>
            </section>
          )}
        </main>
      )}
      <Footer />
    </div>
  );
}
