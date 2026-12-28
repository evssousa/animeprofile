// Interações entre bonecos (docs/plano-quarto-otaku-social.md): regras de envio, textos e as animações em par.
import { describe, expect, it } from "vitest";
import { ANIMACOES_PAR, CICLO_CUTUCAR, olhosFechados, pose, TOQUES_CUTUCAR } from "~/lib/mundo/animacoes";
import { conferirEnvio, frase, INTERACOES, interacaoPorId, LIMITE_DIA, LIMITE_PAR_DIA, RAPIDAS, TIPOS_INTERACAO } from "~/lib/mundo/interacoes";

const c = (noDia = 0, paraEla = 0) => ({ noDia, paraEla });

describe("interações: catálogo", () => {
  it("8 interações com ids únicos, animações conhecidas e atalhos válidos", () => {
    expect(INTERACOES).toHaveLength(8);
    expect(new Set(TIPOS_INTERACAO).size).toBe(8);
    for (const i of INTERACOES) for (const a of i.anims) expect(ANIMACOES_PAR as readonly string[]).toContain(a);
    for (const r of RAPIDAS) expect(interacaoPorId(r)).toBeTruthy();
    for (const i of INTERACOES) expect(i.id.length).toBeLessThanOrEqual(16); // cabe em room_interactions.kind
  });

  it("frase do aviso", () => {
    expect(frase("Ana", "abraco")).toBe("Ana te deu um abraço");
    expect(frase("Ana", "xyz")).toBe("Ana interagiu com você");
  });
});

describe("interações: conferirEnvio", () => {
  it("aceita o caso comum", () => expect(conferirEnvio({ tipo: "oi", deMim: "a", paraQuem: "b", c: c() })).toBeNull());
  it("recusa tipo desconhecido", () => expect(conferirEnvio({ tipo: "beijo", deMim: "a", paraQuem: "b", c: c() })).toBe("Interação desconhecida."));
  it("recusa a si mesmo", () => expect(conferirEnvio({ tipo: "oi", deMim: "a", paraQuem: "a", c: c() })).toMatch(/você mesmo/));
  it("limite do dia", () => expect(conferirEnvio({ tipo: "oi", deMim: "a", paraQuem: "b", c: c(LIMITE_DIA) })).toMatch(/amanhã/));
  it("limite por pessoa", () => {
    expect(conferirEnvio({ tipo: "oi", deMim: "a", paraQuem: "b", c: c(5, LIMITE_PAR_DIA - 1) })).toBeNull();
    expect(conferirEnvio({ tipo: "oi", deMim: "a", paraQuem: "b", c: c(5, LIMITE_PAR_DIA) })).toMatch(/outro quarto/);
  });
});

describe("animações em par", () => {
  it("toda pose é finita em vários tempos", () => {
    for (const a of ANIMACOES_PAR)
      for (const t of [0, 0.37, 1.1, 2.9, 7.3]) {
        const p = pose(a, t);
        for (const n of p.pos) expect(Number.isFinite(n)).toBe(true);
        for (const v of Object.values(p.rot)) for (const n of v!) expect(Number.isFinite(n)).toBe(true);
      }
  });

  it("abraço leva os braços para a frente; coração ergue os dois", () => {
    expect(pose("abracar", 0.5).rot.braco_d![0]).toBeLessThan(-1);
    expect(pose("coracao", 0.5).rot.braco_e![2]).toBeGreaterThan(2);
    expect(pose("coracao", 0.5).rot.braco_d![2]).toBeLessThan(-2);
  });

  it("reverência inclina o tronco no meio do ciclo e volta no começo", () => {
    expect(pose("reverencia", 1.2).rot.tronco![0]).toBeGreaterThan(0.5);
    expect(pose("reverencia", 0).rot.tronco![0]).toBeCloseTo(0, 5);
  });

  it("cutucar: o braço chega no toque, o outro pula logo depois e os dois recomeçam sem tranco", () => {
    const [, t2] = TOQUES_CUTUCAR;
    expect(pose("cutucar", t2).rot.braco_d![0]).toBeLessThan(-1.4);
    expect(pose("cutucado", t2 - 0.02).pos[1]).toBeLessThan(0.02);
    expect(pose("cutucado", t2 + 0.15).pos[1]).toBeGreaterThan(0.12);
    expect(olhosFechados("cutucar", 2)).toBe(true);
    expect(olhosFechados("cutucar", t2)).toBe(false);
    for (const a of ["cutucar", "cutucado"] as const) {
      // quadro a quadro (60 por segundo), inclusive na virada do ciclo: nenhum osso salta
      for (let t = 0; t < CICLO_CUTUCAR * 1.1; t += 1 / 60) {
        const [p, q] = [pose(a, t), pose(a, t + 1 / 60)];
        for (const o of Object.keys(p.rot) as (keyof typeof p.rot)[]) for (const e of [0, 1, 2]) expect(Math.abs(p.rot[o]![e] - q.rot[o]![e]), `${a} ${o} ${t.toFixed(2)}`).toBeLessThan(0.5);
        for (const e of [0, 1, 2]) expect(Math.abs(p.pos[e] - q.pos[e])).toBeLessThan(0.05);
      }
    }
  });
});
