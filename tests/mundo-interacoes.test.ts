// Interações entre bonecos (docs/plano-quarto-otaku-social.md): regras de envio, textos e as animações em par.
import { describe, expect, it } from "vitest";
import { ANIMACOES_PAR, pose } from "~/lib/mundo/animacoes";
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
});
