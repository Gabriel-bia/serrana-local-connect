import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { productWhatsapp } from "./product-contact";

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
