import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Send, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OrderShareDialog, type OrderShare } from "@/components/OrderShareDialog";
import { bagApi, useBag, useBagReady } from "@/lib/bag-store";
import { cardImageUrl } from "@/lib/card-image";
import { FULFILLMENT_LABEL, bagGroups, clearStore, orderMessage, priceLabel, setQuantity, totalLabel, type Fulfillment } from "@/lib/session-bag";
import { loadCatalogSeed, useData, useDataReady } from "@/lib/store";

export const Route = createFileRoute("/sacola")({
  head: () => ({
    meta: [
      { title: "Sacola — Serrana Express" },
      { name: "description", content: "Organize produtos por loja nesta visita e envie cada pedido pelo WhatsApp." },
      { property: "og:title", content: "Sacola — Serrana Express" },
      { property: "og:description", content: "Sua sacola temporária de produtos locais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: loadCatalogSeed,
  component: SacolaPage,
});

const stepButton = "inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background transition hover:bg-muted";

function SacolaPage() {
  const bag = useBag();
  const bagReady = useBagReady();
  const dataReady = useDataReady();
  const { products, stores } = useData();
  const [sending, setSending] = useState<string | null>(null);
  const groups = bagGroups(bag, products, stores);
  const sendingGroup = groups.find((g) => g.store.id === sending);
  const order: OrderShare | null = sendingGroup
    ? {
        image: {
          sellerName: sendingGroup.store.name,
          sellerLogo: sendingGroup.store.logo,
          lines: sendingGroup.lines.map((l) => ({ name: l.product.name, image: l.product.image, quantity: l.quantity, unitPrice: l.product.price, subtotal: l.subtotal })),
          total: totalLabel(sendingGroup),
          ...(sendingGroup.lines.length === 1 ? { description: sendingGroup.lines[0]?.product.description ?? "" } : {}),
          customerName: bag.customerName,
          fulfillment: bag.fulfillment[sendingGroup.store.id] ? FULFILLMENT_LABEL[bag.fulfillment[sendingGroup.store.id] as Exclude<Fulfillment, "">] : "",
          note: bag.notes[sendingGroup.store.id] ?? "",
        },
        text: orderMessage(sendingGroup, { customerName: bag.customerName, fulfillment: bag.fulfillment[sendingGroup.store.id] ?? "", note: bag.notes[sendingGroup.store.id] ?? "" }),
        contactId: sendingGroup.store.id,
        contactName: sendingGroup.store.name,
        whatsapp: sendingGroup.store.whatsapp,
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {!bagReady || !dataReady ? (
        <main className="container mx-auto grid flex-1 place-items-center px-4 py-16 text-sm text-muted-foreground">Carregando sua sacola…</main>
      ) : groups.length === 0 ? (
        <main className="container mx-auto flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary"><ShoppingBag className="h-8 w-8" /></span>
          <h1 className="mt-5 text-2xl font-bold">Sua sacola está vazia</h1>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">Escolha produtos nas lojas para montar seu pedido. Os itens ficam somente nesta visita.</p>
          <Link to="/lojas" className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Encontrar lojas</Link>
        </main>
      ) : (
        <main className="container mx-auto max-w-2xl flex-1 space-y-4 px-4 py-6">
          <div>
            <h1 className="text-2xl font-bold">Sua sacola</h1>
            <p className="mt-1 text-sm text-muted-foreground">Cada loja recebe só os produtos dela. Tudo fica somente nesta visita.</p>
          </div>
          <label className="block text-sm font-medium">
            Seu nome (opcional)
            <input
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
              value={bag.customerName}
              maxLength={60}
              autoComplete="name"
              onChange={(e) => bagApi.update((s) => ({ ...s, customerName: e.target.value }))}
            />
          </label>

          {groups.map((group) => {
            const storeId = group.store.id;
            const choice = bag.fulfillment[storeId] ?? "";
            return (
              <section key={storeId} aria-label={`Pedido para ${group.store.name.trim()}`} className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-card)]">
                <Link to="/loja/$id" params={{ id: storeId }} className="flex min-w-0 items-center gap-3">
                  {group.store.logo && <img src={cardImageUrl(group.store.logo, 96, 96)} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />}
                  <h2 className="min-w-0 truncate text-base font-bold">{group.store.name}</h2>
                </Link>

                <ul className="mt-3 divide-y divide-border">
                  {group.lines.map(({ product, quantity, subtotal }) => (
                    <li key={product.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
                      <img src={cardImageUrl(product.image, 160, 160)} alt="" loading="lazy" className="h-16 w-16 rounded-lg bg-muted object-cover" />
                      <div className="min-w-0">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                          <p className="line-clamp-2 text-sm font-semibold leading-tight">{product.name}</p>
                          <button type="button" aria-label={`Remover ${product.name}`} className="text-muted-foreground hover:text-destructive" onClick={() => bagApi.update((s) => setQuantity(s, product.id, 0))}><Trash2 className="h-4 w-4" /></button>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{priceLabel(product.price)}{subtotal != null && " cada"}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button type="button" className={stepButton} aria-label={`Diminuir ${product.name}`} onClick={() => bagApi.update((s) => setQuantity(s, product.id, quantity - 1))}><Minus className="h-4 w-4" /></button>
                            <span className="min-w-6 text-center text-sm font-semibold" aria-label={`Quantidade de ${product.name}`}>{quantity}</span>
                            <button type="button" className={stepButton} aria-label={`Aumentar ${product.name}`} onClick={() => bagApi.update((s) => setQuantity(s, product.id, quantity + 1))}><Plus className="h-4 w-4" /></button>
                          </div>
                          <p className={`text-sm font-bold ${subtotal == null ? "text-muted-foreground" : "text-foreground"}`}>{subtotal == null ? "A combinar" : priceLabel(subtotal)}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
                  <span className="text-sm font-semibold">Total</span>
                  <span className="text-right text-lg font-extrabold text-primary">{totalLabel(group)}</span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Retirada ou entrega (opcional)">
                  {(Object.keys(FULFILLMENT_LABEL) as Exclude<Fulfillment, "">[]).map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={choice === option}
                      onClick={() => bagApi.update((s) => ({ ...s, fulfillment: { ...s.fulfillment, [storeId]: choice === option ? "" : option } }))}
                      className={`rounded-lg border px-2 py-2 text-xs font-medium transition ${choice === option ? "border-primary bg-primary/10 text-primary" : "border-border bg-background hover:bg-muted"}`}
                    >
                      {FULFILLMENT_LABEL[option]}
                    </button>
                  ))}
                </div>

                <label className="mt-3 block text-sm font-medium">
                  Recado para a loja (opcional)
                  <textarea
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
                    rows={2}
                    maxLength={300}
                    value={bag.notes[storeId] ?? ""}
                    onChange={(e) => bagApi.update((s) => ({ ...s, notes: { ...s.notes, [storeId]: e.target.value } }))}
                  />
                </label>

                {group.store.whatsapp ? (
                  <button type="button" onClick={() => setSending(storeId)} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
                    <Send className="h-4 w-4" /> Enviar para a loja
                  </button>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">Esta loja ainda não tem WhatsApp cadastrado.</p>
                )}
              </section>
            );
          })}
        </main>
      )}
      <OrderShareDialog
        order={order}
        onClose={() => setSending(null)}
        onSent={() => { if (sending) bagApi.update((s) => clearStore(s, sending, products)); }}
      />
      <Footer />
    </div>
  );
}
