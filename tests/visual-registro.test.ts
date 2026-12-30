// Registro dos valores visuais: as chaves semeadas nas migrations existem no código e a validação de chave.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CENAS, FORMAS_COMENTARIO, QUEDAS, TONS_TITULO, chaveValida, ehModeloCartao, ehTomTitulo, ehVisita } from "~/lib/visual-registro";

describe("efeitos de visita", () => {
  it("toda chave semeada na migration 044 existe no registro", () => {
    const sql = readFileSync(`${__dirname}/../db/migrations/044_p_visita.sql`, "utf8");
    const chaves = [...sql.matchAll(/\('visita','([^']+)','[^']+','\w+',\d+,'coins',NULL,'([^']+)'/g)].map((m) => m[2]);
    expect(chaves.length).toBe(4);
    for (const c of chaves) expect([c, ehVisita(c)]).toEqual([c, true]);
    expect(new Set(chaves).size).toBe(Object.keys(QUEDAS).length);
  });
  it("cada efeito tem ao menos uma cor em #rrggbb", () => {
    for (const v of Object.values(QUEDAS)) {
      expect(v.cores.length).toBeGreaterThan(0);
      for (const c of v.cores) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe("cenas de visita", () => {
  it("a migration 090 traz as 21 cenas, com chave e nome do registro, em 4 levas", () => {
    const sql = readFileSync(`${__dirname}/../db/migrations/090_cenas_de_visita.sql`, "utf8");
    const itens = [...sql.matchAll(/\('visita','([^']+)','([^']+)','comum',(\d+),'coins',NULL,'([^']+)',NULL,NULL,\d+,(NULL|'[^']+'),NULL\)/g)].map((m) => ({ id: m[1], nome: m[2], preco: Number(m[3]), chave: m[4], de: m[5] }));
    expect(itens.map((i) => i.chave).sort()).toEqual(Object.keys(CENAS).sort());
    for (const i of itens) expect([i.id, i.nome]).toEqual([i.chave, CENAS[i.chave as keyof typeof CENAS].nome]);
    for (const i of itens) expect(i.preco >= 3000 && i.preco <= 5000).toBe(true);
    const levas = new Map<string, number>();
    for (const i of itens) levas.set(i.de, (levas.get(i.de) ?? 0) + 1);
    expect([...levas.values()].sort()).toEqual([4, 4, 4, 9]);
  });
});

describe("modelos do cartão", () => {
  it("toda chave semeada na migration 045 existe e o simples não é item", () => {
    const sql = readFileSync(`${__dirname}/../db/migrations/045_p_cartao.sql`, "utf8");
    const chaves = [...sql.matchAll(/\('cartao','([^']+)','[^']+','\w+',\d+,'coins',NULL,'([^']+)'/g)].map((m) => m[2]);
    expect(chaves.sort()).toEqual(["manga", "neon", "poster"]);
    for (const c of chaves) expect(ehModeloCartao(c)).toBe(true);
    expect(chaveValida("cartao", "simples")).toBe(false);
    expect(chaveValida("cartao", "neon")).toBe(true);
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

describe("títulos", () => {
  const sql = readFileSync(`${__dirname}/../db/migrations/046_p_titulo.sql`, "utf8");
  const linhas = [...sql.matchAll(/\('titulo','([^']+)','([^']+)','(\w+)',(\d+),'coins',NULL,'([^']+)'/g)];
  it("os 14 títulos semeados têm tom no registro e texto de até 24 caracteres", () => {
    expect(linhas.length).toBe(14);
    for (const [, id, texto, , , tom] of linhas) {
      expect([id, ehTomTitulo(tom)]).toEqual([id, true]);
      expect([id, texto.length <= 24]).toEqual([id, true]);
    }
  });
  it("cada tom tem contraste >= 4,5 contra a pílula escura", () => {
    const lum = (h: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const fundo = lum("#0a0a14");
    for (const [t, hex] of Object.entries(TONS_TITULO)) expect([t, (lum(hex) + 0.05) / (fundo + 0.05) >= 4.5]).toEqual([t, true]);
  });
  it("chaveValida confere o tom", () => {
    expect(chaveValida("titulo", "ouro")).toBe(true);
    expect(chaveValida("titulo", "verde")).toBe(false);
  });
});

describe("estilos do comentário", () => {
  const sql = ["047_p_comentario", "048_p_comentario_estilos", "049_p_comentario_variedade"].map((n) => readFileSync(`${__dirname}/../db/migrations/${n}.sql`, "utf8")).join("\n");
  const linhas = [...sql.matchAll(/\('comentario','([^']+)','[^']+','\w+',\d+,'coins',NULL,'(\w+)','(#[0-9a-f]{6})','(#[0-9a-f]{6})'/g)];
  it("os 45 estilos têm forma no registro e a cor clara passa de 4,5 contra branco", () => {
    expect(linhas.length).toBe(45);
    const lum = (h: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const [, id, forma, claro] of linhas) {
      expect([id, Object.hasOwn(FORMAS_COMENTARIO, forma)]).toEqual([id, true]);
      expect([id, 1.05 / (lum(claro) + 0.05) >= 4.5]).toEqual([id, true]);
    }
  });
});
