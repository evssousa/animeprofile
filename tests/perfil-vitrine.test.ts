import { describe, expect, it } from "vitest";
import { ordenarVitrine, type LinhaVitrine } from "~/lib/perfil/vitrine";

const l = (id: string, rarity: string, stars = 0, favorite = false, obtidaEm = "2026-01-01 00:00:00"): LinhaVitrine => ({ id, rarity, stars, favorite, obtidaEm });
const ids = (x: LinhaVitrine[]) => x.map((i) => i.id);

describe("vitrine do perfil", () => {
  it("sem figurinhas, vazia", () => expect(ordenarVitrine([])).toEqual([]));
  it("só fixadas, pela data", () => {
    expect(ids(ordenarVitrine([l("b", "comum", 0, true, "2026-02-01"), l("a", "comum", 0, true, "2026-01-01")]))).toEqual(["a", "b"]);
  });
  it("fixadas primeiro e depois as mais raras, estrelas e data", () => {
    const r = ordenarVitrine([l("c1", "comum"), l("r1", "raro"), l("e1", "epico", 1), l("e2", "epico", 3), l("fix", "comum", 0, true), l("l1", "lendario")]);
    expect(ids(r)).toEqual(["fix", "l1", "e2", "e1", "r1", "c1"]);
  });
  it("empate de raridade e estrelas: a mais antiga", () => {
    expect(ids(ordenarVitrine([l("novo", "raro", 1, false, "2026-03-01"), l("velho", "raro", 1, false, "2026-01-01")]))).toEqual(["velho", "novo"]);
  });
  it("corta em 6, mesmo com mais de 6 fixadas", () => {
    const muitas = Array.from({ length: 8 }, (_, i) => l(`f${i}`, "comum", 0, true, `2026-01-0${i + 1}`));
    expect(ordenarVitrine(muitas)).toHaveLength(6);
    expect(ordenarVitrine(muitas)[0].id).toBe("f0");
  });
});
