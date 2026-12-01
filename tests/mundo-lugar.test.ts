// Quarto otaku: caminho A* do boneco, posição das peças no mundo e validação do layout (entrega 3).
import { describe, expect, it } from "vitest";
import { caminho, chegarPerto } from "~/lib/mundo/caminho";
import { conferirLayout, layoutSchema, pontoNoMundo, posicaoDaPeca, superficiesDe, ESTILO_PADRAO } from "~/lib/mundo/lugar";
import type { ItemGrade } from "~/lib/mundo/grade";

describe("caminho", () => {
  it("anda em diagonal quando está livre", () => {
    const p = caminho(5, 5, new Set(), { x: 0, y: 0 }, { x: 3, y: 3 });
    expect(p).toEqual([{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }]);
  });

  it("desvia de móvel e não corta a quina", () => {
    // parede de móveis em x = 2, de y = 0 a 3; passagem só em y = 4
    const bloq = new Set(["2,0", "2,1", "2,2", "2,3"]);
    const p = caminho(5, 5, bloq, { x: 0, y: 0 }, { x: 4, y: 0 })!;
    expect(p.at(-1)).toEqual({ x: 4, y: 0 });
    for (const c of p) expect(bloq.has(`${c.x},${c.y}`)).toBe(false);
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1];
      const b = p[i];
      if (a.x !== b.x && a.y !== b.y) {
        expect(bloq.has(`${b.x},${a.y}`)).toBe(false);
        expect(bloq.has(`${a.x},${b.y}`)).toBe(false);
      }
    }
  });

  it("não acha caminho para célula ocupada ou fechada", () => {
    expect(caminho(3, 3, new Set(["2,2"]), { x: 0, y: 0 }, { x: 2, y: 2 })).toBeNull();
    expect(caminho(3, 3, new Set(["1,0", "1,1", "1,2"]), { x: 0, y: 0 }, { x: 2, y: 0 })).toBeNull();
    expect(caminho(3, 3, new Set(), { x: 1, y: 1 }, { x: 1, y: 1 })).toEqual([]);
  });

  it("chega perto de um móvel pela célula livre mais próxima", () => {
    const r = chegarPerto(6, 6, new Set(["3,3", "3,4", "4,3", "4,4"]), { x: 0, y: 0 }, { x: 3, y: 3 })!;
    expect(r.celula).toEqual({ x: 2, y: 2 });
  });
});

const cama: ItemGrade = { id: 1, w: 2, d: 4, h: 2, placement: "chao", category: "cama" };
const tapete: ItemGrade = { id: 2, w: 4, d: 4, h: 1, placement: "chao", category: "tapete" };
const poster: ItemGrade = { id: 3, w: 2, d: 1, h: 6, placement: "parede", category: "poster" };
const itens = new Map([[1, cama], [2, tapete], [3, poster]]);
const lugar = { w: 10, d: 10, walls: superficiesDe("fundo,esq") };

describe("posição no mundo", () => {
  it("chão: centro da pegada, giro ímpar troca largura e fundo", () => {
    expect(posicaoDaPeca({ surface: "chao", x: 0, y: 0, rot: 0 }, cama)).toEqual({ pos: [0.5, 0, 1], rotY: 0 });
    expect(posicaoDaPeca({ surface: "chao", x: 0, y: 0, rot: 1 }, cama).pos).toEqual([1, 0, 0.5]);
  });

  it("parede: base na face da parede, a esquerda girada 90°", () => {
    expect(posicaoDaPeca({ surface: "parede_fundo", x: 1, y: 4, rot: 0 }, poster)).toEqual({ pos: [1, 1, 0], rotY: 0 });
    const e = posicaoDaPeca({ surface: "parede_esq", x: 1, y: 4, rot: 0 }, poster);
    expect(e.pos).toEqual([0, 1, 1]);
    expect(e.rotY).toBeCloseTo(Math.PI / 2);
  });

  it("ponto de sentar acompanha o giro da peça", () => {
    const p = pontoNoMundo({ surface: "chao", x: 0, y: 0, rot: 1 }, cama, { p: [0, 0.5, 0.5], r: 0 });
    expect(p.pos[0]).toBeCloseTo(1.5);
    expect(p.pos[1]).toBeCloseTo(0.5);
    expect(p.pos[2]).toBeCloseTo(0.5);
  });
});

describe("layout", () => {
  it("aceita tapete embaixo da cama e recusa cama sobre cama", () => {
    expect(conferirLayout(lugar, [
      { item: 2, surface: "chao", x: 0, y: 0, rot: 0, variant: 0 },
      { item: 1, surface: "chao", x: 0, y: 0, rot: 0, variant: 0 },
      { item: 3, surface: "parede_fundo", x: 0, y: 4, rot: 0, variant: 0 },
    ], itens)).toBeNull();
    expect(conferirLayout(lugar, [
      { item: 1, surface: "chao", x: 0, y: 0, rot: 0, variant: 0 },
      { item: 1, surface: "chao", x: 1, y: 2, rot: 0, variant: 0 },
    ], itens)).toMatch(/peça 2/);
    expect(conferirLayout(lugar, [{ item: 9, surface: "chao", x: 0, y: 0, rot: 0, variant: 0 }], itens)).toMatch(/não existe/);
  });

  it("schema recusa tamanho e peça fora do formato", () => {
    expect(layoutSchema.safeParse({ w: 10, d: 10, estilo: ESTILO_PADRAO, pecas: [] }).success).toBe(true);
    expect(layoutSchema.safeParse({ w: 40, d: 10, estilo: ESTILO_PADRAO, pecas: [] }).success).toBe(false);
    expect(layoutSchema.safeParse({ w: 10, d: 10, estilo: { ...ESTILO_PADRAO, luz: "neon" }, pecas: [] }).success).toBe(false);
    expect(layoutSchema.safeParse({ w: 10, d: 10, estilo: ESTILO_PADRAO, pecas: [{ item: 1, surface: "teto", x: 0, y: 0, rot: 0, variant: 0 }] }).success).toBe(false);
  });
});
