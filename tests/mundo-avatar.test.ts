// Quarto otaku: boneco (visual, slots, sorteio), animações e kit de roupas (docs/plano-quarto-otaku.md, entrega 2).
import { describe, expect, it } from "vitest";
import { ALTURA_BONECO, CABECA, conferirLook, CORPO_BASE, escondidas, lerLook, lookPadrao, pivoAbsoluto, problemaDaRoupa, sortearLook, vestir, type ItemVestivel } from "~/lib/mundo/avatar";
import { ANIMACOES, DURACAO_ACENO, misturar, pose } from "~/lib/mundo/animacoes";
import { KIT_VESTIVEIS } from "~/lib/mundo/kit-vestiveis";
import { COLECOES, PALETA_CABELO, PALETA_PELE, SLOTS } from "~/lib/mundo/categorias";
import { lerModelo, OSSOS, triangulosEstimados } from "~/lib/mundo/modelo";

const itens: ItemVestivel[] = KIT_VESTIVEIS.map((k, i) => ({ id: i + 1, slot: k.slot, freeColors: k.freeColors, model: k.model }));
const id = (slug: string) => KIT_VESTIVEIS.findIndex((k) => k.slug === slug) + 1;

describe("visual do boneco", () => {
  it("o padrão é válido e o JSON volta igual", () => {
    const l = lookPadrao();
    expect(lerLook(l).ok).toBe(true);
    expect(lerLook(JSON.stringify(l))).toEqual({ ok: true, look: l });
  });

  it("recusa visual inválido", () => {
    expect(lerLook("{").ok).toBe(false);
    expect(lerLook({ ...lookPadrao(), base: { ...lookPadrao().base, pele: "rosa" } }).ok).toBe(false);
    expect(lerLook({ ...lookPadrao(), base: { ...lookPadrao().base, olhos: "laser" } }).ok).toBe(false);
    expect(lerLook({ ...lookPadrao(), slots: { asa: { item: 1, variante: 0 } } }).ok).toBe(false);
    expect(lerLook({ ...lookPadrao(), slots: { inteiro: { item: 1, variante: 0 }, cima: { item: 2, variante: 0 } } }).ok).toBe(false);
  });

  it("roupa inteira tira cima e baixo, e vice-versa", () => {
    let l = vestir(lookPadrao(), "cima", { item: id("camiseta"), variante: 0 });
    l = vestir(l, "baixo", { item: id("shorts"), variante: 1 });
    l = vestir(l, "inteiro", { item: id("yukata"), variante: 0 });
    expect(Object.keys(l.slots)).toEqual(["inteiro"]);
    l = vestir(l, "baixo", { item: id("calca"), variante: 0 });
    expect(Object.keys(l.slots)).toEqual(["baixo"]);
    expect(vestir(l, "baixo", null).slots).toEqual({});
  });

  it("o JSON guardado deixa o catálogo achar o item vestido", () => {
    const l = vestir(lookPadrao(), "calcado", { item: 42, variante: 1, cores: ["#ffffff"] });
    expect(JSON.stringify(l)).toContain('"item":42,');
  });

  it("confere slot, variante e cores contra o catálogo", () => {
    const ok = vestir(vestir(lookPadrao(), "cabelo", { item: id("cabelo-longo-liso"), variante: 0 }), "cima", { item: id("camiseta"), variante: 2, cores: ["#123456"] });
    expect(conferirLook(ok, itens)).toBeNull();
    expect(conferirLook(vestir(lookPadrao(), "baixo", { item: id("camiseta"), variante: 0 }), itens)).toMatch(/slot/);
    expect(conferirLook(vestir(lookPadrao(), "cima", { item: id("camiseta"), variante: 5 }), itens)).toMatch(/Variante/);
    expect(conferirLook(vestir(lookPadrao(), "cima", { item: id("gakuran"), variante: 0, cores: ["#123456"] }), itens)).toMatch(/cores livres/);
    expect(conferirLook(vestir(lookPadrao(), "cima", { item: 999, variante: 0 }), itens)).toMatch(/não existe/);
  });

  it("roupas escondem as partes do corpo que cobrem", () => {
    const mapa = new Map(itens.map((i) => [i.id, i]));
    const l = vestir(vestir(lookPadrao(), "inteiro", { item: id("yukata"), variante: 0 }), "calcado", { item: id("tenis"), variante: 0 });
    expect([...escondidas(l, mapa)].sort()).toEqual(["bracos", "pernas", "pes", "tronco"]);
  });

  it("o sorteio dá sempre um visual válido e conferido", () => {
    let semente = 7;
    const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) {
      const l = sortearLook(itens, { pele: PALETA_PELE, cabelo: PALETA_CABELO }, rnd);
      expect(lerLook(l).ok).toBe(true);
      expect(conferirLook(l, itens)).toBeNull();
      expect(l.slots.cabelo).toBeTruthy();
    }
  });

  it("boneco voxel chibi de ~1,45 m (grade de cubos de 5 cm): cabeça grande no alto, pés no chão, só cubinhos", () => {
    expect(pivoAbsoluto("cabeca")[1]).toBeCloseTo(1.05);
    expect(pivoAbsoluto("mao_e")[1]).toBeCloseTo(0.55);
    expect(pivoAbsoluto("pe_e")[1]).toBeCloseTo(0.2);
    expect(CABECA.lado).toBeCloseTo(0.4);
    expect(ALTURA_BONECO).toBeCloseTo(1.45);
    const alto = Math.max(...CORPO_BASE.map((b) => pivoAbsoluto(b.osso)[1] + b.parte.p[1] + b.parte.s[1] / 2));
    expect(alto).toBeCloseTo(1.45, 2);
    const pe = CORPO_BASE.find((b) => b.osso === "pe_e")!;
    expect(pivoAbsoluto("pe_e")[1] + pe.parte.p[1] - pe.parte.s[1] / 2).toBeCloseTo(0, 2);
    expect(CORPO_BASE.every((b) => b.parte.f === "voxel")).toBe(true);
    for (const b of CORPO_BASE) expect(Math.abs(pivoAbsoluto(b.osso)[0] + b.parte.p[0]) + b.parte.s[0] / 2, b.osso).toBeLessThanOrEqual(0.38);
    expect(triangulosEstimados(CORPO_BASE.map((b) => b.parte))).toBeLessThanOrEqual(9000);
  });
});

describe("animações", () => {
  it("toda animação dá números válidos ao longo do tempo", () => {
    for (const a of ANIMACOES)
      for (const t of [0, 0.37, 1, 2.5, 10]) {
        const p = pose(a, t);
        for (const v of [...p.pos, ...Object.values(p.rot).flat()]) expect(Number.isFinite(v)).toBe(true);
      }
  });

  it("o aceno sobe o braço direito e volta", () => {
    expect(pose("acenar", 1)?.rot.braco_d?.[2]).toBeLessThan(-1.5);
    expect(Math.abs((pose("acenar", DURACAO_ACENO).rot.braco_d?.[2] ?? 0) - (pose("parado", DURACAO_ACENO).rot.braco_d?.[2] ?? 0))).toBeLessThan(0.05);
  });

  it("a mistura vai de uma pose à outra", () => {
    const a = pose("parado", 0);
    const b = pose("sentar", 0);
    expect(misturar(a, b, 0).pos).toEqual(a.pos);
    expect(misturar(a, b, 1).pos[1]).toBeCloseTo(b.pos[1]);
    expect(misturar(a, b, 1).rot.perna_e?.[0]).toBeCloseTo(b.rot.perna_e![0]);
  });
});

describe("kit de roupas", () => {
  it("tem 31 itens com endereço único (30 do kit antigo + a jaqueta com capuz)", () => {
    expect(KIT_VESTIVEIS).toHaveLength(31);
    expect(new Set(KIT_VESTIVEIS.map((k) => k.slug)).size).toBe(31);
  });

  it("cada item é válido, preso a ossos e no slot certo", () => {
    const slots = SLOTS.map((s) => s.id) as string[];
    const colecoes = COLECOES.map((c) => c.id) as string[];
    for (const k of KIT_VESTIVEIS) {
      const r = lerModelo(k.model);
      expect(r.ok, `${k.slug}: ${r.ok ? "" : r.erro}`).toBe(true);
      expect(problemaDaRoupa(k.model), k.slug).toBeNull();
      expect(slots).toContain(k.slot);
      if (k.collection) expect(colecoes).toContain(k.collection);
      for (const p of k.model.partes) expect(OSSOS).toContain(p.osso);
      // cabelo pega a cor do visual; o resto precisa de variantes ou cores livres
      expect(k.slot === "cabelo" || k.model.variantes.length > 1 || k.freeColors, `${k.slug} precisa de variantes ou cores livres`).toBe(true);
    }
  });

  it("distribui como no plano e tem o kit inicial grátis", () => {
    const conta = (s: string) => KIT_VESTIVEIS.filter((k) => k.slot === s).length;
    expect([conta("cabelo"), conta("cabeca"), conta("rosto"), conta("cima"), conta("baixo"), conta("inteiro"), conta("calcado"), conta("pescoco"), conta("costas")]).toEqual([7, 5, 3, 6, 3, 2, 3, 1, 1]);
    const iniciais = KIT_VESTIVEIS.filter((k) => k.starter);
    expect(iniciais.map((k) => k.slot).sort()).toEqual(["baixo", "baixo", "cabelo", "cabelo", "cabelo", "calcado", "cima", "cima"]);
    expect(iniciais.every((k) => k.price === 0)).toBe(true);
  });

  it("recusa roupa com parte solta ou com partes demais", () => {
    const k = KIT_VESTIVEIS[0].model;
    expect(problemaDaRoupa({ partes: [...k.partes, { f: "esfera", p: [0, 0, 0], s: [0.1, 0.1, 0.1], c: "cor1" }] })).toMatch(/osso/);
    expect(problemaDaRoupa({ partes: Array.from({ length: 41 }, () => k.partes[0]) })).toMatch(/40/);
  });
});
