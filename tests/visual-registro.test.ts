// Registro dos valores visuais: chaves das sementes existem, contraste das paletas e validação de chave.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PALETAS, chaveValida, contraste, ehPaleta, variaveisPaleta } from "~/lib/visual-registro";

const hex = /^#[0-9a-f]{6}$/;

describe("paletas de destaque", () => {
  it("toda paleta semeada na migration 042 existe no registro", () => {
    const sql = readFileSync(`${__dirname}/../db/migrations/042_p_destaque.sql`, "utf8");
    const chaves = [...sql.matchAll(/\('destaque','([^']+)','[^']+','\w+',\d+,'coins',NULL,'([^']+)'/g)].map((m) => m[2]);
    expect(chaves.length).toBe(7);
    for (const c of chaves) expect([c, ehPaleta(c)]).toEqual([c, true]);
    expect(new Set(chaves).size).toBe(Object.keys(PALETAS).length);
  });
  it("todo valor é #rrggbb", () => {
    for (const [k, p] of Object.entries(PALETAS)) for (const t of [p.claro, p.escuro]) for (const v of Object.values(t)) expect([k, hex.test(v)]).toEqual([k, true]);
  });
  it("contraste: texto branco no botão (>= 4,5) e link legível nos dois temas (>= 4,5)", () => {
    for (const [k, p] of Object.entries(PALETAS)) {
      expect([k, "brand claro", contraste(p.claro.brand, "#ffffff") >= 4.5]).toEqual([k, "brand claro", true]);
      expect([k, "brand escuro", contraste(p.escuro.brand, "#ffffff") >= 4.5]).toEqual([k, "brand escuro", true]);
      expect([k, "link claro", contraste(p.claro.link, "#ffffff") >= 4.5 && contraste(p.claro.link, "#fcfafa") >= 4.5]).toEqual([k, "link claro", true]);
      expect([k, "link escuro", contraste(p.escuro.link, "#181818") >= 4.5 && contraste(p.escuro.link, "#0d0d0d") >= 4.5]).toEqual([k, "link escuro", true]);
    }
  });
  it("variaveisPaleta: 8 variáveis para chave válida, nada para inválida", () => {
    expect(Object.keys(variaveisPaleta("oceano")!)).toHaveLength(8);
    expect(variaveisPaleta("inventada")).toBeUndefined();
    expect(variaveisPaleta("constructor")).toBeUndefined();
  });
  it("chaveValida: destaque só com chave do registro; tipos sem registro valem", () => {
    expect(chaveValida("destaque", "sakura")).toBe(true);
    expect(chaveValida("destaque", "banana")).toBe(false);
    expect(chaveValida("destaque", undefined)).toBe(false);
    expect(chaveValida("cor", undefined)).toBe(true);
  });
  it("contraste: preto e branco = 21", () => {
    expect(Math.round(contraste("#000000", "#ffffff"))).toBe(21);
  });
});
