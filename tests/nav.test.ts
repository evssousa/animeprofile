// Menu: item ativo, itens únicos e os que dependem de conta apontam para páginas "em breve".
import { describe, expect, it } from "vitest";
import { BOTTOM_NAV, HEADER_LINKS, MENU_ATALHOS, NAV, isActive } from "~/lib/nav";
import { podeVer } from "~/lib/papeis";

const ACCOUNT_PENDING = ["/missoes", "/ranking", "/login"];

describe("nav", () => {
  it("isActive", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/noticias/x", "/")).toBe(false);
    expect(isActive("/noticias/x", "/noticias")).toBe(true);
    expect(isActive("/artigos/x", "/noticias", ["/artigos"])).toBe(true);
    expect(isActive("/artigos/x", "/noticias")).toBe(false);
    expect(isActive("/quizz", "/quiz")).toBe(false);
  });
  it("todo endereço do menu é único e os 'em breve' são páginas de contas", () => {
    const all = NAV.flatMap((g) => g.items);
    expect(new Set(all.map((i) => i.to)).size).toBe(all.length);
    for (const i of all.filter((x) => x.soon)) expect(ACCOUNT_PENDING).toContain(i.to);
    expect(HEADER_LINKS.every((l) => l.to.startsWith("/"))).toBe(true);
  });
});

describe("menus só para quem está logado", () => {
  const publicos = NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.auth) })).filter((g) => g.items.length > 0);

  it("visitante também vê Coleção e Recompensas (decisão de 2026-12-24); o Feed é público e só a Equipe é de logado", () => {
    expect(publicos.map((g) => g.label)).toEqual(["Descobrir", "Comunidade", "Coleção", "Recompensas"]);
    expect(publicos[1].items.map((i) => i.label)).toEqual(["Feed", "Blog", "Pessoas"]);
    const logado = NAV.flatMap((g) => g.items).filter((i) => i.auth);
    expect(logado.map((i) => i.label)).toContain("Administração");
    expect(logado.map((i) => i.label)).not.toContain("Blog");
    for (const aberto of ["Feed", "Missões", "Ranking", "Figurinhas", "Quarto Otaku"]) expect(logado.map((i) => i.label)).not.toContain(aberto);
  });

  it("o grupo Equipe é o último e só para admin ou moderador", () => {
    expect(NAV.at(-1)?.label).toBe("Equipe");
    const adm = NAV.at(-1)!.items[0];
    expect(adm.to).toBe("/admin");
    expect(podeVer(adm.papeis, ["admin"])).toBe(true);
    expect(podeVer(adm.papeis, ["moderator"])).toBe(true);
    expect(podeVer(adm.papeis, ["author"])).toBe(false);
    expect(podeVer(adm.papeis, [])).toBe(false);
  });

  it("podeVer: sem papéis no item vale para qualquer logado; admin vê tudo", () => {
    expect(podeVer(undefined, [])).toBe(true);
    expect(podeVer(["author"], ["admin"])).toBe(true);
    expect(podeVer(["author"], ["moderator"])).toBe(false);
  });
});

describe("menu do usuário", () => {
  it("em blocos, com Reportar um problema em /contato e Administração só para a equipe", async () => {
    const { USER_MENU_ITENS } = await import("~/lib/nav");
    const todos = USER_MENU_ITENS;
    expect(todos.map((i) => i.label)).toEqual([
      "Administração", "Criar publicação", "Meu perfil", "Mensagens", "Meu avatar", "Meu blog", "Salvos", "Editar perfil", "Privacidade e dados",
      "Notificações", "Loja", "Premium", "Pagamentos", "Indicações", "Reportar um problema",
    ]);
    expect(todos.find((i) => i.label === "Reportar um problema")?.to).toBe("/contato");
    expect(todos.every((i) => i.to.startsWith("/"))).toBe(true);
    const visiveis = (papeis: string[]) => USER_MENU_ITENS.filter((i) => podeVer(i.papeis, papeis)).map((i) => i.label);
    expect(visiveis(["admin"])).toContain("Administração");
    expect(visiveis([])).not.toContain("Administração");
    expect(visiveis([])).not.toContain("Criar publicação");
    expect(visiveis(["author"])).toContain("Criar publicação");
    expect(visiveis(["author"])).not.toContain("Administração");
  });
  it("todo bloco com mais de um item tem título, exceto o da equipe", async () => {
    const { USER_MENU } = await import("~/lib/nav");
    for (const b of USER_MENU.slice(1)) if (b.itens.length > 1) expect(b.titulo).toBeTruthy();
  });
});

describe("gaveta do celular como central", () => {
  it("Otaku TV, Blog e Calendário são atalhos e nada se repete entre a barra de baixo e os atalhos", () => {
    const atalhos = MENU_ATALHOS.map((i) => i.to);
    for (const to of ["/otaku-tv", "/blog", "/animes/calendario"]) expect(atalhos).toContain(to);
    const baixo = BOTTOM_NAV.map((i) => i.to);
    expect(atalhos.filter((t) => baixo.includes(t))).toEqual([]);
    expect(new Set(atalhos).size).toBe(atalhos.length);
  });
});
