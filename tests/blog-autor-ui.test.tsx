// Os componentes do editor e do "Meu blog" renderizam no servidor sem erro (rascunho novo, post publicado, lista com post escondido).
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { EditorBlog } from "~/components/blog/autor/EditorBlog";
import { MeuBlog } from "~/components/blog/autor/MeuBlog";
import type { PostDoAutor, PostEditavel } from "~/server/blog/autoria.server";

const render = (el: React.ReactElement) => renderToString(<StaticRouter location="/blog/editor">{el}</StaticRouter>).replace(/<!-- -->/g, "");

const post: PostEditavel = {
  id: "11111111-0000-4000-8000-000000000001", titulo: "Um título bom para o post", resumo: "Resumo", html: "<h2>Meio</h2><p>texto</p>", categoria: "opiniao", tags: ["Shonen"],
  capaUrl: "/media/blog/a.webp", status: "published", version: 3, slug: "um-titulo-bom", publishedAt: "2026-12-01T10:00:00.000Z", editedAt: null, hiddenAt: null, hiddenReason: null, updatedAt: "2026-12-01T10:00:00.000Z",
};

describe("EditorBlog", () => {
  it("rascunho novo: botão Publicar, checklist e categorias", () => {
    const h = render(<EditorBlog username="ana" acao="/blog/acao" imagemUrl="/blog/imagem" voltarHref="/blog/dashboard" editorHref="/blog/editor" inicial={null} />);
    expect(h).toContain("Publicar");
    expect(h).toContain("Para publicar");
    expect(h).toContain("Adicionar capa");
    for (const c of ["Opinião", "Análise", "Fanfic e criação"]) expect(h).toContain(c);
    expect(h).not.toContain("Endereço"); // o cartão de endereço só existe com o post salvo
  });
  it("post publicado: Salvar alterações, endereço e ações", () => {
    const h = render(<EditorBlog username="ana" acao="/blog/acao" imagemUrl="/blog/imagem" voltarHref="/blog/dashboard" editorHref="/blog/editor" inicial={post} />);
    expect(h).toContain("Salvar alterações");
    expect(h).toContain("/blog/ana/um-titulo-bom");
    expect(h).toContain("Voltar para rascunho");
    expect(h).toContain("Apagar post");
    expect(h).toContain("Shonen");
    expect(h).toContain("Endereço");
  });
});

describe("MeuBlog", () => {
  const p = (extra: Partial<PostDoAutor> = {}): PostDoAutor => ({
    id: "22222222-0000-4000-8000-000000000001", titulo: "Meu post", slug: "meu-post", capaUrl: null, status: "published", publishedAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z",
    hiddenAt: null, hiddenReason: null, leituras: 1200, curtidas: 7, comentarios: 2, promovido: false, version: 1, ...extra,
  });
  const base = { username: "ana", baseHref: "/blog/dashboard", editorHref: "/blog/editor", acao: "/blog/acao", agora: "2026-12-03T10:00:00.000Z" };
  it("lista com números, Editar e Ver", () => {
    const h = render(<MeuBlog {...base} numeros={{ publicados: 1, rascunhos: 2, escondidos: 0, leituras: 1200, curtidas: 7, seguidores: 3, publicadosHoje: 0 }} aba="publicados" posts={[p()]} />);
    expect(h).toContain("Meu blog");
    expect(h).toContain("Escrever post");
    expect(h).toContain("Meu post");
    expect(h).toContain("/blog/editor?id=22222222-0000-4000-8000-000000000001");
    expect(h).toContain("/blog/ana/meu-post");
    expect(h).not.toContain("Escondidos");
  });
  it("post escondido mostra o motivo e a aba Escondidos", () => {
    const h = render(<MeuBlog {...base} numeros={{ publicados: 0, rascunhos: 0, escondidos: 1, leituras: 0, curtidas: 0, seguidores: 0, publicadosHoje: 0 }} aba="escondidos" posts={[p({ hiddenAt: "2026-12-02T10:00:00.000Z", hiddenReason: "Spam" })]} />);
    expect(h).toContain("Escondidos");
    expect(h).toContain("Escondido pela equipe: Spam");
  });
  it("lista vazia convida a escrever", () => {
    const h = render(<MeuBlog {...base} numeros={{ publicados: 0, rascunhos: 0, escondidos: 0, leituras: 0, curtidas: 0, seguidores: 0, publicadosHoje: 0 }} aba="publicados" posts={[]} />);
    expect(h).toContain("Escrever o primeiro post");
  });
});

describe("ações de quem escreve", () => {
  it("vão para uma rota sem página, que responde JSON (rota com componente responde o HTML da tela)", async () => {
    const rota = await import("~/routes/blog-acao");
    expect(rota).toHaveProperty("action");
    expect(rota).not.toHaveProperty("default");
    for (const r of [await import("~/routes/blog-editor"), await import("~/routes/blog-dashboard")]) expect(r).not.toHaveProperty("action");
  });
});
