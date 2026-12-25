// News: agrupamento por dia, capa que não se repete no texto, filtros, selo de publicidade e a faixa do fim.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { FaixaDoDia, textoDaFaixa } from "~/components/news/FaixaFim";
import { Filtros, PorDia, Vitrine } from "~/components/news/Listas";
import { CartaoAnime } from "~/components/news/PartesMateria";
import { tirarCapaRepetida } from "~/lib/capa-no-texto";
import { agruparPorDia } from "~/lib/por-dia";
import type { SeuDiaDados } from "~/routes/api.eu-dia";
import type { PostCard } from "~/server/content/posts.server";

const html = (el: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);
const post = (id: string, publishedAt: string, patrocinador: string | null = null) => ({ id, type: "news", slug: id, url: `/noticias/${id}`, title: `Matéria ${id}`, excerpt: "Resumo", image: "/media/x.webp", imageWidth: 1200, publishedAt, readingMinutes: 2, category: { name: "Games", slug: "games" }, author: null, patrocinador }) as PostCard;
const agora = Date.parse("2026-12-25T15:00:00Z");

describe("matérias por dia", () => {
  it("usa Hoje, Ontem, o dia da semana e, depois de uma semana, a data; o dia é o de Brasília", () => {
    const { grupos, porMes } = agruparPorDia([post("a", "2026-12-25T12:00:00Z"), post("b", "2026-12-25T02:00:00Z"), post("c", "2026-12-24T12:00:00Z"), post("d", "2026-12-23T12:00:00Z"), post("e", "2026-12-23T11:00:00Z"), post("f", "2026-12-23T10:00:00Z"), post("g", "2025-11-05T12:00:00Z"), post("h", "2025-11-05T11:00:00Z")], agora);
    expect(porMes).toBe(false);
    expect(grupos.map((g) => [g.titulo, g.detalhe, g.itens.length])).toEqual([["Hoje", "25 de dezembro", 1], ["Ontem", "24 de dezembro", 2], ["Quarta-feira", "23 de dezembro", 3], ["5 de novembro de 2025", "quarta-feira", 2]]);
  });
  it("assunto com uma matéria por dia agrupa por mês e mostra a data na linha", () => {
    const posts = ["2026-12-20", "2026-12-11", "2026-12-02", "2026-11-20"].map((d, i) => post(String(i), `${d}T12:00:00Z`));
    expect(agruparPorDia(posts, agora).grupos.map((g) => g.titulo)).toEqual(["Dezembro de 2026", "Novembro de 2026"]);
    expect(html(<PorDia posts={posts} agora={agora} />)).toContain("20 dez.");
  });
});

describe("capa repetida no texto", () => {
  const capa = "/media/robo/a.webp";
  it("tira só a primeira imagem igual à capa e guarda a legenda", () => {
    const r = tirarCapaRepetida(`<p>um</p><figure><img class="x" src="/media/robo/b.webp"></figure><figure><img src="${capa}" alt="a"><figcaption>Foto: <b>Toei</b></figcaption></figure><p>dois</p>`, capa);
    expect(r).toEqual({ html: '<p>um</p><figure><img class="x" src="/media/robo/b.webp"></figure><p>dois</p>', legenda: "Foto: Toei" });
    expect(tirarCapaRepetida(`<p><img src="${capa}"></p><p>x</p>`, capa).html).toBe("<p>x</p>");
  });
  it("não mexe em galeria, em imagem com texto junto nem em matéria sem capa", () => {
    for (const h of [`<figure><img src="${capa}"><img src="/b.webp"></figure>`, `<p>texto <img src="${capa}"></p>`]) expect(tirarCapaRepetida(h, capa).html).toBe(h);
    expect(tirarCapaRepetida("<p>x</p>", null).html).toBe("<p>x</p>");
  });
});

describe("listas", () => {
  it("a categoria aberta fica marcada e à vista", () => {
    const cats = ["A", "B", "C", "D", "E", "F", "G"].map((n) => ({ name: n, slug: n.toLowerCase() }));
    const h = html(<Filtros atual="/categoria/g" categorias={cats} />);
    expect(h.match(/aria-current="page"[^>]*>([^<]*)/)?.[1]).toBe("G");
    expect(h.match(/aria-current="page" class="([^"]*)/)?.[1]).not.toContain("sm:hidden");
  });
  it("matéria paga leva o selo e o nome na lista e na vitrine", () => {
    const p = [post("a", "2026-12-25T12:00:00Z", "Loja X")];
    for (const h of [html(<PorDia posts={p} agora={agora} />), html(<Vitrine posts={p} />)]) {
      expect(h).toContain("Publicidade");
      expect(h).toContain("Loja X");
    }
  });
});

describe("cartão do anime", () => {
  it("sem ficha mostra só as outras matérias; sem nada, some", () => {
    expect(html(<CartaoAnime anime={null} mais={[]} />)).toBe("");
    const h = html(<CartaoAnime anime={null} mais={[{ url: "/noticias/x", title: "Outra" }]} />);
    expect(h).toContain("Mais sobre este anime");
    expect(h).not.toContain("Ficha completa");
  });
});

describe("faixa de quem está logado", () => {
  const dia = (missoes: object | null, pacote: object | null) => ({ checkin: null, missoes, pacote }) as SeuDiaDados;
  it("prêmio pronto vem antes, depois o AP do dia e por fim o pacote", () => {
    const pacote = { gratis: false, ap: 640, alvo: 1000 };
    expect(textoDaFaixa(dia({ prontas: 1, apRestante: 50, feitas: 1, total: 3 }, pacote))?.titulo).toBe("1 prêmio pronto para pegar");
    expect(textoDaFaixa(dia({ prontas: 0, apRestante: 105, feitas: 1, total: 3 }, pacote))?.texto).toBe("Ainda dá para ganhar 105 AP. Faltam 360 AP para o seu próximo pacote.");
    expect(textoDaFaixa(dia({ prontas: 0, apRestante: 0, feitas: 3, total: 3 }, pacote))?.to).toBe("/figurinhas");
    expect(textoDaFaixa(dia(null, null))).toBeNull();
    expect(html(<FaixaDoDia dia={dia({ prontas: 0, apRestante: 0, feitas: 3, total: 3 }, null)} />)).toBe("");
  });
});
