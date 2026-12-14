import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hasAllShareImages, imageSharePayload } from "./share-payload";

const logo = new File([new Uint8Array([1, 2, 3])], "logo.png", { type: "image/png" });
describe("compartilhamento com imagens anexadas", () => {
  it("envia a logo como arquivo e mantém o link público na legenda", () => {
    const url = "https://serrana-express.lovable.app/loja/teste";
    const payload = imageSharePayload("Loja", "Conheça esta loja", url, [logo]);
    assert.equal(payload.files[0], logo);
    assert.equal(payload.text, `Conheça esta loja\n\n${url}`);
    assert.equal(payload.files[0]?.type, "image/png");
    assert.ok((payload.files[0]?.size ?? 0) > 0);
  });
  it("preserva todas as imagens selecionadas sem duplicar o link", () => {
    const url = "https://serrana-express.lovable.app/prestador/teste";
    const files = [logo, new File(["photo"], "foto.png", { type: "image/png" })];
    const payload = imageSharePayload("Prestador", `Conheça\n${url}`, url, files);
    assert.equal(payload.files.length, 2);
    assert.equal(payload.text, `Conheça\n${url}`);
  });
  it("não considera um envio sem imagens ou com imagens faltando como completo", () => {
    assert.equal(hasAllShareImages([], 0), false);
    assert.equal(hasAllShareImages([], 1), false);
    assert.equal(hasAllShareImages([logo], 2), false);
    assert.equal(hasAllShareImages([logo], 1), true);
  });
});