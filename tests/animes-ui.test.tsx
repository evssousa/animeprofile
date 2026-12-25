// Telas do menu Animes: datas relativas, resumo, filtro por gênero, calendário (próximo, já saiu, streaming) e contagem da ficha.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { CapaTemporada, TopDez } from "~/components/anime";
import { LinhaFiltros } from "~/components/news/Listas";
import { diasAte, generoDoSlug, generoSlug, quandoSai, resumoAnime } from "~/lib/anime";
import { ProximoEpisodio, Sinopse } from "~/routes/anime";
import { Semana, type DiaCalendario } from "~/routes/animes-calendario";
import type { AiringItem, AnimeCard } from "~/server/anime/anime.server";

vi.mock("~/components/layout/UserMenu", () => ({ useSistemas: () => () => ({ visivel: true, previa: false }) }));

const html = (el: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);
const anime = (id: number, extra: Partial<AnimeCard> = {}) => ({ id, url: `/animes/${id}`, title: `Anime ${id}`, cover: `/c${id}.jpg`, color: null, format: "TV", status: "RELEASING", episodes: 12, season: "FALL", seasonYear: 2026, genres: ["Action"], score: 80, streamers: [], nextEpisode: 4, nextAiringAt: null, ...extra }) as AnimeCard;
const AGORA = Date.parse("2026-12-25T22:25:00Z"); // 19:25 em Brasília
const ep = (id: number, hora: string, streamers: AnimeCard["streamers"] = [], ate?: number): AiringItem => ({ anime: anime(id, { streamers }), episode: 3, airingAt: `2026-12-${hora}:00.000Z`, ate });

describe("regras", () => {
  it("conta os dias pelo calendário de Brasília, não por 24 horas", () => {
    expect(diasAte("2026-12-26T02:30:00Z", AGORA)).toBe(0); // 23:30 do dia 25
    expect(diasAte("2026-12-26T03:30:00Z", AGORA)).toBe(1);
    expect(diasAte("2027-01-03T14:16:00Z", AGORA)).toBe(9);
    expect(quandoSai("2026-12-26T02:30:00Z", AGORA)).toBe("hoje, às 23:30");
    expect(quandoSai("2026-12-26T14:00:00Z", AGORA)).toBe("amanhã, às 11:00");
    expect(quandoSai("2027-01-03T14:16:00Z", AGORA)).toBe("domingo, 3 de janeiro, às 11:16");
  });
  it("resume o anime conforme a situação", () => {
    const b = { format: "TV", episodes: null, startDate: "1999-10-20", seasonYear: 1999, studios: ["Toei Animation"] };
    expect(resumoAnime({ ...b, status: "RELEASING" })).toBe("TV, desde 1999, Toei Animation");
    expect(resumoAnime({ ...b, status: "FINISHED", episodes: 26 })).toBe("TV, 26 episódios, 1999, Toei Animation");
    expect(resumoAnime({ ...b, format: "MOVIE", status: "FINISHED", episodes: 1, studios: [] })).toBe("Filme, 1999");
  });
  it("gênero vai e volta do endereço", () => {
    expect(generoSlug("Sci-Fi")).toBe("ficcao-cientifica");
    for (const g of ["Action", "Sci-Fi", "Mahou Shoujo", "Slice of Life"]) expect(generoDoSlug(generoSlug(g))).toBe(g);
    expect(generoDoSlug("nada")).toBeUndefined();
  });
});

describe("temporada", () => {
  it("a capa diz quando sai o próximo e esconde a data que já passou", () => {
    const a = { ...anime(1, { nextAiringAt: "2026-12-26T14:00:00.000Z", streamers: ["netflix"] }), banner: "/b.jpg" };
    expect(html(<CapaTemporada anime={a} agora={AGORA} />)).toMatch(/Episódio 4 amanhã, às 11:00.*Netflix/s);
    expect(html(<CapaTemporada anime={{ ...a, nextAiringAt: "2026-12-25T14:00:00.000Z" }} agora={AGORA} />)).not.toContain("Episódio 4");
  });
  it("o Top 10 diz a posição para leitor de tela", () => {
    expect(html(<TopDez itens={[anime(1), anime(2)]} />)).toContain("2º lugar: ");
  });
  it("filtro: o escolhido que estava em Mais vem para a frente; os outros não mudam de lugar", () => {
    const itens = ["a", "b", "c", "d"].map((n) => ({ nome: n, to: `/${n}` }));
    const ordem = (atual: string) => [...html(<LinhaFiltros rotulo="x" atual={atual} fixos={[]} itens={itens} aVista={2} />).split("<details")[0].matchAll(/href="\/(\w)"/g)].map((m) => m[1]).join("");
    expect(ordem("/b")).toBe("abcd");
    expect(ordem("/d")).toBe("dabc");
  });
});

describe("calendário", () => {
  const dias: DiaCalendario[] = [
    { key: "2026-12-25", nome: "Hoje", titulo: "Hoje", numero: 25, total: 4, items: [ep(1, "25T12:00"), ep(2, "25T22:10"), ep(3, "25T23:00", ["netflix"]), ep(4, "26T01:00", [], 6)] },
    { key: "2026-12-26", nome: "sáb", titulo: "Amanhã", numero: 26, total: 1, items: [ep(5, "26T15:00")] },
  ];
  const h = html(<Semana dias={dias} agora={AGORA} />);
  it("põe o que está passando na faixa, sem repetir na lista, e o que saiu no fim", () => {
    expect(h).toContain("Passando agora");
    expect(h.match(/href="\/animes\/2"/g)).toHaveLength(1);
    expect(h.indexOf("Já saiu hoje")).toBeGreaterThan(h.indexOf("Ainda hoje"));
    expect(h.indexOf('href="/animes/1"')).toBeGreaterThan(h.indexOf("Já saiu hoje"));
    expect(h).toContain("Episódios 3 a 6");
  });
  it("traz os outros dias no HTML, escondidos", () => {
    expect(h).toContain('href="/animes/5"');
    expect(h.match(/<div hidden=""/g)).toHaveLength(1);
  });
  it("no fim do dia não há faixa", () => {
    const fim = html(<Semana dias={dias} agora={Date.parse("2026-12-26T02:59:00Z")} />);
    expect(fim).not.toContain("Próximo episódio");
    expect(fim).not.toContain("Ainda hoje");
  });
});

describe("ficha", () => {
  it("conta os dias, e no dia mostra a hora", () => {
    expect(html(<ProximoEpisodio ep={1181} em="2027-01-03T14:16:00.000Z" agora={AGORA} />)).toMatch(/>9<.*>dias<.*Episódio 1181.*Domingo, 3 de janeiro, às 11:16/s);
    expect(html(<ProximoEpisodio ep={2} em="2026-12-26T14:00:00.000Z" agora={AGORA} />)).toMatch(/>1<.*>dia</s);
    expect(html(<ProximoEpisodio ep={2} em="2026-12-26T02:30:00.000Z" agora={AGORA} />)).toMatch(/>23:30<.*>hoje</s);
  });
  it("só recolhe sinopse longa, com o texto inteiro no HTML", () => {
    const longo = `${"palavra ".repeat(80)}fim.`;
    expect(html(<Sinopse texto={longo} lang="pt" />)).toMatch(/fim\..*Ler tudo/s);
    expect(html(<Sinopse texto="Curta." lang="pt" />)).not.toContain("Ler tudo");
  });
});
