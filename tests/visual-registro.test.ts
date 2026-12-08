// Registro dos valores visuais: as chaves semeadas nas migrations existem no código e a validação de chave.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { VISITAS, chaveValida, ehVisita } from "~/lib/visual-registro";

describe("efeitos de visita", () => {
  it("toda chave semeada na migration 044 existe no registro", () => {
    const sql = readFileSync(`${__dirname}/../db/migrations/044_p_visita.sql`, "utf8");
    const chaves = [...sql.matchAll(/\('visita','([^']+)','[^']+','\w+',\d+,'coins',NULL,'([^']+)'/g)].map((m) => m[2]);
    expect(chaves.length).toBe(4);
    for (const c of chaves) expect([c, ehVisita(c)]).toEqual([c, true]);
    expect(new Set(chaves).size).toBe(Object.keys(VISITAS).length);
  });
  it("cada efeito tem ao menos uma cor em #rrggbb", () => {
    for (const v of Object.values(VISITAS)) {
      expect(v.cores.length).toBeGreaterThan(0);
      for (const c of v.cores) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe("chaveValida", () => {
  it("tipo com registro exige chave conhecida; tipo sem registro vale", () => {
    expect(chaveValida("visita", "neve")).toBe(true);
    expect(chaveValida("visita", "chuva")).toBe(false);
    expect(chaveValida("visita", undefined)).toBe(false);
    expect(chaveValida("moldura", undefined)).toBe(true);
    expect(chaveValida("visita", "toString")).toBe(false);
  });
});
