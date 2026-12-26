// Animes no perfil: Top 5, "Outros favoritos" com prévia de 8 e os atalhos do dono.
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { Favoritos, separarAnimes, Top5 } from "~/components/perfil/SecoesPerfil";

async function render(el: React.ReactElement) {
  const handler = createStaticHandler([{ id: "root", path: "/", Component: () => el }]);
  const ctx = await handler.query(new Request("https://animeprofile.com.br/"));
  if (ctx instanceof Response) throw new Error("redirecionou");
  return renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, ctx)} context={ctx} />).replace(/<!-- -->/g, "");
}

const anime = (id: number, posicao: number | null) => ({ id, titulo: `Anime ${id}`, capa: null, posicao, link: `/animes/${id}` });

describe("animes do perfil", () => {
  it("separa o Top 5 (só os fixados, até 5) dos outros", () => {
    const { top, outros } = separarAnimes([...[1, 2, 3, 4, 5, 6].map((i) => anime(i, i)), anime(100, null)]);
    expect(top.map((a) => a.id)).toEqual([1, 2, 3, 4, 5]);
    expect(outros.map((a) => a.id)).toEqual([6, 100]);
  });
  it("Top 5: visitante vê só o que existe; o dono vê os lugares vazios e o Editar", async () => {
    const visitante = await render(<Top5 top={[anime(1, 1), anime(2, 2)]} />);
    expect(visitante).toContain('href="/animes/2"');
    expect(visitante).not.toContain("/configuracoes");
    const dono = await render(<Top5 top={[anime(1, 1)]} dono />);
    expect(dono).toContain("Escolher o 5º do Top 5");
    expect(dono).toContain("Editar");
  });
  it("outros favoritos: prévia de 8, o total no botão e Gerenciar só para o dono", async () => {
    const lista = Array.from({ length: 25 }, (_, i) => anime(100 + i, null));
    const html = await render(<Favoritos animes={lista} />);
    expect(html).toContain("Ver os 25");
    expect(html).toContain("Anime 107");
    expect(html).not.toContain("Anime 108");
    expect(html).not.toContain("Gerenciar");
    expect(await render(<Favoritos animes={lista} dono gerenciar />)).toContain('href="/animes/favoritos"');
    expect(await render(<Favoritos animes={[]} />)).not.toContain("favoritos");
  });
});
