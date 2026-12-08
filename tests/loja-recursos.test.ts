// Recursos de personalização: o filtro do visual e quais recursos quem pede enxerga (docs/plano-loja-personalizacao.md).
import { describe, expect, it } from "vitest";
import { RECURSOS, filtrarVisual, sistemaDoRecurso, temVisual, type Recurso } from "~/lib/loja/recursos";
import { sistemaPorId } from "~/lib/sistemas";
import type { VisualConta } from "~/server/loja/visual.server";

const visual: VisualConta = {
  moldura: { imagem: "/media/a.webp", encaixe: { scale: 138, x: 0, y: 0, rot: 0 } },
  cor: { cor: "#ec4899", corClara: "#be185d" },
  emblema: { icone: "star", tom: "#facc15", nome: "Estrela" },
  especiais: [{ nome: "Oficial", imagem: null }],
};
const abertos = (...r: Recurso[]) => new Set<Recurso>(r);

describe("filtrarVisual", () => {
  it("tudo aberto: igual ao original", () => {
    expect(filtrarVisual(visual, abertos("moldura", "cor", "emblema"))).toEqual(visual);
  });
  it("nada aberto: sem campo nenhum, sem tocar no original", () => {
    const f = filtrarVisual(visual, abertos());
    expect(f).toEqual({ especiais: [] });
    expect(temVisual(f)).toBe(false);
    expect(visual.cor).toBeDefined();
  });
  it("cada recurso fechado esconde só o seu campo", () => {
    expect(filtrarVisual(visual, abertos("moldura", "emblema")).cor).toBeUndefined();
    expect(filtrarVisual(visual, abertos("moldura", "emblema")).moldura).toBeDefined();
    expect(filtrarVisual(visual, abertos("cor", "emblema")).moldura).toBeUndefined();
    const semEmblema = filtrarVisual(visual, abertos("moldura", "cor"));
    expect(semEmblema.emblema).toBeUndefined();
    expect(semEmblema.especiais).toEqual([]);
  });
});

describe("destaque", () => {
  const comDestaque: VisualConta = { ...visual, destaque: { chave: "oceano" } };
  it("fechado esconde só o destaque; aberto mantém", () => {
    expect(filtrarVisual(comDestaque, abertos("moldura", "cor", "emblema")).destaque).toBeUndefined();
    expect(filtrarVisual(comDestaque, abertos("destaque")).destaque).toEqual({ chave: "oceano" });
  });
  it("conta como visual para mostrar", () => {
    expect(temVisual({ especiais: [], destaque: { chave: "sakura" } })).toBe(true);
  });
});

describe("recursos × sistemas", () => {
  it("todo recurso tem o sistema `p-<recurso>` no catálogo", () => {
    for (const r of RECURSOS) expect(sistemaPorId(sistemaDoRecurso(r)).recurso).toBe(r);
  });
});
