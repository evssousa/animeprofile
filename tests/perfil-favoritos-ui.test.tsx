// Card de animes favoritos do perfil (como no site antigo): Top 5, "Outros favoritos" com prévia de 21 e os atalhos do dono.
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { AnimesFavoritos } from "~/components/perfil/SecoesPerfil";

async function render(el: React.ReactElement) {
  const handler = createStaticHandler([{ id: "root", path: "/", Component: () => el }]);
  const ctx = await handler.query(new Request("https://animeprofile.com.br/"));
  if (ctx instanceof Response) throw new Error("redirecionou");
  return renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, ctx)} context={ctx} />).replace(/<!-- -->/g, "");
}

const anime = (id: number, posicao: number | null) => ({ id, titulo: `Anime ${id}`, capa: null, posicao, link: `/animes/${id}` });

describe("AnimesFavoritos", () => {
  it("visitante: Top 5, outros com prévia de 21 e o Ver todos", async () => {
    const lista = [...[1, 2, 3, 4, 5, 6].map((i) => anime(i, i)), ...Array.from({ length: 24 }, (_, i) => anime(100 + i, null))];
    const html = await render(<AnimesFavoritos animes={lista} nome="Ana" />);
    expect(html).toContain("Top 5 de Ana");
    expect(html).toContain("Outros favoritos");
    expect(html).toContain("Ver todos (25)");
    expect(html).toContain("Anime 6");
    expect(html).not.toContain("Anime 123"); // passa da prévia
    expect(html).not.toContain("Editar Top 5");
  });
  it("sem Top 5 mostra só a grade com o título de favoritos", async () => {
    const html = await render(<AnimesFavoritos animes={[anime(1, null), anime(2, null)]} nome="Ana" />);
    expect(html).toContain("Animes favoritos de Ana");
    expect(html).not.toContain("Outros favoritos");
  });
  it("vazio: some para o visitante e convida o dono", async () => {
    expect(await render(<AnimesFavoritos animes={[]} nome="Ana" />)).not.toContain("favoritos");
    const html = await render(<AnimesFavoritos animes={[]} nome="Ana" dono />);
    expect(html).toContain("Favorite alguns animes");
  });
  it("dono vê Gerenciar (com o sistema) e Editar Top 5", async () => {
    const html = await render(<AnimesFavoritos animes={[anime(1, 1)]} nome="Ana" dono gerenciar />);
    expect(html).toContain("Meu Top 5");
    expect(html).toContain('href="/animes/favoritos"');
    expect(html).toContain('href="/configuracoes#top-animes"');
  });
});
