// A perna da roupa e o calçado não passam da lateral do tronco da roupa (pedido do dono em 2026-12-11).
import { describe, expect, it } from "vitest";
import { ROUPAS } from "~/lib/mundo/roupas-voxel";
import { pivoAbsoluto } from "~/lib/mundo/avatar";
import type { Osso } from "~/lib/mundo/modelo";

const EPS = 1e-6;
const TRONCO_ROUPA = 0.2; // 8 cubos de 5 cm: ±0,2 m
const lateral = (p: { p: [number, number, number]; s: [number, number, number]; osso?: Osso }) =>
  Math.abs(pivoAbsoluto(p.osso!)[0] + p.p[0]) + p.s[0] / 2;

describe("largura das roupas", () => {
  for (const [slug, partes] of Object.entries(ROUPAS)) {
    const baixo = partes.filter((p) => p.osso && /^(perna|pe)_/.test(p.osso));
    if (!baixo.length) continue;
    it(`${slug}: pernas e calçado dentro do tronco`, () => {
      // a bota é 1/4 de cubo maior que a calça para cobri-la; o resto alinha com o tronco
      const limite = slug === "botas" ? TRONCO_ROUPA + 0.0125 : TRONCO_ROUPA;
      for (const p of baixo) expect(lateral(p as never), `${slug} ${p.osso}`).toBeLessThanOrEqual(limite + EPS);
    });
  }
});
