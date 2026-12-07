// A seção de comentários renderiza no servidor (HTML público, igual para todos): sistema fechado = faixa "fechados", sistema aberto =
// "Entre para comentar"; nenhum dado de quem está logado entra no HTML.
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { Comentarios, type ListaComAgo } from "~/components/comentarios/Comentarios";

async function render(el: React.ReactElement, sistemas: string[]) {
  const handler = createStaticHandler([{ id: "root", path: "/", loader: () => ({ sistemas }), Component: () => el }]);
  const ctx = await handler.query(new Request("https://animeprofile.com.br/"));
  if (ctx instanceof Response) throw new Error("redirecionou");
  return renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, ctx)} context={ctx} />);
}

const autor = { nome: "Ana", username: "ana", avatar: null, nivel: 7, link: "/u/ana" };
const base = { parentId: null, editado: false, curtidas: 0, estado: "ok" as const, ago: "há 2 h" };
const lista: ListaComAgo = {
  total: 3,
  raizes: [
    { ...base, id: "r1", texto: "Que arco final!", criadoEm: "2026-12-01T10:00:00.000Z", curtidas: 4, autor, respostas: [{ ...base, id: "r1a", parentId: "r1", texto: "Também acho.", criadoEm: "2026-12-01T11:00:00.000Z", autor: { ...autor, nome: "Bia", username: "bia", link: null, nivel: null } }] },
    { ...base, id: "r2", texto: "", criadoEm: "2026-12-01T09:00:00.000Z", estado: "apagado", autor: null, respostas: [{ ...base, id: "r2a", parentId: "r2", texto: "Resposta ao apagado", criadoEm: "2026-12-01T09:30:00.000Z", autor }] },
  ],
};

describe("Comentarios (HTML do servidor)", () => {
  it("sistema desligado: só leitura e aviso de fechado, sem formulário", async () => {
    const html = await render(<Comentarios lista={lista} postId="p1" url="/noticias/x" />, []);
    expect(html).toContain("Os comentários estão fechados por enquanto.");
    expect(html).toContain("Os comentários abaixo vieram do site anterior.");
    expect(html).toContain("3 comentários");
    expect(html.replace(/<!-- -->/g, "")).toContain("Nv. 7");
    expect(html).toContain('href="/u/ana"');
    expect(html).toContain("Comentário apagado");
    expect(html).not.toContain("<textarea");
  });
  it("sistema aberto a todos: convite para entrar, igual para todo visitante, e sem textarea", async () => {
    const html = await render(<Comentarios lista={lista} postId="p1" url="/noticias/x" />, ["comentarios", "perfil"]);
    expect(html).toContain("Entre para comentar");
    expect(html).toContain("/login?redirect=%2Fnoticias%2Fx");
    expect(html).not.toContain("<textarea");
    expect(html).not.toContain("fechados por enquanto");
  });
  it("sem comentários e aberto: convida a ser o primeiro", async () => {
    const html = await render(<Comentarios lista={{ total: 0, raizes: [] }} postId="p1" url="/noticias/x" />, ["comentarios"]);
    expect(html).toContain("Ninguém comentou ainda. Seja o primeiro!");
  });
});
