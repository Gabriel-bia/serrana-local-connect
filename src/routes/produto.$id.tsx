import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ExternalLink, Send, Store as StoreIcon, Tag } from "lucide-react";
import { useState } from "react";
import { AddToBagButton, SaveButton } from "@/components/BagButtons";
import { OrderShareDialog, type OrderShare } from "@/components/OrderShareDialog";
import { singleItemMessage } from "@/lib/session-bag";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useData, useDataReady, formatPrice, loadCatalogSeed, buildWhatsappLink } from "@/lib/store";
import { BackButton } from "@/components/BackButton";
import { productWhatsapp } from "@/lib/product-contact";
import { itemContactMessage } from "@/lib/whatsapp";
import { ShareButton } from "@/components/ShareButton";
import { productShareMessage, publicProductUrl } from "@/lib/discovery";
import { logWhatsappClick } from "@/lib/whatsapp-clicks";

export const Route = createFileRoute("/produto/$id")({
  head: ({ params }) => ({ meta: [
    { title: `Produto ${params.id} — Serrana Express` },
    { name: "description", content: "Confira preço e detalhes deste produto e fale com a loja na Serrana Express." },
    { property: "og:title", content: `Produto ${params.id} — Serrana Express` },
    { property: "og:description", content: "Veja os detalhes deste produto de uma loja local." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: loadCatalogSeed,
  component: ProdutoPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">Produto não encontrado<BackButton fallback="/produtos" /></div>
  ),
});

function ProdutoPage() {
  const { id } = Route.useParams();
  const ready = useDataReady();
  const [sharing, setSharing] = useState(false);
  const { products, stores, categories } = useData();
  if (!ready) return <div className="min-h-screen grid place-items-center">Carregando produto…</div>;
  const product = products.find((p) => p.id === id);
  if (!product || product.active === false) throw notFound();
  const store = stores.find((s) => s.id === product.storeId);
  if (!store || store.blocked) throw notFound();
  const category = categories.find((c) => c.id === product.categoryId);
  const contact = productWhatsapp(product, store);
  const order: OrderShare = {
    image: { sellerName: store.name, sellerLogo: store.logo, lines: [{ name: product.name, image: product.image, unitPrice: product.price }], description: product.description },
    text: singleItemMessage("produto", product, publicProductUrl(product.id)),
    contactId: store.id,
    contactName: store.name,
    whatsapp: contact,
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="container mx-auto px-4 py-8 flex-1">
        <BackButton fallback="/produtos" className="mb-4" />
        <div className="grid gap-8 md:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
            <img src={product.image} alt={product.name} className="aspect-square w-full object-cover" />
          </div>
          <div>
            {category && (
              <Link to="/categoria/$slug" params={{ slug: category.slug }} className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-primary">
                <Tag className="h-3 w-3" /> {category.name}
              </Link>
            )}
            <h1 className="mt-2 text-3xl md:text-4xl font-bold">{product.name}</h1>
            {store && (
              <Link to="/loja/$id" params={{ id: store.id }} className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <StoreIcon className="h-4 w-4" /> {store.name}
              </Link>
            )}
            {product.price > 0 ? (
              <p className="mt-4 text-4xl font-extrabold text-primary">{formatPrice(product.price)}</p>
            ) : (
              <p className="mt-4 text-2xl font-bold text-muted-foreground">Preço a combinar com a loja</p>
            )}
            <p className="mt-4 text-foreground/80 leading-relaxed">{product.description}</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <AddToBagButton productId={product.id} name={product.name} variant="full" />
              <SaveButton kind="produto" id={product.id} name={product.name} variant="full" />
              {contact && (
                <button type="button" onClick={() => setSharing(true)} className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 font-semibold text-primary transition hover:bg-primary/10">
                  <Send className="h-5 w-5" /> Enviar com as fotos
                </button>
              )}
              {contact && <ShareButton variant="contact" label="Falar com a loja" title={product.name}
                text={itemContactMessage("produto", product)} url={publicProductUrl(product.id)} imageUrl={product.image}
                contactLink={buildWhatsappLink(contact, itemContactMessage("produto", product), true)} contactName={store.name}
                onClick={() => logWhatsappClick({ storeId: store.id, storeName: store.name })} />}

              {store && (
                <Link
                  to="/loja/$id"
                  params={{ id: store.id }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-3 font-semibold transition hover:bg-muted"
                >
                  <StoreIcon className="h-5 w-5" /> Ver loja
                </Link>
              )}
              {product.externalLink && (
                <a
                  href={product.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 font-semibold text-primary transition hover:bg-primary/10"
                >
                  <ExternalLink className="h-5 w-5" /> Acessar link do produto
                </a>
              )}
              <div className="sm:col-span-2">
                <ShareButton
                  title={product.name}
                  text={productShareMessage(product)}
                  url={publicProductUrl(product.id)}
                  imageUrl={product.image}
                />
              </div>
            </div>
          </div>
        </div>
      </main>
      <OrderShareDialog order={sharing ? order : null} onClose={() => setSharing(false)} />
      <Footer />
    </div>
  );
}
