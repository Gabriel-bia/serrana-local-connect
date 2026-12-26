/** Sacola e salvos da visita: regras puras, sem banco de dados. */
export type Fulfillment = "" | "retirar" | "entrega";
export type BagState = {
  /** Quantidade por id de produto. */
  items: Record<string, number>;
  /** Recado por loja. */
  notes: Record<string, string>;
  fulfillment: Record<string, Fulfillment>;
  customerName: string;
  /** Chaves "produto:id" ou "servico:id". */
  saved: string[];
};
export const EMPTY_BAG: BagState = { items: {}, notes: {}, fulfillment: {}, customerName: "", saved: [] };
export const MAX_QUANTITY = 99;
export const FULFILLMENT_LABEL: Record<Exclude<Fulfillment, "">, string> = {
  retirar: "Vou retirar na loja",
  entrega: "Quero saber se entrega",
};

type BagProduct = { id: string; name: string; price: number; image: string; storeId: string; description?: string; active?: boolean };
type BagStore = { id: string; name: string; logo: string; whatsapp: string; blocked?: boolean };
export type BagLine<P extends BagProduct = BagProduct> = { product: P; quantity: number; subtotal: number | null };
export type BagGroup<P extends BagProduct = BagProduct, S extends BagStore = BagStore> = {
  store: S; lines: BagLine<P>[]; total: number; unpriced: number;
};

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export function priceLabel(price: number | null | undefined) {
  return price != null && Number.isFinite(price) && price > 0 ? money.format(price).replace(/\u00a0/g, " ") : "A combinar";
}

export function setQuantity(state: BagState, productId: string, quantity: number): BagState {
  const items = { ...state.items };
  const next = Math.min(MAX_QUANTITY, Math.floor(quantity));
  if (!Number.isFinite(next) || next <= 0) delete items[productId];
  else items[productId] = next;
  return { ...state, items };
}
export function addToBag(state: BagState, productId: string, amount = 1): BagState {
  return setQuantity(state, productId, (state.items[productId] ?? 0) + amount);
}
export function bagCount(state: BagState) {
  return Object.values(state.items).reduce((sum, n) => sum + n, 0);
}
export function savedKey(kind: "produto" | "servico", id: string) {
  return `${kind}:${id}`;
}
export function toggleSaved(state: BagState, key: string): BagState {
  return { ...state, saved: state.saved.includes(key) ? state.saved.filter((k) => k !== key) : [...state.saved, key] };
}

/** Um bloco por loja; itens sem preço aparecem, mas ficam fora da soma. */
export function bagGroups<P extends BagProduct, S extends BagStore>(state: BagState, products: P[], stores: S[]): BagGroup<P, S>[] {
  const groups = new Map<string, BagGroup<P, S>>();
  for (const [productId, quantity] of Object.entries(state.items)) {
    const product = products.find((p) => p.id === productId);
    if (!product || product.active === false || quantity <= 0) continue;
    const store = stores.find((s) => s.id === product.storeId);
    if (!store || store.blocked) continue;
    const group = groups.get(store.id) ?? { store, lines: [], total: 0, unpriced: 0 };
    const priced = Number.isFinite(product.price) && product.price > 0;
    const subtotal = priced ? Math.round(product.price * quantity * 100) / 100 : null;
    group.lines.push({ product, quantity, subtotal });
    if (subtotal == null) group.unpriced += 1;
    else group.total = Math.round((group.total + subtotal) * 100) / 100;
    groups.set(store.id, group);
  }
  return [...groups.values()];
}

/** Depois do envio confirmado, sai somente o que era daquela loja. */
export function clearStore(state: BagState, storeId: string, products: { id: string; storeId: string }[]): BagState {
  const items = Object.fromEntries(Object.entries(state.items).filter(([id]) => products.find((p) => p.id === id)?.storeId !== storeId));
  const notes = { ...state.notes };
  const fulfillment = { ...state.fulfillment };
  delete notes[storeId];
  delete fulfillment[storeId];
  return { ...state, items, notes, fulfillment };
}

export function totalLabel(group: { total: number; unpriced: number; lines: unknown[] }) {
  if (group.unpriced === group.lines.length) return "A combinar";
  return `${priceLabel(group.total)}${group.unpriced > 0 ? " + itens a combinar" : ""}`;
}

/** Texto organizado do pedido de uma loja; as fotos seguem na imagem, nunca como links. */
export function orderMessage(group: BagGroup, extra: { customerName?: string; fulfillment?: Fulfillment; note?: string } = {}) {
  const lines = group.lines.map((l) => `• ${l.quantity}x ${l.product.name} — ${l.subtotal == null ? "A combinar" : priceLabel(l.subtotal)}`);
  const details = [
    `Total: ${totalLabel(group)}`,
    extra.customerName?.trim() ? `Cliente: ${extra.customerName.trim()}` : "",
    extra.fulfillment ? FULFILLMENT_LABEL[extra.fulfillment] : "",
    extra.note?.trim() ? `Recado: ${extra.note.trim()}` : "",
  ].filter(Boolean);
  return `Olá, vim pelo app Serrana Express! Quero fazer este pedido na ${group.store.name.trim()}:\n\n${lines.join("\n")}\n\n${details.join("\n")}`;
}

/** Texto de um único produto ou serviço enviado junto com a imagem. */
export function singleItemMessage(kind: "produto" | "servico", item: { name: string; price?: number | null }, url: string) {
  return `Olá, vim pelo app Serrana Express! Tenho interesse no ${kind === "produto" ? "produto" : "serviço"}:\n\n• ${item.name} — ${priceLabel(item.price)}\n\n${url}`;
}

/** Aceita somente o formato esperado; qualquer outro conteúdo vira sacola vazia. */
export function parseBag(raw: string | null): BagState {
  if (!raw) return EMPTY_BAG;
  try {
    const v = JSON.parse(raw) as Partial<BagState> | null;
    if (!v || typeof v !== "object") return EMPTY_BAG;
    const record = <T,>(value: unknown, ok: (x: unknown) => x is T): Record<string, T> =>
      value && typeof value === "object" ? Object.fromEntries(Object.entries(value as object).filter(([, x]) => ok(x))) as Record<string, T> : {};
    return {
      items: record(v.items, (x): x is number => typeof x === "number" && x > 0 && x <= MAX_QUANTITY),
      notes: record(v.notes, (x): x is string => typeof x === "string"),
      fulfillment: record(v.fulfillment, (x): x is Fulfillment => x === "retirar" || x === "entrega"),
      customerName: typeof v.customerName === "string" ? v.customerName : "",
      saved: Array.isArray(v.saved) ? v.saved.filter((x): x is string => typeof x === "string") : [],
    };
  } catch {
    return EMPTY_BAG;
  }
}
