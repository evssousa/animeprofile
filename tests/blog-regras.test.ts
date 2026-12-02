// Regras puras do blog dos usuários: pendências, nota de qualidade, slug e tags (docs/plano-blog-usuarios.md, 3.3).
import { describe, expect, it } from "vitest";
import { CATEGORIAS_BLOG, REGRAS, conferirPost, contarPalavras, normalizarTag, qualidade, slugDoTitulo, tagsLimpas, textoDoHtml } from "~/lib/blog-regras";

const palavras = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(" ");
const base = { titulo: "Um título com tamanho bom", html: `<p>${palavras(160)}</p>`, categoria: "opiniao", tags: ["shonen"] };

describe("conferirPost", () => {
  it("texto completo não tem pendência que bloqueie", () => {
    expect(conferirPost({ ...base, resumo: "ok" })).toEqual([]);
    expect(conferirPost(base).every((p) => !p.bloqueia)).toBe(true); // só o aviso do resumo
  });
  it("título curto ou longo bloqueia", () => {
    expect(conferirPost({ ...base, titulo: "curto" }).some((p) => p.campo === "titulo" && p.bloqueia)).toBe(true);
    expect(conferirPost({ ...base, titulo: "x".repeat(REGRAS.tituloMax + 1) }).some((p) => p.campo === "titulo" && p.bloqueia)).toBe(true);
    expect(conferirPost({ ...base, titulo: "x".repeat(REGRAS.tituloMax) }).some((p) => p.campo === "titulo")).toBe(false);
  });
  it("menos de 150 palavras bloqueia; 150 passa", () => {
    expect(conferirPost({ ...base, html: `<p>${palavras(149)}</p>` }).some((p) => p.campo === "texto" && p.bloqueia)).toBe(true);
    expect(conferirPost({ ...base, html: `<p>${palavras(150)}</p>` }).some((p) => p.campo === "texto")).toBe(false);
  });
  it("categoria precisa estar na lista fixa", () => {
    expect(conferirPost({ ...base, categoria: null }).some((p) => p.campo === "categoria")).toBe(true);
    expect(conferirPost({ ...base, categoria: "qualquer" }).some((p) => p.campo === "categoria")).toBe(true);
    for (const c of CATEGORIAS_BLOG) expect(conferirPost({ ...base, categoria: c.slug }).some((p) => p.campo === "categoria")).toBe(false);
  });
  it("mais de 5 tags bloqueia (repetidas contam uma vez)", () => {
    expect(conferirPost({ ...base, tags: ["a1", "b2", "c3", "d4", "e5", "f6"] }).some((p) => p.campo === "tags")).toBe(true);
    expect(conferirPost({ ...base, tags: ["a1", "A1", "#a1", "b2", "c3", "d4", "e5"] }).some((p) => p.campo === "tags")).toBe(false);
  });
  it("resumo acima de 300 bloqueia", () => {
    expect(conferirPost({ ...base, resumo: "r".repeat(301) }).some((p) => p.campo === "resumo" && p.bloqueia)).toBe(true);
  });
});

describe("slug e tags", () => {
  it("slug sem acento, emoji nem pontuação", () => {
    expect(slugDoTitulo("Ação! Por que “Naruto” ainda vale 🍥 em 2026?")).toBe("acao-por-que-naruto-ainda-vale-em-2026");
    expect(slugDoTitulo("🍥🍥")).toBe("post");
    expect(slugDoTitulo("a".repeat(200)).length).toBeLessThanOrEqual(80);
  });
  it("normaliza e deduplica tags", () => {
    expect(normalizarTag("  ##Shonen   Jump ")).toBe("Shonen Jump");
    expect(normalizarTag("x".repeat(50)).length).toBe(REGRAS.tagMax);
    expect(tagsLimpas(["Shonen", "shonen", " #SHONEN ", "", "  ", "Ação", "acao"])).toEqual(["Shonen", "Ação"]);
  });
});

describe("qualidade", () => {
  it("texto curto e cru fica baixo; texto rico fica alto; nunca passa de 100", () => {
    const curto = qualidade("<p>oi</p>", null, null);
    const medio = qualidade(`<h2>T</h2><p>${palavras(420)}</p>`, "resumo", null);
    const rico = qualidade(`<h2>T</h2><p>${palavras(60)}</p><img src="https://x/a.webp"><a href="/noticias">x</a><p>${palavras(900)}</p>`, "resumo", "https://x/capa.webp");
    expect(curto).toBeLessThan(20);
    expect(medio).toBeGreaterThan(curto);
    expect(rico).toBeGreaterThan(medio);
    expect(rico).toBeLessThanOrEqual(100);
  });
  it("texto puro e contagem de palavras ignoram etiquetas", () => {
    expect(textoDoHtml("<p>Olá&nbsp;<strong>mundo</strong> &amp; todos</p>")).toBe("Olá mundo & todos");
    expect(contarPalavras("<p>a b</p><p>c</p>")).toBe(3);
  });
});
