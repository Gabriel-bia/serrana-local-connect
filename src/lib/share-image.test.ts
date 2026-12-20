import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { embeddedShareImage, shareImageFile } from "./share-image";

describe("fotos compatíveis para compartilhar produtos novos", () => {
  it("preserva os bytes de fotos JPEG e PNG", async () => {
    for (const type of ["image/jpeg", "image/png"]) {
      const photo = new Blob([new Uint8Array([1, 2, 3])], { type });
      const file = await shareImageFile(photo, 0, async () => { throw new Error("Não deve converter"); });
      assert.equal(file.type, type);
      assert.deepEqual(await file.arrayBuffer(), await photo.arrayBuffer());
      assert.equal(file.name, type === "image/png" ? "produto-1.png" : "produto-1.jpg");
    }
  });

  it("converte WebP para JPEG em vez de apenas trocar o nome do arquivo", async () => {
    const photo = new Blob(["webp"], { type: "image/webp" });
    const file = await shareImageFile(photo, 1, async (input) => {
      assert.equal(input, photo);
      return new Blob(["converted-jpeg"], { type: "image/jpeg" });
    });
    assert.equal(file.name, "produto-2.jpg");
    assert.equal(file.type, "image/jpeg");
    assert.equal(await file.text(), "converted-jpeg");
  });

  it("prepara a foto recém-selecionada sem buscar um endereço data", async () => {
    const photo = embeddedShareImage("data:image/png;base64,AQID");
    assert.ok(photo);
    assert.equal(photo.type, "image/png");
    assert.deepEqual(new Uint8Array(await photo.arrayBuffer()), new Uint8Array([1, 2, 3]));
    assert.equal(embeddedShareImage("https://exemplo.com/foto.jpg"), null);
  });

  it("não apresenta arquivos vazios ou não-imagens como foto enviada", async () => {
    await assert.rejects(shareImageFile(new Blob([], { type: "image/jpeg" }), 0));
    await assert.rejects(shareImageFile(new Blob(["erro"], { type: "text/html" }), 0));
    await assert.rejects(shareImageFile(new Blob(["webp"], { type: "image/webp" }), 0, async () => new Blob([], { type: "image/jpeg" })));
  });
});