import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cardImageUrl } from "./card-image";

describe("miniaturas dos cards", () => {
  it("reduz somente imagens públicas do catálogo, preservando o recorte do card", () => {
    const source = "https://projeto.supabase.co/storage/v1/object/public/catalog-images/products/foto.jpg";
    const result = new URL(cardImageUrl(source, 480, 360));
    assert.equal(result.pathname, "/storage/v1/render/image/public/catalog-images/products/foto.jpg");
    assert.equal(result.searchParams.get("width"), "480");
    assert.equal(result.searchParams.get("height"), "360");
    assert.equal(result.searchParams.get("resize"), "cover");
    assert.equal(result.searchParams.get("quality"), "75");
  });

  it("reduz também as fotos novas gravadas pelo endereço da Lovable Cloud", () => {
    const source = "https://c--abc-prod.lovable.cloud/storage/v1/object/public/catalog-images/products/nova.jpg";
    const result = new URL(cardImageUrl(source));
    assert.equal(result.hostname, "c--abc-prod.lovable.cloud");
    assert.equal(result.pathname, "/storage/v1/render/image/public/catalog-images/products/nova.jpg");
    assert.equal(result.searchParams.get("width"), "480");
  });

  it("mantém imagens externas inalteradas", () => {
    const source = "https://imagens.exemplo.com/foto.jpg";
    assert.equal(cardImageUrl(source), source);
  });

  it("mantém valores inválidos ou locais inalterados", () => {
    assert.equal(cardImageUrl(""), "");
    assert.equal(cardImageUrl("data:image/png;base64,abc"), "data:image/png;base64,abc");
  });
});
