// Tela da Otaku TV: sala com as ações certas, fila, cartões e lista de músicas.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AbasTv, fromTheme, fromVideo, GradeVideos, ListaMusicas, Palco, UpNext } from "~/components/otaku-tv";

const html = (el: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{el}</MemoryRouter>);
const video = (id: string, extra = {}) => fromVideo({ id, title: `Vídeo ${id}`, subtitle: "Notícia", badge: "Notícia", date: "2025-03-10T15:00:00.000Z", excerpt: null, postUrl: `/noticias/${id}`, animeId: null, animeUrl: null, ...extra });
const nada = () => {};

describe("Otaku TV: tela", () => {
  it("matéria leva à matéria e mostra a data; trailer leva ao anime com gêneros e streaming", () => {
    const m = html(<Palco item={video("AAAAAAAAAAA")} playing={false} onPlay={nada} shareUrl="https://x/y" fila={null} />);
    expect(m).toContain("Ler a matéria");
    expect(m).toContain("10 de março de 2025");
    expect(m).toContain('aria-label="Compartilhar"');
    expect(m).not.toContain("<iframe");
    const t = html(<Palco item={video("BBBBBBBBBBB", { date: null, subtitle: "Ação, Drama", postUrl: null, animeUrl: "/animes/1", streamers: ["netflix"] })} playing onPlay={nada} shareUrl={null} fila={null} />);
    expect(t).toContain("Ver o anime");
    expect(t).toContain("Ação, Drama");
    expect(t).toContain("Netflix");
    expect(t).toContain("youtube-nocookie.com/embed/BBBBBBBBBBB");
  });

  it("a grade marca só o vídeo que está no player e cada cartão tem o seu link", () => {
    const g = html(<GradeVideos items={[video("AAAAAAAAAAA"), video("BBBBBBBBBBB")]} hrefFor={(i) => `/otaku-tv?v=${i.src}`} onPick={nada} activeKey="yt:BBBBBBBBBBB" />);
    expect(g.match(/aria-current="true"/g)).toHaveLength(1);
    expect(g).toContain('href="/otaku-tv?v=AAAAAAAAAAA"');
  });

  it("música: nome, anime e tipo separados; fila vazia não aparece; aba aberta marcada", () => {
    const i = fromTheme({ key: "th:1:1", src: "a.webm", song: "Yuusha", anime: "Sousou no Frieren", subtitle: "Abertura 1", thumb: "", type: "OP", anilistId: 154587 });
    expect(i.linha).toBe("Sousou no Frieren, abertura 1");
    const l = html(<ListaMusicas items={[i]} onPick={nada} activeKey={null} />);
    for (const t of ["Yuusha", "Sousou no Frieren", "Abertura 1"]) expect(l).toContain(t);
    expect(html(<UpNext items={[]} hrefFor={null} onPick={nada} />)).toBe("");
    expect(html(<AbasTv atual="trailers" />)).toMatch(/aria-current="page"[^>]*href="\/otaku-tv\?tab=trailers"|href="\/otaku-tv\?tab=trailers"[^>]*aria-current="page"|aria-current="page"[^>]*>.*Trailers/);
  });
});
