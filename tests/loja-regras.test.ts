import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Config } from "~/lib/economia/config-chaves";
import { ICONES_EMBLEMA, estiloCor, estiloMoldura, sobraMoldura } from "~/lib/visual";
import { FORMAS_COMENTARIO } from "~/lib/visual-registro";
import { GRUPO_DA_FORMA, ROTULO_GRUPO, aVenda, descontoPremium, estadoItem, grupoDe, precoAtual, precoFinal, type ContextoItem, type ItemLoja } from "~/lib/loja/regras";

const cfg: Config = { "loja.desconto_bronze_pct": 10, "loja.desconto_prata_pct": 25, "loja.desconto_ouro_pct": 50 };
const agora = new Date("2026-12-10T15:00:00Z");
const item = (o: Partial<ItemLoja> = {}): ItemLoja => ({ tipo: "cor", id: "rose", nome: "Rosa", sub: "Cor sólida", categoria: "comum", preco: 500, moeda: "coins", ativo: true, visual: { cor: "#ec4899" }, ...o });
const ctx = (o: Partial<ContextoItem> = {}): ContextoItem => ({ logado: true, saldo: 1000, nivel: 5, desconto: 0, tem: false, emUso: false, agora, ...o });

describe("preço", () => {
  it("promoção vale só com prazo futuro e preço menor que o cheio", () => {
    expect(precoAtual(item({ promo: { preco: 300, ate: "2026-12-11T00:00:00Z" } }), agora)).toBe(300);
    expect(precoAtual(item({ promo: { preco: 300, ate: "2026-12-09T00:00:00Z" } }), agora)).toBe(500);
    expect(precoAtual(item({ promo: { preco: 600, ate: "2026-12-11T00:00:00Z" } }), agora)).toBe(500);
  });
  it("desconto Premium: 0 sem plano ativo, e arredonda para baixo", () => {
    expect(descontoPremium(null, null, agora, cfg)).toBe(0);
    expect(descontoPremium("ouro", "2026-12-01 00:00:00.000", agora, cfg)).toBe(0); // vencido
    expect(descontoPremium("bronze", "2027-01-01 00:00:00.000", agora, cfg)).toBe(10);
    expect(precoFinal(item({ preco: 15000 }), agora, 10)).toBe(13500);
    expect(precoFinal(item({ preco: 501 }), agora, 50)).toBe(250);
  });
});

describe("à venda", () => {
  it("só AP Coins ativos, sem nível, fora de evento e no período", () => {
    expect(aVenda(item(), agora)).toBe(true);
    expect(aVenda(item({ moeda: "rubis" }), agora)).toBe(false);
    expect(aVenda(item({ tipo: "visita", visual: { chave: "neve" } }), agora)).toBe(true);
    expect(aVenda(item({ tipo: "visita", visual: { chave: "nao-existe" } }), agora)).toBe(false);
    expect(aVenda(item({ tipo: "visita", visual: {} }), agora)).toBe(false);
    expect(aVenda(item({ nivel: 25 }), agora)).toBe(false);
    expect(aVenda(item({ categoria: "evento" }), agora)).toBe(false);
    expect(aVenda(item({ ativo: false }), agora)).toBe(false);
    expect(aVenda(item({ de: "2026-12-11T00:00:00Z" }), agora)).toBe(false);
    expect(aVenda(item({ ate: "2026-12-10T00:00:00Z" }), agora)).toBe(false);
  });
  it("moldura sem imagem em /media/ fica fora", () => {
    expect(aVenda(item({ tipo: "moldura", visual: { imagem: "https://antigo.example/x.png" } }), agora)).toBe(false);
    expect(aVenda(item({ tipo: "moldura", visual: { imagem: "/media/cosmeticos/frames/x.png" } }), agora)).toBe(true);
  });
});

describe("estado do item", () => {
  it("cobre todos os estados", () => {
    expect(estadoItem(item(), ctx({ tem: true, emUso: true }))).toBe("em_uso");
    expect(estadoItem(item(), ctx({ tem: true }))).toBe("tem");
    expect(estadoItem(item({ nivel: 20 }), ctx({ nivel: 12 }))).toBe("nivel_bloqueado");
    expect(estadoItem(item({ nivel: 20 }), ctx({ nivel: 20 }))).toBe("nivel_alcancado");
    expect(estadoItem(item({ moeda: "rubis" }), ctx())).toBe("fora");
    expect(estadoItem(item(), ctx({ logado: false }))).toBe("entrar");
    expect(estadoItem(item(), ctx({ saldo: 500 }))).toBe("cabe");
    expect(estadoItem(item(), ctx({ saldo: 499 }))).toBe("falta");
    expect(estadoItem(item(), ctx({ saldo: 250, desconto: 50 }))).toBe("cabe");
  });
  it("quem já tem item de Rubis continua com ele (tem), mesmo fora de venda", () => {
    expect(estadoItem(item({ moeda: "rubis" }), ctx({ tem: true }))).toBe("tem");
  });
});

describe("visual", () => {
  it("encaixe da moldura e sobra ao redor do avatar", () => {
    expect(estiloMoldura({ scale: 138, x: 0, y: 0, rot: 0 })).toMatchObject({ width: "138%", left: "50%", top: "50%", transform: "translate(-50%, -50%)" });
    expect(estiloMoldura({ scale: 120, x: 2, y: -3, rot: 15 }).transform).toBe("translate(-50%, -50%) rotate(15deg)");
    const s = sobraMoldura({ scale: 140, x: 0, y: 0, rot: 0 }, 100);
    for (const v of Object.values(s)) expect(v).toBeCloseTo(20, 5);
    expect(sobraMoldura({ scale: 90, x: 0, y: 0, rot: 0 }, 100).left).toBe(0);
  });
  it("cor sólida e degradê usam classes diferentes e as duas variáveis", () => {
    const a = estiloCor("#ec4899", "#be185d");
    expect(a.className).toContain("text-[var(--nome-claro)]");
    expect((a.style as Record<string, string>)["--nome-claro"]).toBe("#be185d");
    expect(estiloCor("linear-gradient(90deg,#f00,#00f)").className).toContain("bg-clip-text");
  });
  it("os 19 ícones do seed existem e o seed tem 34 itens", () => {
    const sql = readFileSync("db/migrations/035_loja.sql", "utf8");
    expect([...sql.matchAll(/\('(?:cor|emblema)',/g)].length).toBe(34);
    for (const [, v] of sql.matchAll(/\('emblema','[a-z-]+','[^']+','[a-z]+',\d+,'[a-z]+',(?:NULL|\d+),'([a-z]+)'/g)) expect(ICONES_EMBLEMA[v], v).toBeDefined();
  });
});

describe("grupos da vitrine", () => {
  it("cor: sólida é simples, degradê é de destaque, nível ou evento é recompensa", () => {
    expect(grupoDe(item())).toBe("simples");
    expect(grupoDe(item({ categoria: "especial", visual: { cor: "linear-gradient(90deg,#000,#fff)" } }))).toBe("destaque");
    expect(grupoDe(item({ categoria: "evento", nivel: 25 }))).toBe("recompensa");
  });
  it("moldura: GIF ou categoria animada é de destaque; nível manda para recompensa", () => {
    const m = (o: Partial<ItemLoja>) => item({ tipo: "moldura", visual: { imagem: "/media/a.webp" }, ...o });
    expect(grupoDe(m({}))).toBe("simples");
    expect(grupoDe(m({ categoria: "animada" }))).toBe("destaque");
    expect(grupoDe(m({ visual: { imagem: "/media/a.gif" } }))).toBe("destaque");
    expect(grupoDe(m({ categoria: "animada", nivel: 10 }))).toBe("recompensa");
  });
  it("emblema: animado é de destaque", () => {
    expect(grupoDe(item({ tipo: "emblema", categoria: "animada", visual: { icone: "flame" } }))).toBe("destaque");
    expect(grupoDe(item({ tipo: "emblema", visual: { icone: "star" } }))).toBe("simples");
  });
});

describe("catálogo das migrations 035 e 038", () => {
  const sql = ["035_loja", "038_loja_mais_itens"].map((n) => readFileSync(`${__dirname}/../db/migrations/${n}.sql`, "utf8")).join("\n");
  const linhas = [...sql.matchAll(/^\s*\('(cor|emblema)','([^']+)','[^']+','(\w+)',(\d+),'(\w+)',(?:NULL|\d+),'([^']+)',(NULL|'[^']+'),(NULL|'[^']+'),(\d+)\)/gm)];
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrasteBranco = (hex: string) => 1.05 / (lum(hex) + 0.05);

  it("tem as linhas esperadas e ids únicos por tipo", () => {
    expect(linhas.length).toBe(34 + 30);
    expect(new Set(linhas.map((m) => `${m[1]}:${m[2]}`)).size).toBe(linhas.length);
  });
  it("toda chave de emblema existe em ICONES_EMBLEMA", () => {
    for (const m of linhas.filter((x) => x[1] === "emblema")) expect([m[2], m[6] in ICONES_EMBLEMA]).toEqual([m[2], true]);
  });
  it("cor sólida: a versão para tema claro tem contraste >= 4,5 em branco; degradê: cada parada >= 3", () => {
    for (const m of linhas.filter((x) => x[1] === "cor" && x[3] === "comum" && x[5] === "coins" && x[7] !== "NULL" && x[6].startsWith("#"))) {
      const claro = m[7].replace(/'/g, "");
      expect([m[2], contrasteBranco(claro) >= 4.5]).toEqual([m[2], true]);
    }
    for (const m of linhas.filter((x) => x[1] === "cor" && x[6].startsWith("linear") && x[7] !== "NULL" && x[2] !== "grad-gold")) { // grad-gold (Rubis, do site antigo) fica de fora
      for (const hex of m[7].match(/#[0-9a-f]{6}/gi) ?? []) expect([m[2], hex, contrasteBranco(hex) >= 3]).toEqual([m[2], hex, true]);
    }
  });
});

describe("grupos do estilo de comentário", () => {
  it("toda forma do registro tem grupo, e o grupo tem rótulo", () => {
    for (const f of Object.keys(FORMAS_COMENTARIO)) {
      const g = GRUPO_DA_FORMA[f];
      expect([f, !!g && !!ROTULO_GRUPO.comentario[g]]).toEqual([f, true]);
    }
    expect(grupoDe(item({ tipo: "comentario", visual: { chave: "neon" } }))).toBe("neon");
    expect(grupoDe(item({ tipo: "comentario", visual: { chave: "arco" }, nivel: 10 }))).toBe("recompensa");
  });
});
