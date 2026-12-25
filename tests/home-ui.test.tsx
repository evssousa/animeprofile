// Peças da home: qual episódio ganha destaque, o convite conforme o que está aberto e o selo das matérias pagas.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Destaque, Noticias } from "~/components/home/Materias";
import { NoAr, proximoNoAr } from "~/components/home/NoAr";
import { Convite } from "~/components/home/SeuDia";
import type { AiringItem } from "~/server/anime/anime.server";
import type { PostCard } from "~/server/content/posts.server";

const html = (el: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);
const ep = (id: number, hora: string) => ({ anime: { id, title: `Anime ${id}`, url: `/animes/${id}`, cover: null, color: null }, episode: 3, airingAt: `2026-12-25T${hora}:00.000Z` }) as unknown as AiringItem;
const dia = [ep(1, "10:00"), ep(2, "15:00"), ep(3, "20:00")];
const em = (hora: string) => Date.parse(`2026-12-25T${hora}:00.000Z`);
const post = (id: string, patrocinador: string | null = null) => ({ id, type: "news", slug: id, url: `/noticias/${id}`, title: `Matéria ${id}`, excerpt: "Resumo", image: "/media/x.webp", imageWidth: 1200, publishedAt: "2026-12-25T12:00:00.000Z", readingMinutes: 2, category: { name: "Games", slug: "games" }, author: null, patrocinador }) as PostCard;

describe("no ar hoje", () => {
  it("destaca o próximo, segura o que está passando e não destaca nada no fim do dia", () => {
    expect(proximoNoAr(dia, em("09:00"))).toBe(0);
    expect(proximoNoAr(dia, em("10:20"))).toBe(0);
    expect(proximoNoAr(dia, em("10:24"))).toBe(1);
    expect(proximoNoAr(dia, em("23:00"))).toBe(-1);
  });
  it("mostra o tempo que falta e o que já saiu", () => {
    const h = html(<NoAr itens={dia} agora={em("14:25")} />);
    expect(h).toContain("Em 35 min");
    expect(h.match(/Já saiu/g)).toHaveLength(1);
    expect(html(<NoAr itens={dia} agora={em("15:05")} />)).toContain("Passando agora");
    expect(html(<NoAr itens={dia} agora={em("23:00")} />).match(/Já saiu/g)).toHaveLength(3);
  });
});

describe("convite", () => {
  it("só promete o pacote grátis com cadastro e figurinhas abertos", () => {
    expect(html(<Convite cadastro figurinhas />)).toContain("é grátis");
    expect(html(<Convite cadastro figurinhas={false} />)).not.toContain("pacote");
    const fechado = html(<Convite cadastro={false} figurinhas />);
    expect(fechado).not.toContain("/cadastro");
    expect(fechado).toContain("/login");
  });
});

describe("matéria paga", () => {
  it("leva o selo e o nome de quem pagou, e nunca é o h1", () => {
    const h = html(<Destaque posts={[post("a", "Loja X"), post("b")]} />);
    expect(h).toContain("Publicidade");
    expect(h).toContain("Conteúdo pago por Loja X");
    expect(h.match(/<h1[^>]*>([^<]*)/)?.[1]).not.toContain("Matéria a");
    const lista = html(<Noticias posts={[post("a"), post("b", "Loja X")]} lidos={[post("c", "Loja Y")]} lidosTitulo="Mais lidos" tags={[]} />);
    expect(lista.match(/Publicidade/g)).toHaveLength(2);
  });
});
