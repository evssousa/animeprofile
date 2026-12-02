// Kits no visual do QG (docs/plano-quarto-visual-qg.md, fatias D e E): o desenho muda, o resto fica igual ao kit antigo
// (para quartos, looks e inventários salvos continuarem valendo).
import { describe, expect, it } from "vitest";
import { KIT_VESTIVEIS } from "~/lib/mundo/kit-vestiveis";
import { KIT_VESTIVEIS_V1 } from "~/lib/mundo/kit-vestiveis-v1";
import { foraDoTamanho, lerModelo, triangulosEstimados } from "~/lib/mundo/modelo";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";
import { KIT_MOVEIS_V1 } from "~/lib/mundo/kit-moveis-v1";
import { problemaDaRoupa } from "~/lib/mundo/avatar";

// blocos e cubinhos (voxel chibi: docs/plano-quarto-voxel-chibi.md); "esfera" só facetada
const BLOCOS = new Set(["caixa", "cunha", "cilindro", "cone", "plano", "voxel"]);

describe("kit de roupas em blocos", () => {
  it("mesmos itens, slots, variantes e esconde do kit antigo", () => {
    // os 30 primeiros são os do kit antigo, na mesma ordem; depois vêm os itens novos do voxel chibi
    expect(KIT_VESTIVEIS.slice(0, KIT_VESTIVEIS_V1.length).map((r) => r.slug)).toEqual(KIT_VESTIVEIS_V1.map((r) => r.slug));
    KIT_VESTIVEIS.slice(0, KIT_VESTIVEIS_V1.length).forEach((r, i) => {
      const v = KIT_VESTIVEIS_V1[i];
      expect([r.slot, r.freeColors, r.starter, r.price, r.collection]).toEqual([v.slot, v.freeColors, v.starter, v.price, v.collection]);
      expect(r.model.variantes).toEqual(v.model.variantes);
      expect(r.model.esconde ?? null).toEqual(v.model.esconde ?? null);
    });
  });
  it("só blocos, sem arredondado, todas presas a um osso, válidas", () => {
    for (const r of KIT_VESTIVEIS) {
      expect(lerModelo(JSON.stringify(r.model)).ok, r.slug).toBe(true);
      expect(problemaDaRoupa(r.model), r.slug).toBeNull();
      expect(triangulosEstimados(r.model.partes), r.slug).toBeLessThanOrEqual(r.slot === "cabelo" ? 6000 : 5000); // cabelo de voxel é o mais pesado
      for (const p of r.model.partes) {
        expect(BLOCOS.has(p.f), `${r.slug}: ${p.f}`).toBe(true);
        expect(p.rr ?? 0, r.slug).toBe(0);
      }
      // as cores usadas existem nas variantes
      const usadas = new Set(r.model.partes.map((p) => p.c).filter((c) => /^cor[123]$/.test(c)));
      for (const c of usadas) for (const v of r.model.variantes) expect(v[c as "cor1"], `${r.slug} ${c}`).toBeTruthy();
    }
  });
});

describe("kit de móveis em blocos", () => {
  it("mesma pegada, tampo, variantes e pontos (tipo e quantidade) do kit antigo", () => {
    expect(KIT_MOVEIS.map((k) => k.slug)).toEqual(KIT_MOVEIS_V1.map((k) => k.slug));
    KIT_MOVEIS.forEach((k, i) => {
      const v = KIT_MOVEIS_V1[i];
      expect([k.category, k.placement, k.w, k.d, k.h, k.surfaceH, k.surfaceCells, k.small, k.starter, k.price]).toEqual([v.category, v.placement, v.w, v.d, v.h, v.surfaceH, v.surfaceCells, v.small, v.starter, v.price]);
      expect(k.model.variantes).toEqual(v.model.variantes);
      expect((k.model.pontos ?? []).map((p) => p.tipo)).toEqual((v.model.pontos ?? []).map((p) => p.tipo));
    });
  });
  it("só blocos/cubinhos, 1 a 40 partes, até 12.000 triângulos (estante e vitrine são as maiores), cabe no tamanho, cores das variantes", () => {
    for (const k of KIT_MOVEIS) {
      expect(lerModelo(JSON.stringify(k.model)).ok, k.slug).toBe(true);
      expect(k.model.partes.length, k.slug).toBeGreaterThanOrEqual(1);
      expect(k.model.partes.length, k.slug).toBeLessThanOrEqual(40);
      expect(triangulosEstimados(k.model.partes), k.slug).toBeLessThanOrEqual(12000);
      expect(foraDoTamanho(k.model, k), k.slug).toBeNull();
      for (const p of k.model.partes) {
        expect(BLOCOS.has(p.f), `${k.slug}: ${p.f}`).toBe(true);
        expect(p.rr ?? 0, k.slug).toBe(0);
      }
      const usadas = new Set(k.model.partes.map((p) => p.c).filter((c) => /^cor[123]$/.test(c)));
      for (const c of usadas) for (const v of k.model.variantes) expect(v[c as "cor1"], `${k.slug} ${c}`).toBeTruthy();
    }
  });
});
