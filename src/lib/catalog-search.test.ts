import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { matchesCatalogSearch } from "./catalog-search";

describe("busca pública do catálogo", () => {
  it("encontra nomes sem exigir acentos e considera todas as palavras", () => {
    assert.equal(matchesCatalogSearch(["Farmácia e Saúde", "Hidratação corporal"], "farmacia hidratacao"), true);
    assert.equal(matchesCatalogSearch(["Farmácia e Saúde"], "farmacia eletricista"), false);
  });
  it("busca também pela loja, prestador e categoria relacionados", () => {
    assert.equal(matchesCatalogSearch(["Pano de microfibra", "Zé Mario do Té", "Limpeza"], "ze mario"), true);
    assert.equal(matchesCatalogSearch(["Instalação", "HR Soluções", "Elétrica"], "eletrica"), true);
  });
  it("retorna todo o catálogo quando a busca está vazia", () => {
    assert.equal(matchesCatalogSearch([], ""), true);
  });
});
