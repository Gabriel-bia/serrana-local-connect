import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { productContactMessage, productWhatsapp } from "./product-contact";
import { buildWhatsappLink } from "./whatsapp";

describe("mensagem principal da loja no contato do produto", () => {
  const product = { id: "p-1", name: "Camisa", price: 29.9, storeId: "store-1" };
  const store = { id: "store-1", whatsapp: "https://wa.me/5516999990001?text=Ol%C3%A1%2C%20vim%20pela%20loja!" };
  it("preserva a mensagem da loja com título e preço no link e no envio com foto", () => {
    const message = productContactMessage(product, store);
    assert.ok(message.startsWith("Olá, vim pela loja!"));
    assert.ok(message.includes("Camisa — R$ 29,90"));
    assert.equal(new URL(buildWhatsappLink(store.whatsapp, message, true)).searchParams.get("text"), message);
  });
  it("informa valor a combinar quando o produto não tem preço", () => {
    assert.ok(productContactMessage({ ...product, price: 0 }, store).includes("Camisa — valor a combinar"));
  });
  it("usa a mensagem padrão quando a loja não tem mensagem cadastrada", () => {
    assert.ok(productContactMessage(product, { ...store, whatsapp: "https://wa.me/5516999990001" }).startsWith("Olá, vim pelo app Serrana Express!"));
  });
  it("não usa a mensagem de outra loja", () => {
    assert.ok(!productContactMessage(product, { ...store, id: "store-2" }).includes("vim pela loja!"));
  });
});

describe("product WhatsApp contact", () => {
  it("opens the contact registered on the product even when the store has another number", () => {
    const product = { storeId: "store-1", whatsapp: "https://wa.me/5516992254044" };
    const store = { id: "store-1", whatsapp: "https://wa.me/5516994198181" };
    assert.equal(productWhatsapp(product, store), "https://wa.me/5516992254044");
  });
  it("falls back to the linked store when the product has no contact", () => {
    assert.equal(productWhatsapp({ storeId: "store-1", whatsapp: "" }, { id: "store-1", whatsapp: "https://wa.me/5535999990001" }), "https://wa.me/5535999990001");
  });
  it("falls back to the linked store when the product contact is not a WhatsApp link", () => {
    assert.equal(productWhatsapp({ storeId: "store-1", whatsapp: "abc" }, { id: "store-1", whatsapp: "https://wa.me/5535999990001" }), "https://wa.me/5535999990001");
  });
  it("retains the product contact when no store was supplied", () => {
    assert.equal(productWhatsapp({ whatsapp: "https://wa.me/5535999990001" }), "https://wa.me/5535999990001");
  });
  it("never borrows the contact of a store other than the product's registered store", () => {
    assert.equal(productWhatsapp({ storeId: "store-1" }, { id: "store-2", whatsapp: "https://wa.me/5535999990002" }), "");
  });
  it("has no contact when the product has none and its store is missing", () => {
    assert.equal(productWhatsapp({ storeId: "store-1", whatsapp: "" }), "");
  });
});
