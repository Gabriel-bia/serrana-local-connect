import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_BAG, addToBag, bagCount, bagGroups, clearStore, orderMessage, parseBag, savedKey, setQuantity, singleItemMessage, toggleSaved } from "./session-bag";

const stores = [
  { id: "a", name: "Loja A", logo: "", whatsapp: "https://wa.me/5516990000001" },
  { id: "b", name: "Loja B", logo: "", whatsapp: "https://wa.me/5516990000002" },
];
const products = [
  { id: "p1", name: "Pano G", price: 10, image: "", storeId: "a" },
  { id: "p2", name: "Sob medida", price: 0, image: "", storeId: "a" },
  { id: "p3", name: "Perfume", price: 59.9, image: "", storeId: "b" },
];
const bag = addToBag(addToBag(addToBag(addToBag(EMPTY_BAG, "p1"), "p1"), "p2"), "p3");

describe("sacola por loja", () => {
  it("separa os produtos em um bloco por loja, com quantidade e total", () => {
    const groups = bagGroups(bag, products, stores);
    assert.deepEqual(groups.map((g) => [g.store.id, g.lines.map((l) => [l.product.id, l.quantity, l.subtotal]), g.total]), [
      ["a", [["p1", 2, 20], ["p2", 1, null]], 20],
      ["b", [["p3", 1, 59.9]], 59.9],
    ]);
    assert.equal(bagCount(bag), 4);
  });
  it("itens sem preço aparecem como A combinar e não entram na soma", () => {
    const [a] = bagGroups(bag, products, stores);
    assert.equal(a!.total, 20);
    assert.equal(a!.unpriced, 1);
    assert.match(orderMessage(a!), /• 1x Sob medida — A combinar/);
    assert.match(orderMessage(a!), /Total: R\$ 20,00 \+ itens a combinar/);
  });
  it("a mensagem leva somente os produtos daquela loja, o nome, a escolha e o recado", () => {
    const [a] = bagGroups(bag, products, stores);
    const text = orderMessage(a!, { customerName: " Ana ", fulfillment: "retirar", note: "Sem sacola" });
    assert.match(text, /Loja A/);
    assert.match(text, /• 2x Pano G — R\$ 20,00/);
    assert.doesNotMatch(text, /Perfume/);
    assert.match(text, /Cliente: Ana\nVou retirar na loja\nRecado: Sem sacola/);
    assert.doesNotMatch(text, /https?:\/\//);
  });
  it("nome, escolha e recado são opcionais", () => {
    const [, b] = bagGroups(bag, products, stores);
    assert.equal(orderMessage(b!).endsWith("Total: R$ 59,90"), true);
  });
  it("depois do envio confirmado remove só os itens daquela loja", () => {
    const after = clearStore({ ...bag, notes: { a: "x", b: "y" } }, "a", products);
    assert.deepEqual(after.items, { p3: 1 });
    assert.deepEqual(after.notes, { b: "y" });
  });
  it("quantidade zero remove o item e produtos ocultos ou de lojas bloqueadas saem dos blocos", () => {
    assert.deepEqual(setQuantity(bag, "p1", 0).items, { p2: 1, p3: 1 });
    assert.deepEqual(bagGroups(bag, products.map((p) => ({ ...p, active: p.id !== "p3" })), stores).map((g) => g.store.id), ["a"]);
    assert.deepEqual(bagGroups(bag, products, [stores[0]!, { ...stores[1]!, blocked: true }]).map((g) => g.store.id), ["a"]);
  });
});

describe("salvos e armazenamento da visita", () => {
  it("salva e remove produtos e serviços", () => {
    const one = toggleSaved(EMPTY_BAG, savedKey("produto", "p1"));
    const two = toggleSaved(one, savedKey("servico", "s1"));
    assert.deepEqual(two.saved, ["produto:p1", "servico:s1"]);
    assert.deepEqual(toggleSaved(two, "produto:p1").saved, ["servico:s1"]);
  });
  it("recupera o que foi guardado e ignora conteúdo inválido", () => {
    assert.deepEqual(parseBag(JSON.stringify(bag)), bag);
    assert.deepEqual(parseBag("{oops"), EMPTY_BAG);
    assert.deepEqual(parseBag(JSON.stringify({ items: { p1: -3, p2: "x", p3: 2 }, saved: [1, "produto:p1"] })), { ...EMPTY_BAG, items: { p3: 2 }, saved: ["produto:p1"] });
  });
  it("mensagem de item único não leva link de foto", () => {
    const text = singleItemMessage("servico", { name: "Polimento", price: null }, "https://serrana-express.lovable.app/servico/s1");
    assert.match(text, /serviço:\n\n• Polimento — A combinar/);
    assert.doesNotMatch(text, /Foto/);
  });
});
