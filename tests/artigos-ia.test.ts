// Artigos com IA: núcleo puro do gerador (prompt, contexto, checagens, mídia) — sem rede nem banco.
import { describe, expect, it } from "vitest";
import { ARTICLE_KINDS, ARTICLE_KIND_INFO, tituloSugerido } from "~/lib/artigos-ia";
import {
  articleSlug, buildUserPrompt, distribuirImagens, enrichArticleMedia, imagensDaMateria, sectionTargets, evergreenSystem, fitExcerpt, limparLinks, montarContexto, parseSeasonTopic, problemasGraves, problemasSeo, translatedNameIssues, type AniMediaCompleta, type EvergreenArticle,
} from "~/server/robot/artigos/artigo";

const anime: AniMediaCompleta = {
  id: 154587,
  type: "ANIME",
  title: { romaji: "Sousou no Frieren", english: "Frieren: Beyond Journey's End", native: "葬送のフリーレン" },
  format: "TV",
  status: "FINISHED",
  episodes: 28,
  bannerImage: "https://img.anilist.co/banner.jpg",
  coverImage: { extraLarge: "https://img.anilist.co/cover.jpg" },
  trailer: { id: "qgQ2CvxPlrs", site: "youtube" },
  externalLinks: [
    { site: "Crunchyroll", url: "https://www.crunchyroll.com/series/frieren", type: "STREAMING" },
    { site: "Twitter", url: "https://x.com/frieren", type: "SOCIAL" },
  ],
  relations: { edges: [{ relationType: "SEQUEL", node: { id: 182255, type: "ANIME", title: { english: "Frieren Season 2" } } }] },
  recommendations: { nodes: [{ mediaRecommendation: { id: 21, type: "ANIME", title: { english: "One Piece" } } }] },
};

const corpo = (kw: string, marcacao = "") =>
  `<p>A ${kw} começa aqui.</p>${marcacao}` +
  ["Primeira", "Segunda", "Terceira", "Quarta"].map((h) => `<h2>${h} parte da ${kw}</h2><p>${"palavra ".repeat(230)}${kw}.</p>`).join("");

describe("tipos de artigo", () => {
  it("14 tipos, sem o quiz do antigo, cada um com rótulo, instruções e ângulos", () => {
    expect(ARTICLE_KINDS).toHaveLength(14);
    expect(ARTICLE_KINDS).not.toContain("quiz");
    for (const k of ARTICLE_KINDS) {
      expect(ARTICLE_KIND_INFO[k].label).toBeTruthy();
      expect(ARTICLE_KIND_INFO[k].titleAngles.length).toBeGreaterThan(5);
    }
  });
});

describe("título sugerido das ideias", () => {
  it("um título por tipo, com o nome do anime", () => {
    expect(tituloSugerido("ordem", "Frieren")).toBe("Ordem para assistir Frieren: o guia sem pular nada");
    expect(tituloSugerido("parecidos", "Dandadan")).toContain("Dandadan");
    for (const k of ARTICLE_KINDS) expect(tituloSugerido(k, "Frieren").length).toBeGreaterThan(10);
  });
});

describe("contexto", () => {
  it("monta o anime, as relações, as matérias e os links permitidos", () => {
    const { contexto, midia } = montarContexto({ anime, materias: [{ titulo: "Frieren ganha 2ª temporada", url: "/noticias/frieren-2" }] });
    expect(contexto).toContain("ANIME PRINCIPAL (id 154587");
    expect(contexto).toContain("SEQUEL: Frieren Season 2 [id 182255");
    expect(contexto).toContain("- Frieren ganha 2ª temporada: /noticias/frieren-2");
    expect(contexto).toContain("Crunchyroll: https://www.crunchyroll.com/series/frieren");
    expect(contexto).not.toContain("x.com/frieren");
    expect(midia.trailer).toBe("https://www.youtube.com/embed/qgQ2CvxPlrs");
    expect(midia.capas[0]).toBe("https://img.anilist.co/banner.jpg");
    expect([...midia.links]).toEqual(expect.arrayContaining(["/animes/154587", "/animes/182255", "/animes/21", "/noticias/frieren-2", "https://anilist.co/anime/154587"]));
  });

  it("lê a temporada do assunto", () => {
    expect(parseSeasonTopic("Guia do Verão 2027")).toEqual({ season: "SUMMER", year: 2027 });
    expect(parseSeasonTopic("inverno de 2026")).toEqual({ season: "WINTER", year: 2026 });
    expect(parseSeasonTopic("Frieren")).toBeNull();
  });
});

describe("prompt", () => {
  it("modo comunidade proíbe marcações; com opinião pede marcações", () => {
    expect(evergreenSystem(false)).toContain("MODO COMUNIDADE");
    expect(evergreenSystem(true)).toContain("ESCREVA AQUI");
    const p = buildUserPrompt({ kind: "ordem", topic: "Frieren", notes: "para iniciantes", knowsTopic: false, recentTitles: ["Título antigo"] }, "CTX", "ângulo x", "estrutura y");
    expect(p).toContain("TIPO DE ARTIGO: Ordem para assistir");
    expect(p).toContain("OBSERVAÇÕES DE QUEM PEDIU: para iniciantes");
    expect(p).toContain("MODO: COMUNIDADE");
    expect(p).toContain("- Título antigo");
    expect(p).toContain("CONTEXTO VERIFICADO:\nCTX");
  });
});

describe("checagens", () => {
  const base = (html: string): EvergreenArticle => ({ title: "Ordem de Frieren: guia para assistir sem se perder", focusKeyword: "ordem de frieren", metaDescription: "x", excerpt: "y".repeat(120), html, tags: [] });

  it("texto bom no modo comunidade passa", () => {
    expect(problemasGraves(base(corpo("ordem de frieren")), "ordem", false)).toEqual([]);
  });
  it("curto, poucas seções e tag proibida", () => {
    const g = problemasGraves(base("<p>pouco</p><img src=x>"), "ordem", false);
    expect(g.join(" ")).toMatch(/palavras/);
    expect(g.join(" ")).toMatch(/3 seções/);
    expect(g.join(" ")).toMatch(/proibida/);
  });
  it("com opinião exige marcação; comunidade proíbe", () => {
    expect(problemasGraves(base(corpo("ordem de frieren")), "ordem", true).join(" ")).toMatch(/Faltam as marcações/);
    expect(problemasGraves(base(corpo("ordem de frieren", "<p>✍️ [ESCREVA AQUI: sua opinião]</p>")), "ordem", false).join(" ")).toMatch(/Modo comunidade/);
    expect(problemasGraves(base(corpo("ordem de frieren", "<p>✍️ [ESCREVA AQUI: sua opinião]</p>")), "ordem", true)).toEqual([]);
  });
  it("nome de anime traduzido vira pedido de correção", () => {
    expect(translatedNameIssues('<p><a href="/animes/16498">Ataque dos Titãs</a></p>', { 16498: ["Attack on Titan", "Shingeki no Kyojin"] }).length).toBeGreaterThan(0);
    expect(translatedNameIssues('<p><a href="/animes/16498">Attack on Titan</a></p>', { 16498: ["Attack on Titan"] })).toEqual([]);
  });
  it("SEO: palavra-chave no título, no 1º parágrafo e num h2", () => {
    expect(problemasSeo(base(corpo("ordem de frieren")))).toEqual([]);
    const ruim = problemasSeo({ ...base("<p>Sem nada.</p><h2>Outro</h2>"), title: "Curto" });
    expect(ruim.join(" ")).toMatch(/título/i);
    expect(ruim.join(" ")).toMatch(/1º parágrafo/);
  });
});

describe("acabamento", () => {
  it("endereço leva a palavra-chave inteira", () => {
    expect(articleSlug("Guia completo para assistir", "ordem de frieren")).toMatch(/^ordem-de-frieren/);
    expect(articleSlug("Ordem de Frieren explicada", "ordem de frieren")).toBe("ordem-de-frieren-explicada");
  });
  it("resumo cabe em 160", () => {
    expect(fitExcerpt("a ".repeat(200)).length).toBeLessThanOrEqual(161);
  });
  it("tira link inventado e mantém os permitidos", () => {
    const html = limparLinks('<p><a href="/animes/1">A</a> <a href="https://inventado.com">B</a> <a href="https://www.crunchyroll.com/x">C</a></p>', new Set(["/animes/1", "https://www.crunchyroll.com/x"]));
    expect(html).toContain('<a href="/animes/1">A</a>');
    expect(html).not.toContain("inventado");
    expect(html).toContain("B");
    expect(html).toContain('rel="noopener"');
  });
  it("põe trailer, pôster e cards", () => {
    const html = enrichArticleMedia('<p>Intro.</p><h2><a href="/animes/21">One Piece</a></h2><p>x</p><h2>Outra</h2><p>y</p><h2>Perguntas frequentes</h2><h3>?</h3>', {
      mainId: 154587,
      mainTitle: "Frieren",
      trailer: "https://www.youtube.com/embed/abc123def",
      poster: "https://img/p.jpg",
    });
    expect(html.indexOf("<iframe")).toBeGreaterThan(html.indexOf("</p>"));
    expect(html).toContain('data-anime-card="21"');
    expect(html.indexOf('data-anime-card="154587"')).toBeLessThan(html.indexOf("Perguntas frequentes"));
    expect(html.indexOf("<figure>")).toBeLessThan(html.indexOf("<h2>Outra"));
  });
});

describe("imagens das seções", () => {
  it("lê a capa e as imagens do texto, com legenda, sem GIF nem repetição", () => {
    const imgs = imagensDaMateria({
      capa: "/media/robo/capa.webp",
      html: '<figure><img src="/media/robo/a.webp" alt=""><figcaption>Cena do episódio 3</figcaption></figure><p><img src="https://x.com/b.gif"></p><img src="/media/robo/capa.webp"><img src="https://img.com/c.jpg">',
    });
    expect(imgs).toEqual([
      { url: "/media/robo/capa.webp", legenda: null },
      { url: "/media/robo/a.webp", legenda: "Cena do episódio 3" },
      { url: "https://img.com/c.jpg", legenda: null },
    ]);
  });

  it("uma por seção, do anime da seção, sem repetir, sem a capa e sem nas perguntas frequentes", () => {
    const html = '<p>i</p><h2>Começo</h2><p>a</p><h2><a href="/animes/21">One Piece</a></h2><p>b</p><h2>Outra</h2><p>c</p><h2><a href="/animes/99">Sem foto</a></h2><p>d</p><h2>Perguntas frequentes</h2>';
    const alvos = sectionTargets(html);
    expect(alvos.map((a) => [a.animeId, a.pular])).toEqual([[null, false], [21, false], [null, false], [99, false], [null, true]]);
    const banco = new Map([
      [1, [{ url: "/media/capa.webp", legenda: null }, { url: "/media/f1.webp", legenda: "Frieren e Fern" }, { url: "/media/f2.webp", legenda: null }]],
      [21, [{ url: "/media/op.webp", legenda: null }]],
    ]);
    const imgs = distribuirImagens(alvos, banco, { id: 1, titulo: "Frieren" }, ["/media/capa.webp"]);
    expect(imgs.map((i) => i?.src ?? null)).toEqual(["/media/f1.webp", "/media/op.webp", "/media/f2.webp", null, null]);
    expect(imgs[0]?.legenda).toBe("Frieren e Fern");
    expect(imgs[2]?.alt).toBe("Frieren: Outra");
    const final = enrichArticleMedia(html, { mainId: 1, mainTitle: "Frieren", trailer: null, poster: "/p.jpg" }, imgs);
    expect(final.indexOf("/media/f1.webp")).toBeGreaterThan(final.indexOf("<h2>Começo</h2>"));
    expect(final.indexOf("/media/f1.webp")).toBeLessThan(final.indexOf("<p>a</p>"));
    expect(final).toContain("<figcaption>Frieren e Fern</figcaption>");
    expect(final).not.toContain("/p.jpg"); // com imagens nas seções, o pôster não entra
  });
});
