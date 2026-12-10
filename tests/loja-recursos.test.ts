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

describe("visita", () => {
  const com: VisualConta = { ...visual, visita: { chave: "neve" } };
  it("fechado esconde só a visita; aberto mantém", () => {
    expect(filtrarVisual(com, abertos("moldura", "cor", "emblema")).visita).toBeUndefined();
    expect(filtrarVisual(com, abertos("visita")).visita).toEqual({ chave: "neve" });
  });
});

describe("titulo", () => {
  const com: VisualConta = { ...visual, titulo: { texto: "Nakama", tom: "ouro", raro: true } };
  it("fechado esconde só o título; aberto mantém", () => {
    expect(filtrarVisual(com, abertos("moldura", "cor", "emblema")).titulo).toBeUndefined();
    expect(filtrarVisual(com, abertos("titulo")).titulo).toEqual({ texto: "Nakama", tom: "ouro", raro: true });
  });
});

describe("comentario", () => {
  const com: VisualConta = { ...visual, comentario: { forma: "barra", cor: "#f472b6", corClara: "#be185d" } };
  it("fechado esconde só o estilo; aberto mantém", () => {
    expect(filtrarVisual(com, abertos("moldura", "cor", "emblema")).comentario).toBeUndefined();
    expect(filtrarVisual(com, abertos("comentario")).comentario).toEqual(com.comentario);
  });
});

describe("recursos × sistemas", () => {
  it("todo recurso tem o sistema `p-<recurso>` no catálogo", () => {
    for (const r of RECURSOS) expect(sistemaPorId(sistemaDoRecurso(r)).recurso).toBe(r);
  });
});
