import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { matchesAdminSearch, matchesAdminFacets, isProductActive } from "./admin-search";
const filters = { query: "", category: "", status: "" };
describe("administrative search", () => {
  it("matches product names and codes without accents", () => {
    assert.equal(matchesAdminSearch(["Calça Azul", "p123"], { ...filters, query: "calca" }), true);
    assert.equal(matchesAdminSearch(["Calça Azul", "p123"], { ...filters, query: "p123" }), true);
    assert.equal(matchesAdminSearch(["Calça Azul", "p123"], { ...filters, query: "p999" }), false);
  });
  it("combines category and status instead of ignoring either filter", () => {
    const f = { ...filters, category: "moda", status: "inactive" };
    assert.equal(matchesAdminSearch(["Calça"], f, ["moda"], false), true);
    assert.equal(matchesAdminSearch(["Calça"], f, ["casa"], false), false);
    assert.equal(matchesAdminSearch(["Calça"], f, ["moda"], true), false);
  });
  it("finds phone numbers with or without formatting and locations", () => {
    assert.equal(matchesAdminSearch(["(35) 99999-0001", "Rua São João"], { ...filters, query: "35999990001" }), true);
    assert.equal(matchesAdminSearch(["(35) 99999-0001", "Rua São João"], { ...filters, query: "sao joao" }), true);
    assert.equal(matchesAdminSearch(["Rua São João"], { ...filters, query: "outra rua" }), false);
  });
  it("finds providers by linked service and multiple categories", () => {
    assert.equal(matchesAdminSearch(["José", "Instalação elétrica"], { ...filters, query: "eletrica", category: "c2" }, ["c1", "c2"], true), true);
    assert.equal(matchesAdminSearch(["José", "Instalação elétrica"], { ...filters, category: "c3" }, ["c1", "c2"], true), false);
  });
  it("cleared filters return existing records", () => {
    assert.equal(matchesAdminSearch(["Loja"], filters, ["c1"], false), true);
  });
  it("inactive products are hidden while legacy products remain active", () => {
    assert.equal(isProductActive({ active: false }), false);
    assert.equal(isProductActive({ active: true }), true);
    assert.equal(isProductActive({}), true);
  });
});
describe("filtros das listas do painel", () => {
  const product = { store: "loja-1", storeCategory: "limpeza", featured: true };
  it("sem filtros escolhidos mantém todos os registros", () => {
    assert.equal(matchesAdminFacets(filters, product), true);
  });
  it("filtra por loja, categoria dentro da loja e destaque ao mesmo tempo", () => {
    assert.equal(matchesAdminFacets({ ...filters, store: "loja-1", storeCategory: "limpeza", featured: "yes" }, product), true);
    assert.equal(matchesAdminFacets({ ...filters, store: "loja-2" }, product), false);
    assert.equal(matchesAdminFacets({ ...filters, store: "loja-1", storeCategory: "outra" }, product), false);
    assert.equal(matchesAdminFacets({ ...filters, featured: "no" }, product), false);
    assert.equal(matchesAdminFacets({ ...filters, featured: "no" }, { store: "loja-1" }), true);
  });
  it("filtra serviços por prestador e combina com a busca por nome", () => {
    const f = { ...filters, query: "farol", provider: "p1" };
    const keep = (name: string, provider: string) => matchesAdminSearch([name], f) && matchesAdminFacets(f, { provider });
    assert.equal(keep("Revitalização de farol", "p1"), true);
    assert.equal(keep("Revitalização de farol", "p2"), false);
    assert.equal(keep("Polimento", "p1"), false);
  });
});
