// A tela /ranking renderiza no servidor: pódio, lista, sua linha fora do Top 100, visitante e ranking vazio.
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { RankingTela } from "~/components/ranking/RankingTela";

async function render(el: React.ReactElement) {
  const handler = createStaticHandler([{ id: "root", path: "/", loader: () => ({ sistemas: ["perfil"] }), Component: () => el }]);
  const ctx = await handler.query(new Request("https://animeprofile.com.br/"));
  if (ctx instanceof Response) throw new Error("redirecionou");
  return renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, ctx)} context={ctx} />).replace(/<!-- -->/g, "");
}

const linhas = ["ana", "bia", "caio", "duda", "eva"].map((u, i) => ({ username: u, nome: u.toUpperCase(), avatar: null, nivel: 5 - i, valor: 500 - i * 100, posicao: i + 1, voce: false }));
const f = { metrica: "xp" as const, periodo: "semana" as const, escopo: "todos" as const };

describe("RankingTela", () => {
  it("logado fora do Top: pódio, lista, falta e a sua linha", async () => {
    const html = await render(<RankingTela viradaSemana="2026-12-28T15:00:00.000Z" f={f} linhas={linhas} total={120} visuais={{}} logado seguirAberto eu={{ posicao: 101, valor: 40, total: 120, acima: { username: "zeca", nome: "Zeca", valor: 45 }, corteTop: 50 }} />);
    expect(html).toContain("Pódio");
    expect(html).toContain("Mais XP na semana");
    expect(html).toContain("120 pessoas");
    expect(html).toContain("DUDA");
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("101º");
    expect(html).toContain("Quem reina no topo");
    expect(html.replace(/<[^>]+>/g, "")).toContain("6 XP para passar @zeca");
    expect(html).toContain("Faltam 11 para entrar no Top 100");
    expect(html).toContain("Quem eu sigo");
  });
  it("visitante: convite e sem filtro de quem sigo; vazio na semana", async () => {
    const html = await render(<RankingTela viradaSemana="2026-12-28T15:00:00.000Z" f={f} linhas={[]} total={0} visuais={{}} logado={false} seguirAberto={false} eu={null} />);
    expect(html).toContain("Quer aparecer aqui?");
    expect(html).toContain("A semana acabou de começar");
    expect(html.match(/Vago/g)).toHaveLength(3);
    expect(html).not.toContain("Quem eu sigo");
  });
  it("colecionador esconde o período", async () => {
    const html = await render(<RankingTela viradaSemana="2026-12-28T15:00:00.000Z" f={{ metrica: "colecao", periodo: "geral", escopo: "todos" }} linhas={linhas.slice(0, 2)} total={2} visuais={{}} logado seguirAberto={false} eu={{ posicao: 1, valor: 500, total: 2, acima: null, corteTop: null }} />);
    expect(html).not.toContain(">Mês<");
    expect(html).toContain("Você lidera!");
    expect(html).toContain("de poder");
  });
  it("empate: os dois ficam no mesmo degrau", async () => {
    const emp = linhas.slice(0, 3).map((l, i) => ({ ...l, posicao: i === 2 ? 3 : 1 }));
    const html = await render(<RankingTela viradaSemana="2026-12-28T15:00:00.000Z" f={f} linhas={emp} total={3} visuais={{}} logado seguirAberto={false} eu={null} />);
    expect(html.match(/podio-degrau--1/g)).toHaveLength(2);
    expect(html).toContain("Você ainda não pontuou nesta semana");
  });
});
