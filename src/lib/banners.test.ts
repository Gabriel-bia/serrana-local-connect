import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { bannersFor, carouselTiming, homeBanners, promotedBanners, visibleBanners } from "./banners";

const b = (id: string, extra: object = {}) => ({ id, title: id, subtitle: "", image: "https://x/i.jpg", ...extra });
const now = new Date("2026-06-15T12:00:00Z").getTime();

describe("visibleBanners", () => {
  it("hides inactive banners", () => {
    assert.deepEqual(visibleBanners([b("a", { active: false }), b("b")], now).map((x) => x.id), ["b"]);
  });
  it("hides banners before start and after end", () => {
    const list = [b("future", { startsAt: "2026-07-01T00:00:00Z" }), b("past", { endsAt: "2026-06-01T00:00:00Z" }), b("ok", { startsAt: "2026-06-01T00:00:00Z", endsAt: "2026-07-01T00:00:00Z" })];
    assert.deepEqual(visibleBanners(list, now).map((x) => x.id), ["ok"]);
  });
  it("orders by position", () => {
    assert.deepEqual(visibleBanners([b("c", { position: 3 }), b("a", { position: 1 })], now).map((x) => x.id), ["a", "c"]);
  });
});

describe("local dos banners", () => {
  const list = [b("home"), b("antigo", { placement: undefined }), b("loja-a", { placement: "loja", displayStoreId: "a" }), b("loja-b", { placement: "loja", displayStoreId: "b" })];
  it("mostra na página inicial somente os banners da página inicial", () => {
    assert.deepEqual(bannersFor(list, { placement: "inicio" }, now).map((x) => x.id), ["home", "antigo"]);
  });
  it("mostra na página de uma loja somente os banners daquela loja", () => {
    assert.deepEqual(bannersFor(list, { placement: "loja", storeId: "a" }, now).map((x) => x.id), ["loja-a"]);
  });
});

describe("banner principal da inicial", () => {
  it("usa o cadastro na ordem escolhida, sem acrescentar uma cópia fixa", () => {
    const result = homeBanners([
      b("outro", { position: 2 }),
      b("inicio-serrana-express", { position: 1 }),
      b("loja", { placement: "loja", displayStoreId: "a" }),
    ], [], [], [], [], now);
    assert.deepEqual(result.map((x) => x.id), ["inicio-serrana-express", "outro"]);
  });
});

describe("destacar no banner", () => {
  const store = (id: string, extra: object = {}) => ({ id, name: `Loja ${id}`, logo: "https://x/logo.jpg", banner: "", description: "", categoryId: "", whatsapp: "", featured: false, ...extra });
  const provider = (id: string, extra: object = {}) => ({ id, name: `Prestador ${id}`, photo: "https://x/p.jpg", cover: "", description: "", whatsapp: "", categoryIds: [], featured: false, ...extra });
  const product = (id: string, storeId: string, extra: object = {}) => ({ id, name: id, image: `https://x/${id}.jpg`, price: 1, description: "", categoryId: "", storeId, whatsapp: "", featured: false, ...extra });
  it("gera banner com logo, nome, fotos e destino apenas para perfis marcados e visíveis", () => {
    const result = promotedBanners(
      [store("a", { bannerFeatured: true }), store("b"), store("c", { bannerFeatured: true, blocked: true })],
      [provider("p", { bannerFeatured: true })],
      [product("1", "a"), product("2", "a", { active: false }), product("3", "b")],
      [{ id: "s", providerId: "p", name: "s", description: "", image: "https://x/s.jpg", categoryId: "", active: true, featured: false }],
    );
    assert.deepEqual(result.map((x) => [x.id, x.title, x.image, x.photos, x.profileKind, x.profileId]), [
      ["auto-loja-a", "Loja a", "https://x/logo.jpg", ["https://x/1.jpg"], "loja", "a"],
      ["auto-prestador-p", "Prestador p", "https://x/p.jpg", ["https://x/s.jpg"], "prestador", "p"],
    ]);
  });
});

describe("rolagem dos banners", () => {
  it("fica ligada com 5 segundos quando nada foi configurado", () => {
    assert.deepEqual(carouselTiming([]), { autoplay: true, intervalSeconds: 5 });
  });
  it("respeita o desligamento e mantém o tempo entre 3 e 10 segundos", () => {
    assert.deepEqual(carouselTiming([b("a", { autoplay: false, intervalSeconds: 1 })]), { autoplay: false, intervalSeconds: 3 });
    assert.deepEqual(carouselTiming([b("a", { intervalSeconds: 30 })]), { autoplay: true, intervalSeconds: 10 });
    assert.deepEqual(carouselTiming([b("a", { intervalSeconds: 7 })]), { autoplay: true, intervalSeconds: 7 });
  });
});
