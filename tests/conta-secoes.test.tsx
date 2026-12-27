// Editar perfil: uma seção aberta por vez (as fechadas continuam no HTML, para o formulário mandar tudo) e a troca de lugar dos animes.
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { Smile } from "lucide-react";
import { describe, expect, it } from "vitest";
import { SecoesConta } from "~/components/conta/SecoesConta";
import { levarPara, TopAnimes } from "~/components/conta/TopAnimes";

async function render(el: React.ReactElement) {
  const handler = createStaticHandler([{ id: "root", path: "/", Component: () => el }]);
  const ctx = await handler.query(new Request("https://animeprofile.com.br/"));
  if (ctx instanceof Response) throw new Error("redirecionou");
  return renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, ctx)} context={ctx} />).replace(/<!-- -->/g, "");
}

describe("editar perfil", () => {
  it("leva um anime para outro lugar sem perder nenhum", () => {
    expect(levarPara([1, 2, 3, 4], 3, 0)).toEqual([4, 1, 2, 3]);
    expect(levarPara([1, 2, 3, 4], 0, 2)).toEqual([2, 3, 1, 4]);
  });
  it("mantém no HTML os campos das seções fechadas", async () => {
    const itens = ["a", "b"].map((id) => ({ id, titulo: `Seção ${id}`, resumo: "resumo", icone: Smile, conteudo: <input name={`campo-${id}`} /> }));
    const html = await render(<SecoesConta rotulo="Teste" itens={itens} inicial="b" />);
    expect(html).toContain('name="campo-a"');
    expect(html).toContain('name="campo-b"');
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
  });
  it("mostra os cinco lugares do Top 5, mesmo vazios", async () => {
    const html = await render(<TopAnimes lista={[{ id: 1, titulo: "Frieren", capa: null }]} onChange={() => {}} />);
    expect(html).toContain("1º: Frieren");
    expect(html).toContain("Escolher o 5º do Top 5");
  });
});
