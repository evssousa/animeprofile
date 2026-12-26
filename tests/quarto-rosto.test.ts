// Rosto e segunda cor do cabelo: visuais antigos continuam valendo e tingir não muda a forma do cabelo.
import { describe, expect, it } from "vitest";
import { CABELO_BASE, lerLook, lookPadrao, MARCAS, sortearLook } from "~/lib/mundo/avatar";
import { COR_MECHA, MECHAS, tingir } from "~/lib/mundo/cabelo";
import { PALETA_CABELO, PALETA_PELE } from "~/lib/mundo/categorias";
import { ROUPAS_NOVAS } from "~/lib/mundo/kit";
import { KIT_VESTIVEIS } from "~/lib/mundo/kit-vestiveis";
import { expandirVoxels, type Parte } from "~/lib/mundo/modelo";

const cubinhos = (p: Parte) => expandirVoxels(p.vox!.d, p.vox!.n[0] * p.vox!.n[1] * p.vox!.n[2])!;
const cabelos = [CABELO_BASE, ...[...KIT_VESTIVEIS, ...ROUPAS_NOVAS].filter((k) => k.slot === "cabelo").map((k) => k.model.partes)];

describe("visual", () => {
  it("aceita o visual antigo e o novo, e recusa marca demais ou desconhecida", () => {
    const l = lookPadrao();
    expect(lerLook(l).ok).toBe(true);
    const base = { ...l.base, olhos: "estrela", corOlhos2: "#ffb020", mechas: "pontas", corCabelo2: "#4fb3e8", marcas: ["sardas", "estrela"] };
    const r = lerLook({ ...l, base });
    expect(r.ok && r.look.base).toEqual(base);
    expect(lerLook({ ...l, base: { ...base, marcas: MARCAS.slice(0, 4) } }).ok).toBe(false);
    expect(lerLook({ ...l, base: { ...base, marcas: ["outra"] } }).ok).toBe(false);
    expect(lerLook({ ...l, base: { ...base, corCabelo2: "azul" } }).ok).toBe(false);
  });
  it("o sorteio sempre sai válido", () => {
    for (let i = 0; i < 200; i++) expect(lerLook(sortearLook([], { pele: PALETA_PELE, cabelo: PALETA_CABELO })).ok).toBe(true);
  });
});

describe("segunda cor", () => {
  it.each(MECHAS)("%s: pinta parte de todo cabelo, sem mexer na forma", (m) => {
    for (const partes of cabelos) {
      let pintados = 0, total = 0;
      for (const p of partes.filter((x) => x.f === "voxel")) {
        const q = tingir(p, m), antes = cubinhos(p), depois = cubinhos(q);
        expect(q.vox!.pal.length).toBeLessThanOrEqual(8);
        antes.forEach((v, i) => {
          expect(Boolean(depois[i])).toBe(Boolean(v));
          if (v) total++;
          if (depois[i] && q.vox!.pal[depois[i] - 1].c === COR_MECHA) pintados++;
        });
      }
      expect(pintados).toBeGreaterThan(0);
      expect(pintados).toBeLessThan(total);
    }
  });
});
