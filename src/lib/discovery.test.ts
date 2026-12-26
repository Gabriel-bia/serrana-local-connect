import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { alternateBySeed, alternateStoreProviderTopics, orderBySeed, orderProducts, partitionProducts, partitionPublicProducts, productShareMessage, profileShareImage, providerShareMessage, publicProductUrl, publicProfileUrl, publicServiceUrl, selectedProductsMessage, serviceShareMessage, toggleProduct } from "./discovery";

const products = Array.from({ length: 24 }, (_, i) => ({ id: `p-${i}`, featured: i < 8, categoryId: `c-${i % 3}` }));
describe("product discovery rules", () => {
  it("shows all active products of a featured store as featured without changing their saved flags", () => {
    const items = [{ id: "a", storeId: "store", featured: false }, { id: "b", storeId: "store", featured: false }];
    const result = partitionPublicProducts(items, [{ id: "store", featured: true }], 123);
    assert.equal(result.featured.length, 2);
    assert.equal(result.common.length, 0);
    assert.ok(result.featured.every((p) => p.featured));
    assert.ok(items.every((p) => !p.featured));
  });
  it("removing store highlight returns inherited products to categories but preserves individual highlights", () => {
    const items = [{ id: "individual", storeId: "store", featured: true }, { id: "inherited", storeId: "store", featured: false }];
    const result = partitionPublicProducts(items, [{ id: "store", featured: false }], 123);
    assert.deepEqual(result.featured.map((p) => p.id), ["individual"]);
    assert.deepEqual(result.common.map((p) => p.id), ["inherited"]);
  });
  it("never promotes inactive products or products from blocked or missing stores", () => {
    const result = partitionPublicProducts([
      { id: "inactive", storeId: "store", active: false, featured: true },
      { id: "blocked", storeId: "blocked", active: true, featured: true },
      { id: "missing", storeId: "missing", featured: true },
    ], [{ id: "store", featured: true }, { id: "blocked", featured: true, blocked: true }], 123);
    assert.deepEqual(result, { featured: [], common: [] });
  });
  it("keeps highlights from both sources together without duplicating products", () => {
    const item = { id: "both", storeId: "store", featured: true };
    const result = partitionPublicProducts([item, item], [{ id: "store", featured: true }], 123);
    assert.equal(result.featured.length, 1);
  });
  it("shares the store logo instead of its advertising banner", () => {
    assert.equal(profileShareImage({ logo: "https://example.com/logo.png", banner: "https://example.com/banner.png" }), "https://example.com/logo.png");
  });
  it("shares the provider profile photo instead of its cover", () => {
    assert.equal(profileShareImage({ photo: "https://example.com/prestador.png", cover: "https://example.com/capa.png" }), "https://example.com/prestador.png");
  });
  it("puts only active featured products in the single featured group", () => {
    const split = partitionProducts(products, 123);
    assert.equal(split.featured.length, 8);
    assert.ok(split.featured.every((p) => p.featured));
  });
  it("keeps all common products out of the featured group without duplication", () => {
    const split = partitionProducts([...products, products[0]], 123);
    assert.equal(split.common.length, 16);
    assert.ok(split.common.every((p) => !p.featured));
    assert.equal(new Set([...split.featured, ...split.common].map((p) => p.id)).size, 24);
  });
  it("has no featured group entries when nothing is featured", () => {
    assert.equal(partitionProducts(products.map((p) => ({ ...p, featured: false })), 123).featured.length, 0);
  });
  it("keeps the same order during a document session", () => {
    assert.deepEqual(orderProducts(products, 123), orderProducts([...products].reverse(), 123));
  });
  it("changes both independent groups for a new seed without changing classification", () => {
    const a = partitionProducts(products, 123), b = partitionProducts(products, 456);
    assert.notDeepEqual(a.featured.map((p) => p.id), b.featured.map((p) => p.id));
    assert.notDeepEqual(a.common.map((p) => p.id), b.common.map((p) => p.id));
    assert.deepEqual(products.map((p) => p.featured), Array.from({ length: 24 }, (_, i) => i < 8));
  });
  it("common products never affect the order of featured products", () => {
    assert.deepEqual(partitionProducts(products, 123).featured, partitionProducts(products.filter((p) => p.featured), 123).featured);
  });
  it("changes provider positions between visits and keeps them stable during navigation", () => {
    const providers = Array.from({ length: 24 }, (_, i) => ({ id: `provider-${i}` }));
    const key = (provider: { id: string }) => `provider:${provider.id}`;
    const firstVisit = orderBySeed(providers, 123, key);
    assert.deepEqual(firstVisit, orderBySeed([...providers].reverse(), 123, key));
    assert.notDeepEqual(firstVisit.map((p) => p.id), orderBySeed(providers, 456, key).map((p) => p.id));
    assert.equal(new Set(firstVisit.map((p) => p.id)).size, providers.length);
  });
  it("changes topic positions without dropping or duplicating topics", () => {
    const topics = Array.from({ length: 12 }, (_, i) => ({ category: { id: `topic-${i}` } }));
    const key = (section: { category: { id: string } }) => `topic:${section.category.id}`;
    const firstVisit = orderBySeed(topics, 123, key);
    const secondVisit = orderBySeed(topics, 456, key);
    assert.notDeepEqual(firstVisit.map(key), secondVisit.map(key));
    assert.deepEqual([...firstVisit.map(key)].sort(), [...secondVisit.map(key)].sort());
    assert.equal(new Set(firstVisit.map(key)).size, topics.length);
  });
  it("alternates store and provider topics without losing or duplicating entries", () => {
    const stores = Array.from({ length: 10 }, (_, index) => `store-${index}`);
    const providers = Array.from({ length: 20 }, (_, index) => `provider-${index}`);
    const visit = alternateStoreProviderTopics(stores, providers, 123);
    assert.equal(visit.length, 8);
    assert.equal(visit.filter((topic) => topic.kind === "store").flatMap((topic) => topic.items).length, stores.length);
    assert.equal(visit.filter((topic) => topic.kind === "provider").flatMap((topic) => topic.items).length, providers.length);
    assert.ok(visit.every((topic, index) => index === 0 || topic.kind !== visit[index - 1]?.kind));
    assert.notEqual(visit[0]?.kind, alternateStoreProviderTopics(stores, providers, 1)[0]?.kind);
  });
  it("alternates store products and providers by category without store cards or repeated products", () => {
    const products = ["Limpeza", "Moda"].map((name) => ({ kind: "product" as const, name }));
    const providers = ["Eletricista", "Odontologia"].map((name) => ({ kind: "provider" as const, name }));
    for (const seed of [null, 123, 456]) {
      const topics = alternateBySeed(products, providers, seed);
      assert.equal(topics.length, 4);
      assert.equal(new Set(topics.map((topic) => topic.name)).size, 4);
      assert.ok(topics.every((topic, index) => index === 0 || topic.kind !== topics[index - 1]?.kind));
      assert.deepEqual(topics.filter((topic) => topic.kind === "product").map((topic) => topic.name), products.map((topic) => topic.name));
    }
  });
  it("interleaves services among product and provider topics instead of collecting them at the end", () => {
    const products = ["Limpeza", "Moda"].map((name) => ({ kind: "product" as const, name }));
    const providers = ["Elétrica", "Saúde"].map((name) => ({ kind: "provider" as const, name }));
    const services = ["Instalação", "Consulta", "Reparos"].map((name) => ({ kind: "service" as const, name }));
    for (const seed of [null, 123, 456]) {
      const profiles = alternateBySeed(products, providers, seed);
      const topics = alternateBySeed(profiles, services, seed);
      assert.equal(topics.length, 7);
      assert.equal(new Set(topics.map((topic) => topic.name)).size, 7);
      assert.deepEqual(topics.filter((topic) => topic.kind !== "service"), profiles);
      assert.ok(topics.slice(0, 6).every((topic, index, list) => index === 0 || (topic.kind === "service") !== (list[index - 1]?.kind === "service")));
    }
  });
  it("alternates product and service category topics without dropping categories", () => {
    const productTopics = ["Eletrônicos", "Perfumaria", "Decoração", "Limpeza", "Moda"].map((name) => ({ kind: "product" as const, name }));
    const serviceTopics = ["Odontologia", "Serviços Gerais", "Eletricista"].map((name) => ({ kind: "service" as const, name }));
    const topics = alternateBySeed(productTopics, serviceTopics, 123);
    assert.equal(topics.length, productTopics.length + serviceTopics.length);
    assert.deepEqual(topics.map((topic) => topic.name).sort(), [...productTopics, ...serviceTopics].map((topic) => topic.name).sort());
    assert.ok(topics.slice(0, serviceTopics.length * 2).every((topic, index, list) => index === 0 || topic.kind !== list[index - 1]?.kind));
  });
  it("keeps every provider visible when there are no stores to alternate", () => {
    const providers = ["provider-1", "provider-2", "provider-3"];
    const topics = alternateStoreProviderTopics([], providers, 123);
    assert.deepEqual(topics.flatMap((topic) => topic.items), providers);
    assert.ok(topics.every((topic) => topic.kind === "provider"));
  });
  it("tapping toggles a selection without duplicating entries", () => {
    const one = toggleProduct(new Set(), "p-1");
    const two = toggleProduct(one, "p-2");
    assert.equal(two.size, 2);
    assert.deepEqual([...toggleProduct(two, "p-1")], ["p-2"]);
    assert.equal(one.size, 1);
  });
  it("shares names and prices only from the current store and includes its public direct link", () => {
    const message = selectedProductsMessage({ id: "store-1", name: "Minha Loja" }, [
      { storeId: "store-1", name: "Camisa", price: 29.9 },
      { storeId: "store-2", name: "Outra loja", price: 1 },
    ]);
    assert.ok(message.includes("Camisa"));
    assert.ok(message.includes("29,90"));
    assert.ok(!message.includes("Outra loja"));
    assert.ok(message.endsWith("https://serrana-express.lovable.app/loja/store-1"));
  });
  it("includes the main photo of every selected product with its name", () => {
    const message = selectedProductsMessage({ id: "store-1", name: "Minha Loja" }, [
      { storeId: "store-1", name: "Camisa", price: 29.9, image: "https://cdn.example.com/camisa.webp" },
      { storeId: "store-1", name: "Calça", price: 59.9, image: "https://cdn.example.com/calca.webp" },
    ]);
    assert.ok(message.includes("• Camisa: https://cdn.example.com/camisa.webp"));
    assert.ok(message.includes("• Calça: https://cdn.example.com/calca.webp"));
    assert.ok(message.endsWith("https://serrana-express.lovable.app/loja/store-1"));
  });
  it("keeps private or invalid image data out of the public selection message", () => {
    const message = selectedProductsMessage({ id: "store-1", name: "Minha Loja" }, [
      { storeId: "store-1", name: "Camisa", price: 29.9, image: "data:image/png;base64,abc" },
      { storeId: "store-1", name: "Calça", price: 59.9, image: "not-a-url" },
    ]);
    assert.ok(!message.includes("Fotos dos produtos"));
    assert.ok(!message.includes("data:image"));
  });
  it("always uses published links for stores and providers", () => {
    assert.equal(publicProfileUrl("loja", "abc"), "https://serrana-express.lovable.app/loja/abc");
    assert.equal(publicProfileUrl("prestador", "xyz"), "https://serrana-express.lovable.app/prestador/xyz");
  });
  it("product card share links to the published product page", () => {
    assert.equal(publicProductUrl("p-1"), "https://serrana-express.lovable.app/produto/p-1");
  });
  it("product card share message carries name, price and the product link", () => {
    const message = productShareMessage({ id: "p-1", name: "Camisa", price: 29.9 });
    assert.ok(message.includes("Camisa"));
    assert.ok(message.includes("29,90"));
    assert.ok(message.endsWith("https://serrana-express.lovable.app/produto/p-1"));
  });
  it("product card share message says valor a combinar when there is no price", () => {
    const message = productShareMessage({ id: "p-2", name: "Artesanato", price: 0 });
    assert.ok(message.includes("valor a combinar"));
    assert.ok(!message.includes("R$"));
  });
  it("service card share message carries name, price, provider and the service link", () => {
    const message = serviceShareMessage({ id: "s-1", name: "Instalação de ar", price: 150 }, { name: "João" });
    assert.ok(message.includes("Instalação de ar"));
    assert.ok(message.includes("150,00"));
    assert.ok(message.includes("João"));
    assert.ok(message.endsWith("https://serrana-express.lovable.app/servico/s-1"));
  });
  it("service card share message says valor a combinar when there is no price", () => {
    const message = serviceShareMessage({ id: "s-2", name: "Orçamento", price: null });
    assert.ok(message.includes("valor a combinar"));
    assert.ok(!message.includes("R$"));
  });
  it("provider card share message carries name, city and the provider link", () => {
    const message = providerShareMessage({ id: "pr-1", name: "Maria Eletricista", city: "Serrana" });
    assert.ok(message.includes("Maria Eletricista"));
    assert.ok(message.includes("Serrana"));
    assert.ok(message.endsWith("https://serrana-express.lovable.app/prestador/pr-1"));
  });
  it("service card share links to the published service page", () => {
    assert.equal(publicServiceUrl("s-1"), "https://serrana-express.lovable.app/servico/s-1");
  });
});