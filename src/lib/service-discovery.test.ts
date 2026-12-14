import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { groupProviderServices } from "./service-discovery";
import type { Provider, ProviderService } from "@/data/seed";

const providers: Provider[] = [
  { id: "p1", name: "Eletricista", photo: "", cover: "", description: "", whatsapp: "", categoryIds: ["electrical"], featured: false },
  { id: "blocked", name: "Bloqueado", photo: "", cover: "", description: "", whatsapp: "", categoryIds: [], featured: false, blocked: true },
];
const service = (id: string, categoryId: string, providerId = "p1", active = true): ProviderService => ({ id, categoryId, providerId, active, name: id, description: "", image: "", featured: false });
const categories = [{ id: "electrical", name: "Elétrica", slug: "eletrica", icon: "Zap" }, { id: "plumbing", name: "Hidráulica", slug: "hidraulica", icon: "Wrench" }];

describe("serviços por categoria", () => {
  it("agrupa os serviços criados em Elétrica, sem repetir cards ou mostrar categorias vazias", () => {
    const electrical = service("tomada", "electrical");
    const sections = groupProviderServices([electrical, electrical, service("quadro", "electrical")], categories, providers);
    assert.deepEqual(sections.map((s) => s.category.name), ["Elétrica"]);
    assert.deepEqual(sections[0]?.services.map((s) => s.id), ["tomada", "quadro"]);
  });
  it("mantém serviços sem categoria em Outros serviços", () => {
    assert.deepEqual(groupProviderServices([service("outro", "")], categories, providers).map((s) => s.services.map((item) => item.id)), [["outro"]]);
  });
  it("não exibe serviços inativos, sem prestador ou de prestadores bloqueados", () => {
    assert.deepEqual(groupProviderServices([service("inativo", "electrical", "p1", false), service("bloqueado", "electrical", "blocked"), service("sem-prestador", "electrical", "missing")], categories, providers), []);
  });
});