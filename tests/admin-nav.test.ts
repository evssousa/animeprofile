import { describe, expect, it } from "vitest";
import { ADMIN_NAV, adminAtivo, adminBottomNav, adminItem, adminNavVisivel, formatarContador, semBarra, separarEmConstrucao } from "~/lib/admin-nav";

const todos = ADMIN_NAV.flatMap((g) => g.items);

describe("barra lateral do painel", () => {
  it("tem os grupos do antigo, endereços únicos em /admin e Painel, Métricas, Posts, Notícias IA, Artigos com IA, Quizzes, Quarto otaku, Molduras, Blog dos usuários, Comentários, Categorias e tags, Denúncias, Importação, Usuários, Segurança, Agendamentos e E-mails prontos", () => {
    expect(ADMIN_NAV.map((g) => g.label)).toEqual(["Visão geral", "Conteúdo", "Redes sociais", "Comunidade", "Economia", "Sistema"]);
    expect(new Set(todos.map((i) => i.href)).size).toBe(todos.length);
    expect(todos.every((i) => i.href === "/admin" || i.href.startsWith("/admin/"))).toBe(true);
    expect(todos.filter((i) => i.pronto).map((i) => i.label)).toEqual(["Painel", "Métricas", "Posts", "Notícias IA", "Artigos com IA", "Quizzes", "Categorias e tags", "Instagram", "Vídeos", "Divulgação", "Usuários", "Denúncias", "Comentários", "Mensagens", "Feed", "Blog dos usuários", "Quarto otaku", "Figurinhas", "Níveis", "Missões", "Custos", "Molduras", "Emblemas", "Receita", "Publicidade", "Sistemas", "Segurança", "E-mails", "Agendamentos", "Importação"]);
    expect(todos).toHaveLength(30);
  });

  it("não tem WhatsApp, e os nomes são Níveis e Custos", () => {
    const nomes = todos.map((i) => i.label);
    expect(nomes).not.toContain("WhatsApp");
    expect(nomes).toContain("Níveis");
    expect(nomes).toContain("Custos");
    expect(nomes).not.toContain("Níveis e recompensas");
    expect(nomes).not.toContain("Custos e recompensas");
  });

  it("admin vê tudo; moderador, só Painel e Denúncias; autor, só Posts", () => {
    expect(adminNavVisivel(["admin"]).flatMap((g) => g.items)).toHaveLength(30);
    const nomes = (p: string[]) => adminNavVisivel(p).flatMap((g) => g.items.map((i) => i.label));
    expect(nomes(["moderator"])).toEqual(["Painel", "Denúncias"]);
    expect(nomes(["author"])).toEqual(["Posts"]);
    expect(nomes([])).toEqual([]);
  });

  it("item ativo: /admin só exato; os outros também em sub-rotas", () => {
    const painel = adminItem("/admin")!;
    expect(adminAtivo("/admin", painel)).toBe(true);
    expect(adminAtivo("/admin/posts", painel)).toBe(false);
    expect(adminAtivo("/admin/posts/novo", adminItem("/admin/posts")!)).toBe(true);
    expect(adminItem("/admin/inexistente")).toBeNull();
  });
});

describe("seção em construção e contadores", () => {
  it("separa os itens que ainda não existem e o grupo Economia só mostra o que já existe", () => {
    const { prontos, construcao } = separarEmConstrucao(adminNavVisivel(["admin"]));
    expect(construcao.map((i) => i.label)).toEqual([]);
    expect(prontos.find((g) => g.label === "Economia")?.items.map((i) => i.label)).toEqual(["Figurinhas", "Níveis", "Missões", "Custos", "Molduras", "Emblemas", "Receita", "Publicidade"]);
  });
  it("formata o contador (99+ acima de 99)", () => {
    expect(formatarContador(7)).toBe("7");
    expect(formatarContador(100)).toBe("99+");
  });
});

describe("barra de baixo do painel no celular", () => {
  const admin = adminNavVisivel(["admin"]);
  it("tem 4 itens, todos existem (pronto) e começam por Painel e Posts", () => {
    const b = adminBottomNav(admin);
    expect(b).toHaveLength(4);
    expect(b.every((i) => i.pronto)).toBe(true);
    expect(b.slice(0, 3).map((i) => i.label)).toEqual(["Painel", "Posts", "Notícias IA"]);
  });
  it("quem não vê um item recebe o próximo da lista", () => {
    const autor = adminBottomNav(adminNavVisivel(["author"]));
    expect(autor.map((i) => i.label)).toEqual(["Posts"]); // autor só vê Posts e Mídias (Mídias ainda não está pronta)
  });
  it("some nos editores e continua nas listas", () => {
    for (const p of ["/admin/posts/123", "/admin/posts/novo", "/admin/quizzes/abc", "/admin/quizzes/novo", "/admin/quarto/12", "/admin/quarto/novo", "/admin/users/9/blog/editor"]) expect(semBarra(p), p).toBe(true);
    for (const p of ["/admin", "/admin/posts", "/admin/quizzes", "/admin/quarto", "/admin/quarto/modelos", "/admin/users", "/admin/users/9/blog", "/admin/blog"]) expect(semBarra(p), p).toBe(false);
  });
});
