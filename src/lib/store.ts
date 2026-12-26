import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { loadPriorityCatalog, uploadCatalogImage, type CatalogData } from "@/lib/catalog.functions";
import type {
  Banner,
  Category,
  Product,
  Service,
  ServiceCategory,
  Provider,
  ProviderService,
  ProviderWork,
  Store,
  StoreCategory,
} from "@/data/seed";

type DataShape = {
  categories: Category[];
  stores: Store[];
  storeCategories: StoreCategory[];
  products: Product[];
  services: Service[];
  banners: Banner[];
  serviceCategories: ServiceCategory[];
  providers: Provider[];
  providerServices: ProviderService[];
  providerWorks: ProviderWork[];
};

const empty = (): DataShape => ({
  categories: [],
  stores: [],
  storeCategories: [],
  products: [],
  services: [],
  banners: [],
  serviceCategories: [],
  providers: [],
  providerServices: [],
  providerWorks: [],
});


let state: DataShape = empty();
let ready = false;
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  // Só baixa o catálogo no navegador quando uma tela realmente consome esta
  // fonte. A home já recebe os mesmos dados no HTML pelo loader do servidor.
  ensureLoaded();
  listeners.add(l);
  return () => listeners.delete(l);
}


// ============ Row mappers (DB snake_case <-> camelCase types) ============

type Row = Record<string, unknown>;

const map = {
  categories: {
    table: "categories",
    fromRow: (r: Row): Category => ({
      id: r.id as string,
      slug: (r.slug as string) ?? "",
      name: (r.name as string) ?? "",
      icon: (r.icon as string) ?? "",
    }),
    toRow: (c: Category): Row => ({ id: c.id, slug: c.slug, name: c.name, icon: c.icon }),
  },
  serviceCategories: {
    table: "service_categories",
    fromRow: (r: Row): ServiceCategory => ({
      id: r.id as string,
      slug: (r.slug as string) ?? "",
      name: (r.name as string) ?? "",
      icon: (r.icon as string) ?? "",
    }),
    toRow: (c: ServiceCategory): Row => ({ id: c.id, slug: c.slug, name: c.name, icon: c.icon }),
  },
  banners: {
    table: "banners",
    fromRow: (r: Row): Banner => ({
      id: r.id as string,
      title: (r.title as string) ?? "",
      subtitle: (r.subtitle as string) ?? "",
      image: (r.image as string) ?? "",
      link: (r.link as string) ?? undefined,
      active: r.active !== false,
      position: Number(r.position ?? 0),
      startsAt: (r.starts_at as string) ?? undefined,
      endsAt: (r.ends_at as string) ?? undefined,
      profileKind: (r.profile_kind as Banner["profileKind"]) ?? undefined,
      profileId: (r.profile_id as string) ?? undefined,
      placement: r.placement === "loja" ? "loja" : "inicio",
      displayStoreId: (r.display_store_id as string) ?? undefined,
      autoplay: r.autoplay !== false,
      intervalSeconds: Number(r.interval_seconds ?? 5),
    }),
    toRow: (b: Banner): Row => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      image: b.image,
      link: b.link ?? null,
      active: b.active !== false,
      position: b.position ?? 0,
      starts_at: b.startsAt || null,
      ends_at: b.endsAt || null,
      profile_kind: b.profileKind && b.profileId ? b.profileKind : null,
      profile_id: b.profileKind && b.profileId ? b.profileId : null,
      placement: b.placement ?? "inicio",
      display_store_id: b.placement === "loja" ? b.displayStoreId || null : null,
      autoplay: b.autoplay !== false,
      interval_seconds: Math.min(10, Math.max(3, b.intervalSeconds ?? 5)),
    }),
  },
  stores: {
    table: "stores",
    fromRow: (r: Row): Store => ({
      id: r.id as string,
      name: (r.name as string) ?? "",
      logo: (r.logo as string) ?? "",
      banner: (r.banner as string) ?? "",
      description: (r.description as string) ?? "",
      categoryId: (r.category_id as string) ?? "",
      whatsapp: (r.whatsapp as string) ?? "",
      instagram: (r.instagram as string) ?? undefined,
      address: (r.address as string) ?? undefined,
      featured: Boolean(r.featured),
      blocked: r.blocked ? true : undefined,
      bannerFeatured: Boolean(r.banner_featured),
    }),
    toRow: (s: Store): Row => ({
      id: s.id,
      name: s.name,
      logo: s.logo ?? "",
      banner: s.banner ?? "",
      description: s.description ?? "",
      category_id: s.categoryId || null,
      whatsapp: s.whatsapp ?? "",
      instagram: s.instagram ?? null,
      address: s.address ?? null,
      featured: !!s.featured,
      blocked: !!s.blocked,
      banner_featured: !!s.bannerFeatured,
    }),
  },
  products: {
    table: "products",
    fromRow: (r: Row): Product => ({
      id: r.id as string,
      active: r.active !== false,
      name: (r.name as string) ?? "",
      image: (r.image as string) ?? "",
      price: Number(r.price ?? 0),
      originalPrice: r.original_price != null ? Number(r.original_price) : undefined,
      description: (r.description as string) ?? "",
      categoryId: (r.category_id as string) ?? "",
      storeId: (r.store_id as string) ?? "",
      storeCategoryId: (r.store_category_id as string) ?? undefined,
      externalLink: (r.external_link as string) ?? undefined,
      whatsapp: (r.whatsapp as string) ?? "",
      featured: Boolean(r.featured),
      createdAt: (r.created_at as string) ?? undefined,
    }),
    toRow: (p: Product): Row => ({
      id: p.id,
      active: p.active !== false,
      name: p.name,
      image: p.image ?? "",
      price: Number(p.price ?? 0),
      original_price: p.originalPrice != null && p.originalPrice > 0 ? Number(p.originalPrice) : null,
      description: p.description ?? "",
      category_id: p.categoryId || null,
      store_id: p.storeId || null,
      store_category_id: p.storeCategoryId || null,
      external_link: p.externalLink ?? null,
      whatsapp: p.whatsapp ?? "",
      featured: !!p.featured,
    }),
  },
  storeCategories: {
    table: "store_categories",
    fromRow: (r: Row): StoreCategory => ({
      id: r.id as string,
      storeId: (r.store_id as string) ?? "",
      name: (r.name as string) ?? "",
      position: Number(r.position ?? 0),
    }),
    toRow: (c: StoreCategory): Row => ({
      id: c.id,
      store_id: c.storeId || null,
      name: c.name,
      position: c.position ?? 0,
    }),
  },

  services: {
    table: "services",
    fromRow: (r: Row): Service => ({
      id: r.id as string,
      name: (r.name as string) ?? "",
      image: (r.image as string) ?? "",
      description: (r.description as string) ?? "",
      storeId: (r.store_id as string) ?? "",
      whatsapp: (r.whatsapp as string) ?? "",
      featured: Boolean(r.featured),
    }),
    toRow: (s: Service): Row => ({
      id: s.id,
      name: s.name,
      image: s.image ?? "",
      description: s.description ?? "",
      store_id: s.storeId || null,
      whatsapp: s.whatsapp ?? "",
      featured: !!s.featured,
    }),
  },
  providers: {
    table: "providers",
    fromRow: (r: Row): Provider => ({
      id: r.id as string,
      name: (r.name as string) ?? "",
      photo: (r.photo as string) ?? "",
      cover: (r.cover as string) ?? "",
      description: (r.description as string) ?? "",
      whatsapp: (r.whatsapp as string) ?? "",
      phone: (r.phone as string) ?? undefined,
      city: (r.city as string) ?? undefined,
      serviceArea: (r.service_area as string) ?? undefined,
      instagram: (r.instagram as string) ?? undefined,
      facebook: (r.facebook as string) ?? undefined,
      schedule: (r.schedule as string) ?? undefined,
      categoryIds: (r.category_ids as string[]) ?? [],
      featured: Boolean(r.featured),
      blocked: r.blocked ? true : undefined,
      bannerFeatured: Boolean(r.banner_featured),
    }),
    toRow: (p: Provider): Row => ({
      id: p.id,
      name: p.name,
      photo: p.photo ?? "",
      cover: p.cover ?? "",
      description: p.description ?? "",
      whatsapp: p.whatsapp ?? "",
      phone: p.phone ?? null,
      city: p.city ?? null,
      service_area: p.serviceArea ?? null,
      instagram: p.instagram ?? null,
      facebook: p.facebook ?? null,
      schedule: p.schedule ?? null,
      category_ids: p.categoryIds ?? [],
      featured: !!p.featured,
      blocked: !!p.blocked,
      banner_featured: !!p.bannerFeatured,
    }),
  },
  providerServices: {
    table: "provider_services",
    fromRow: (r: Row): ProviderService => ({
      id: r.id as string,
      providerId: (r.provider_id as string) ?? "",
      name: (r.name as string) ?? "",
      description: (r.description as string) ?? "",
      price: r.price != null ? Number(r.price) : undefined,
      image: (r.image as string) ?? "",
      categoryId: (r.category_id as string) ?? "",
      duration: (r.duration as string) ?? undefined,
      active: r.active !== false,
      featured: Boolean(r.featured),
    }),
    toRow: (s: ProviderService): Row => ({
      id: s.id,
      provider_id: s.providerId || null,
      name: s.name,
      description: s.description ?? "",
      price: s.price ?? null,
      image: s.image ?? "",
      category_id: s.categoryId || null,
      duration: s.duration ?? null,
      active: s.active !== false,
      featured: !!s.featured,
    }),
  },
  providerWorks: {
    table: "provider_works",
    fromRow: (r: Row): ProviderWork => ({
      id: r.id as string,
      providerId: (r.provider_id as string) ?? "",
      title: (r.title as string) ?? "",
      description: (r.description as string) ?? "",
      image: (r.image as string) ?? "",
      date: (r.date as string) ?? "",
    }),
    toRow: (w: ProviderWork): Row => ({
      id: w.id,
      provider_id: w.providerId || null,
      title: w.title,
      description: w.description ?? "",
      image: w.image ?? "",
      date: w.date ?? "",
    }),
  },
} satisfies Record<keyof DataShape, { table: string; fromRow: (r: Row) => unknown; toRow: (x: never) => Row }>;

// ============ Load + realtime ============

let loaded = false;
let loadPromise: Promise<void> | null = null;

// Supabase typed client requires literal table names; we resolve dynamically.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sbAny = supabase as any;

/** Tabelas que falharam no carregamento e precisam ser tentadas de novo. */
const failedTables = new Set<keyof DataShape>();

/** Carrega uma tabela e atualiza o estado imediatamente (render progressivo). */
async function loadTable(key: keyof DataShape, attempts = 3): Promise<void> {
  const cfg = map[key];
  for (let i = 0; i < attempts; i++) {
    try {
      const { data, error } = await sbAny.from(cfg.table).select("*");
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as Row[];
      state = { ...state, [key]: rows.map((r) => cfg.fromRow(r)) as DataShape[typeof key] };
      failedTables.delete(key);
      notify();
      return;
    } catch (err) {
      if (i === attempts - 1) {
        failedTables.add(key);
        console.error(`[store] load ${cfg.table} failed`, err);
      } else {
        await new Promise((r) => setTimeout(r, 600 * (i + 1)));
      }
    }
  }
}

/** Tenta de novo as tabelas que falharam (ao voltar a conexão / aba ativa). */
function retryFailed() {
  if (failedTables.size === 0) return;
  const keys = [...failedTables];
  Promise.all(keys.map((k) => loadTable(k, 2))).catch(() => undefined);
}

async function loadAll(): Promise<void> {
  // Tabelas leves e essenciais primeiro: a home renderiza assim que chegam.
  const priority: (keyof DataShape)[] = [
    "categories",
    "serviceCategories",
    "storeCategories",
    "banners",
    "stores",
    "providers",
    "products",
    "providerServices",
  ];
  const rest = (Object.keys(map) as (keyof DataShape)[]).filter((k) => !priority.includes(k));

  await Promise.all(priority.map((k) => loadTable(k)));
  ready = true;
  notify();
  await Promise.all(rest.map((k) => loadTable(k)));
}


/** Catálogo entregue pelo servidor junto com a página, usado até a carga do navegador terminar. */
export const CatalogSeedContext = createContext<CatalogData | null>(null);

/** Aproveita um catálogo já recebido do servidor para as próximas telas abrirem sem espera. */
export function primeCatalog(seed: CatalogData) {
  if (ready || typeof window === "undefined") return;
  state = { ...state, ...seed };
  ready = true;
  notify();
}

/** Loader das páginas públicas: cartões já chegam no HTML; no navegador reaproveita o catálogo em memória. */
export async function loadCatalogSeed(): Promise<{ catalogSeed: CatalogData | null }> {
  if (typeof window !== "undefined" && ready) return { catalogSeed: null };
  try {
    const seed = await loadPriorityCatalog();
    return { catalogSeed: seed.stores.length || seed.products.length || seed.providers.length ? seed : null };
  } catch (err) {
    console.error("[store] catalog seed failed", err);
    return { catalogSeed: null };
  }
}

export function useDataReady(): boolean {
  const seed = useContext(CatalogSeedContext);
  const live = useSyncExternalStore(
    subscribe,
    () => ready,
    () => ready,
  );
  return live || seed != null;
}

// Recarrega apenas as tabelas alteradas, agrupando eventos próximos.
const pendingTables = new Set<keyof DataShape>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleReload(key: keyof DataShape) {
  pendingTables.add(key);
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    const keys = [...pendingTables];
    pendingTables.clear();
    Promise.all(keys.map((k) => loadTable(k))).catch((err) =>
      console.error("[store] realtime reload failed", err),
    );
  }, 500);
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  loadPromise = loadAll().catch((err) => {
    console.error("[store] initial load failed", err);
  });
  const channel = supabase.channel("serrana-data-sync");
  (Object.keys(map) as (keyof DataShape)[]).forEach((key) => {
    channel.on(
      "postgres_changes" as never,
      { event: "*", schema: "public", table: map[key].table },
      () => scheduleReload(key),
    );
  });
  channel.subscribe();

  window.addEventListener("online", retryFailed);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") retryFailed();
  });
}



export function useData(): DataShape {
  const seed = useContext(CatalogSeedContext);
  const live = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  const isReady = useSyncExternalStore(
    subscribe,
    () => ready,
    () => ready,
  );
  return useMemo(() => (isReady || !seed ? live : { ...live, ...seed }), [isReady, seed, live]);
}

/** Envia imagens embutidas (data URL) para o armazenamento e devolve a linha com URLs. */
async function uploadEmbeddedImages(table: string, row: Row): Promise<Row> {
  const out: Row = { ...row };
  const uploads = Object.entries(out).map(async ([field, value]) => {
    if (typeof value !== "string" || !value.startsWith("data:image/")) return;
    try {
      const { url } = await uploadCatalogImage({ data: { dataUrl: value, table } });
      out[field] = url;
    } catch (err) {
      console.error(`[store] upload image ${table}.${field} failed`, err);
    }
  });
  await Promise.all(uploads);
  return out;
}

export const dataApi = {
  get: () => state,
  ready: () => loadPromise ?? Promise.resolve(),
  reload: () => loadAll(),
  async upsert<K extends keyof DataShape>(key: K, item: DataShape[K][number]) {
    const cfg = map[key];
    // Imagens embutidas (data URL) vão para o armazenamento de arquivos antes de salvar,
    // para o banco e a página inicial continuarem leves.
    const row = await uploadEmbeddedImages(cfg.table, cfg.toRow(item as never));
    // optimistic local update
    const arr = state[key] as Array<{ id: string }>;
    const idx = arr.findIndex((x) => x.id === (item as { id: string }).id);
    const next = [...arr];
    if (idx >= 0) next[idx] = item as never;
    else next.push(item as never);
    state = { ...state, [key]: next as DataShape[K] };
    notify();
    const { error } = await sbAny.from(cfg.table).upsert(row);
    if (error) {
      console.error(`[store] upsert ${key} failed`, error);
      toast.error(`Falha ao salvar: ${error.message}`);
      loadAll();
      throw error;
    }
    // Store contact changes also update linked products atomically in the database.
    if (key === "stores") await loadTable("products");
  },
  async remove<K extends keyof DataShape>(key: K, id: string) {
    const cfg = map[key];
    const arr = state[key] as Array<{ id: string }>;
    state = { ...state, [key]: arr.filter((x) => x.id !== id) as DataShape[K] };
    notify();
    const { error } = await sbAny.from(cfg.table).delete().eq("id", id);
    if (error) {
      console.error(`[store] remove ${key} failed`, error);
      toast.error(`Falha ao excluir: ${error.message}`);
      loadAll();
      throw error;
    }
  },
  /** One-time migration: upload current localStorage snapshot to the cloud. */
  async importFromLocalStorage(): Promise<{ inserted: Record<string, number> }> {
    if (typeof window === "undefined") throw new Error("Disponível apenas no navegador.");
    const raw = localStorage.getItem("serrana-express-data-v3");
    if (!raw) throw new Error("Nenhum dado encontrado neste dispositivo.");
    const parsed = JSON.parse(raw) as Partial<DataShape>;
    const order: (keyof DataShape)[] = [
      "categories",
      "serviceCategories",
      "banners",
      "stores",
      "storeCategories",

      "providers",
      "products",
      "services",
      "providerServices",
      "providerWorks",
    ];
    const inserted: Record<string, number> = {};
    for (const k of order) {
      const items = (parsed[k] ?? []) as DataShape[typeof k];
      if (!items.length) {
        inserted[k] = 0;
        continue;
      }
      const cfg = map[k];
      const rows = items.map((i) => cfg.toRow(i as never));
      // chunk to avoid request size limits
      const chunkSize = 200;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const slice = rows.slice(i, i + chunkSize);
        const { error } = await sbAny.from(cfg.table).upsert(slice);
        if (error) {
          console.error(`[import] ${cfg.table} failed`, error);
          throw new Error(`${cfg.table}: ${error.message}`);
        }
      }
      inserted[k] = items.length;
    }
    await loadAll();
    return { inserted };
  },
};

export { isValidWhatsappLink, buildWhatsappLink } from "./whatsapp";

export function formatPrice(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function isStoreVisible(store: { blocked?: boolean }): boolean {
  return !store.blocked;
}
