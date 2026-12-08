// Registro dos valores visuais: chaves das sementes existem, regra da moldura e validação de chave.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORMAS_AVATAR, chaveValida, ehForma, formaEfetiva } from "~/lib/visual-registro";

describe("formas do avatar", () => {
  it("toda forma semeada na migration 040 existe no registro", () => {
    const sql = readFileSync(`${__dirname}/../db/migrations/040_p_forma.sql`, "utf8");
    const chaves = [...sql.matchAll(/\('forma','([^']+)','[^']+','\w+',\d+,'coins',NULL,'([^']+)'/g)].map((m) => m[2]);
    expect(chaves.length).toBe(5);
    for (const c of chaves) expect([c, ehForma(c)]).toEqual([c, true]);
  });
  it("todo recorte é um clip-path conhecido (inset ou polygon)", () => {
    for (const v of Object.values(FORMAS_AVATAR)) expect(v).toMatch(/^(inset\(|polygon\()/);
  });
  it("chaveValida: forma só com chave do registro; tipos sem registro valem", () => {
    expect(chaveValida("forma", "hexagono")).toBe(true);
    expect(chaveValida("forma", "banana")).toBe(false);
    expect(chaveValida("forma", undefined)).toBe(false);
    expect(chaveValida("forma", "constructor")).toBe(false);
    expect(chaveValida("cor", undefined)).toBe(true);
  });
  it("formaEfetiva: com moldura a foto fica redonda", () => {
    expect(formaEfetiva({ forma: { chave: "estrela" } })).toBe("estrela");
    expect(formaEfetiva({ forma: { chave: "estrela" }, moldura: { imagem: "/media/a.png" } })).toBeNull();
    expect(formaEfetiva({ forma: { chave: "inventada" } })).toBeNull();
    expect(formaEfetiva({})).toBeNull();
  });
});
