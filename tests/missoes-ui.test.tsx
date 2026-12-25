// A tela /missoes renderiza no servidor com os estados do plano: pronta, andamento, resgatada, bloqueada, legado, prévia sem sessão.
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { MissoesTela } from "~/components/missoes/MissoesTela";
import { contador, tempoRestante } from "~/components/missoes/textos";
import type { EstadoMissoes, MissaoVista } from "~/server/missoes/estado.server";

async function render(el: React.ReactElement, sistemas: string[] = ["perfil"]) {
  const handler = createStaticHandler([{ id: "root", path: "/", loader: () => ({ sistemas }), Component: () => el }]);
  const ctx = await handler.query(new Request("https://animeprofile.com.br/"));
  if (ctx instanceof Response) throw new Error("redirecionou");
  return renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, ctx)} context={ctx} />).replace(/<!-- -->/g, "");
}

const m = (o: Partial<MissaoVista>): MissaoVista => ({
  code: "d_checkin", titulo: "Faça o check-in do dia", descricao: "Resgate o check-in diário.", rota: "/check-in", evento: "check_in", icone: "CalendarCheck",
  periodo: "diaria", meta: 1, progresso: 0, coins: 10, xp: 10, estado: "andamento", ...o,
});
const estado = (o: Partial<EstadoMissoes> = {}): EstadoMissoes => ({
  diarias: [m({}), m({ code: "d_ler_2", titulo: "Leia 2 matérias", evento: "ler_materia", icone: "Newspaper", meta: 2, progresso: 1, coins: 25, xp: 20, rota: "/noticias" })],
  semanais: [m({ code: "s_x", periodo: "semanal", titulo: "Check-in em 5 dias", meta: 5, progresso: 2, coins: 90, xp: 60 })],
  unicas: [
    m({ code: "u_nivel_5", periodo: "unica", titulo: "Chegue ao nível 5", evento: "nivel", icone: "TrendingUp", meta: 5, progresso: 3, coins: 200, xp: 0 }),
    m({ code: "u_antiga", periodo: "unica", titulo: "Antiga", estado: "resgatada", legado: true, meta: 1, progresso: 1 }),
  ],
  viradaDia: "2026-12-11T15:00:00.000Z", viradaSemana: "2026-12-14T15:00:00.000Z", viradaHora: 12,
  bonus: { coins: 35, xp: 20, feitas: 0, total: 2, resgatado: false, disponivel: false },
  hoje: { ap: 25, xp: 20, tetoAp: 150, tetoXp: 120 }, semana: { ap: 0, tetoAp: 400 }, prontas: 0, antigoResgatadas: 3, ...o,
});

describe("textos", () => {
  it("contador e tempo restante", () => {
    expect(contador({ evento: "nivel", progresso: 3, meta: 5 })).toBe("Nível 3 de 5");
    expect(contador({ evento: "sequencia", progresso: 12, meta: 30 })).toBe("12 de 30 dias");
    expect(contador({ evento: "ler_materia", progresso: 1, meta: 2 })).toBe("1/2");
    expect(tempoRestante((2 * 24 + 4) * 3_600_000)).toBe("2 d 4 h");
    expect(tempoRestante((3 * 60 + 42) * 60_000)).toBe("3 h 42 min");
    expect(tempoRestante((12 * 60 + 5) * 1000)).toBe("12 min 05 s");
    expect(tempoRestante(-5)).toBe("0 min 00 s");
  });
});

describe("MissoesTela (HTML do servidor)", () => {
  it("com sessão: trilha do dia, abas, lista de hoje e o teto nas regras", async () => {
    const html = await render(<MissoesTela estado={estado()} previa={null} />);
    expect(html).toContain("Aceite o desafio.");
    expect(html).toContain("As de hoje mudam ao meio-dia");
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Complete as 2 de hoje e abra o baú");
    expect(html).toContain("Faltam 2 para ganhar mais 35 AP e 20 XP.");
    expect(html).toContain("0 de 2 missões de hoje feitas");
    for (const aba of ["Hoje", "Semana", "Conquistas"]) expect(html).toContain(aba);
    expect(html).toContain("Leia 2 matérias");
    expect(html).toContain("1/2");
    expect(html).toContain('href="/noticias"');
    expect(html).toContain("até 150 AP por dia e 400 AP por semana");
    expect(html).toContain("Hoje você já ganhou 25 AP");
    expect(html).not.toContain("Chegue ao nível 5"); // fica na aba Conquistas
    expect(html).not.toContain("Entre para fazer missões");
  });

  it("missão pronta: vem antes das outras, com o botão de pegar e o de pegar todas", async () => {
    const html = await render(<MissoesTela estado={estado({ diarias: [m({ code: "a", titulo: "Em andamento" }), m({ estado: "pronta", progresso: 1 }), m({ code: "d2", estado: "pronta", titulo: "Outra", progresso: 1 })], prontas: 2 })} previa={null} />);
    expect(html).toContain('aria-label="Resgatar Faça o check-in do dia: 10 AP e 10 XP"');
    expect(html).toContain("Pegar +10");
    expect(html).toContain("Pegar todas (2)");
    expect(html.indexOf("Outra")).toBeLessThan(html.indexOf("Em andamento"));
  });

  it("missão pronta que só paga XP mostra o XP no botão", async () => {
    const html = await render(<MissoesTela estado={estado({ diarias: [m({ estado: "pronta", progresso: 1, coins: 0, xp: 15 })], prontas: 1 })} previa={null} />);
    expect(html).toContain(">+15 XP</button>");
    expect(html).not.toContain("Pegar todas");
  });

  it("resgatada fica recolhida em concluídas; a do site antigo diz de onde veio", async () => {
    const html = await render(<MissoesTela estado={estado({ diarias: [m({ estado: "resgatada", progresso: 1, legado: true })] })} previa={null} />);
    expect(html).toContain("1 concluída");
    expect(html).toContain("Resgatada no site antigo");
    expect(html).toContain("Tudo feito por aqui!");
  });

  it("bônus disponível, recebido e bloqueada", async () => {
    const disp = await render(<MissoesTela estado={estado({ bonus: { coins: 35, xp: 20, feitas: 2, total: 2, resgatado: false, disponivel: true } })} previa={null} />);
    expect(disp).toContain("Abrir o baú: +35 AP");
    const rec = await render(<MissoesTela estado={estado({ bonus: { coins: 35, xp: 20, feitas: 2, total: 2, resgatado: true, disponivel: false } })} previa={null} />);
    expect(rec).toContain("Dia completo!");
    expect(rec).not.toContain("Abrir o baú");
    const bl = await render(<MissoesTela estado={estado({ diarias: [m({ estado: "bloqueada", bloqueio: "Teto de hoje atingido. Volta amanhã." })] })} previa={null} />);
    expect(bl).toContain("Teto de hoje atingido. Volta amanhã.");
    expect(bl).not.toContain("Pegar +");
  });

  it("próximo pacote: quanto falta, já dá para abrir e o grátis", async () => {
    const tela = (p: { ap: number; alvo: number; gratis: boolean }) => render(<MissoesTela estado={estado()} previa={null} pacote={p} />, ["perfil", "figurinhas"]);
    expect(await tela({ ap: 640, alvo: 1000, gratis: false })).toContain("Faltam 360 AP");
    expect(await tela({ ap: 1200, alvo: 1000, gratis: false })).toContain("Já dá para abrir!");
    expect(await tela({ ap: 0, alvo: 1000, gratis: true })).toContain("Seu primeiro pacote é grátis");
  });

  it("sem sessão: convite para entrar, missões em andamento e sem ação", async () => {
    const html = await render(<MissoesTela estado={null} previa={estado({ diarias: [m({})], prontas: 0, antigoResgatadas: 0 })} />);
    expect(html).toContain("Entre para fazer missões");
    expect(html).toContain("/login?redirect=%2Fmissoes");
    expect(html).toContain("Faça o check-in do dia");
    expect(html).not.toContain("Pegar +");
    expect(html).not.toContain('href="/check-in"');
    expect(html).not.toContain("Hoje você já ganhou");
  });

  it("sem sessão e login fechado: sem botão Entrar", async () => {
    const html = await render(<MissoesTela estado={null} previa={estado()} />, []);
    expect(html).toContain("Entre para fazer missões");
    expect(html).not.toContain("/login?redirect");
  });

  it("aba vazia mostra o texto de espera", async () => {
    const html = await render(<MissoesTela estado={estado({ diarias: [] })} previa={null} />);
    expect(html).toContain("Nenhuma missão para hoje");
  });
});
