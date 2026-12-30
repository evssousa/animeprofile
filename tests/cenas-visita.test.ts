// Cenas de visita: toda chave do registro tem desenho, o desenho não quebra em nenhum tamanho de tela e o tempo com pausas chega ao fim.
import { beforeAll, describe, expect, it } from "vitest";
import { CENAS_DESENHO, pintar, tempoDaCena } from "~/components/visual/cenas/motor";
import type { C } from "~/components/visual/cenas/base";
import { CENAS, type ChaveCena } from "~/lib/visual-registro";
import { secaoDe } from "~/lib/loja/vitrine";

/** Contexto de mentira que recusa o que o canvas de verdade recusa: raio negativo e número inválido. */
function contexto() {
  let abertos = 0, chamadas = 0;
  const alvo: Record<string, unknown> = {};
  const c = new Proxy(alvo, {
    get(o, k: string) {
      if (k in o) return o[k];
      return (...args: unknown[]) => {
        chamadas++;
        if (k === "save") abertos++;
        if (k === "restore") abertos--;
        for (const a of args) if (typeof a === "number" && !Number.isFinite(a)) throw new Error(`${k} com ${a}`);
        if (k === "arc" && (args[2] as number) < 0) throw new Error("arc com raio negativo");
        if (k === "ellipse" && ((args[2] as number) < 0 || (args[3] as number) < 0)) throw new Error("ellipse com raio negativo");
        if (k === "createRadialGradient" && ((args[2] as number) < 0 || (args[5] as number) < 0)) throw new Error("degradê com raio negativo");
        if (k.startsWith("create")) return { addColorStop: (p: number) => { if (!(p >= 0 && p <= 1)) throw new Error("parada de cor fora"); } };
        if (k === "measureText") return { width: 80 };
      };
    },
    set(o, k: string, v) {
      if (typeof v === "number" && !Number.isFinite(v)) throw new Error(`${k} = ${v}`);
      o[k] = v;
      return true;
    },
  }) as unknown as C;
  return { c, estado: () => ({ abertos, chamadas }) };
}

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => contexto().c }) };
});

const CHAVES = Object.keys(CENAS) as ChaveCena[];

describe("cenas de visita", () => {
  it("registro e desenhos têm as mesmas chaves", () => {
    expect(Object.keys(CENAS_DESENHO).sort()).toEqual([...CHAVES].sort());
  });
  it.each(CHAVES)("%s desenha do começo ao fim no celular, no computador e deitado", (chave) => {
    const f = CENAS_DESENHO[chave];
    expect(f.D).toBeLessThanOrEqual(4.5);
    expect(f.pico).toBeLessThan(f.D);
    for (const [w, h, r] of [[320, 568, 54], [1366, 768, 84], [740, 320, 54]]) {
      const { c, estado } = contexto();
      for (let t = 0; t < f.D; t += 0.09) {
        const [dx, dy, s, , vira = 1] = f.r?.(t) ?? [0, 0, 1, 0];
        pintar(f, c, w, h, t, { x: w * 0.3 + dx, y: h * 0.4 + dy, r: r * s, rf: r * s, v: Math.abs(vira), foto: { img: null, letra: "R" }, papel: "#fff" });
      }
      expect(estado().abertos).toBe(0);
      expect(estado().chamadas).toBeGreaterThan(200);
    }
  });
  it("não pisca: no máximo 3 golpes em qualquer segundo", () => {
    for (const chave of CHAVES) {
      const g = (CENAS_DESENHO[chave].g ?? []).map((x) => x[0]);
      for (const t of g) expect([chave, g.filter((x) => x >= t && x < t + 1).length <= 3]).toEqual([chave, true]);
    }
  });
  it("a pausa do golpe atrasa a cena sem voltar no tempo", () => {
    for (const chave of CHAVES) {
      const f = CENAS_DESENHO[chave];
      let antes = -1;
      for (let x = 0; x < f.D + 0.6; x += 0.01) {
        const t = tempoDaCena(f, x);
        expect(t).toBeGreaterThanOrEqual(antes - 1e-9);
        antes = t;
      }
      expect(antes).toBeGreaterThanOrEqual(f.D);
    }
  });
  it("cada cena cai na seção do seu tipo na Loja", () => {
    const secao = (chave: string) => secaoDe({ tipo: "visita", categoria: "comum", sub: "", visual: { chave } });
    expect(["dragao", "geada", "onda", "petalas"].map(secao)).toEqual(["Luta", "Magia", "Aventura", "Simples"]);
  });
});
