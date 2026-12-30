// Matéria patrocinada com banco: envio do cliente vira rascunho, pagamento publica (imagens vão para o /media) e o
// vencimento arquiva. Não chama o Mercado Pago nem envia e-mail.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDB } from "mysql-memory-server";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { marcarLinksPatrocinados } from "~/lib/patrocinio";
import { abertosNaMateria, comentariosDoPedido, definirComentarios, travarComentarios } from "~/patrocinado/comentarios.server";
import { blocosParaHtml } from "~/patrocinado/blocos";
import { criarPedido, decidir, pedidoPorId, salvarEnvio, type Envio } from "~/patrocinado/pedidos.server";
import { textoDaSituacao } from "~/patrocinado/textos";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { despublicar, marcarPago, retirar } from "~/patrocinado/publicar.server";
import { excluirRascunhos } from "~/server/admin/posts.server";
import { getPost, listPosts } from "~/server/content/posts.server";
import { createPool, exec, query, setPool } from "~/server/db.server";

let server: Awaited<ReturnType<typeof createDB>>;
let media: string;
const mediaAntes = process.env.MEDIA_DIR;

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  media = await mkdtemp(join(tmpdir(), "patrocinado-"));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username, MEDIA_DIR: media });
});

afterAll(async () => {
  setPool(undefined);
  await server?.stop();
  if (mediaAntes === undefined) delete process.env.MEDIA_DIR;
  else process.env.MEDIA_DIR = mediaAntes;
  await rm(media, { recursive: true, force: true });
});

const envio = (arquivo: string): Envio => ({
  advertiser: "Loja Teste",
  contactEmail: "cliente@exemplo.com",
  pacote: "pequena",
  duracao: "6m",
  secao: "noticias",
  publishAt: null,
  titulo: "Loja Teste abre pré-venda de mangá",
  texto: `## Novidade\n\n${"A loja abre a pré-venda de um mangá inédito para colecionadores. ".repeat(20)}`,
  links: [{ url: "https://exemplo.com/pre-venda", label: "pré-venda" }],
  game: null,
  videoUrl: null,
  extras: [],
  imagens: [{ file: arquivo, w: 800, h: 450, credit: "Divulgação" }],
  rightsOk: true,
});

describe("texto do cliente em HTML", () => {
  it("escapa o que veio do cliente e aplica só a formatação prevista", () => {
    const html = blocosParaHtml([{ type: "p", text: '<script>x</script> **forte** *leve* [ir](https://a.com/x*y)' }]);
    expect(html).toBe('<p>&lt;script&gt;x&lt;/script&gt; <strong>forte</strong> <em>leve</em> <a href="https://a.com/x*y">ir</a></p>');
  });

  it("marca como patrocinado só o link que sai do site", () => {
    const interno = '<a href="/noticias">a</a> <a href="https://animeprofile.com.br/anuncie">b</a>';
    expect(marcarLinksPatrocinados(interno)).toBe(interno);
    expect(marcarLinksPatrocinados('<a href="https://a.com" rel="nofollow">c</a>')).toBe('<a href="https://a.com" rel="sponsored noopener noreferrer">c</a>');
    // Domínio que só começa igual não é nosso.
    expect(marcarLinksPatrocinados('<a href="https://animeprofile.com.br.golpe.com">d</a>')).toContain('rel="sponsored');
  });
});

describe("pedido patrocinado com banco", () => {
  it("a migration cria a categoria e os preços do animeprofile", async () => {
    // Tipo próprio: o robô de notícias só escolhe categorias 'news'.
    expect(await query("SELECT kind FROM categories WHERE slug = 'publicidade'")).toEqual([{ kind: "publi" }]);
    const precos = await carregarPrecos();
    expect(precos.pacotes.pequena).toBe(1990);
    expect(Object.values(precos.extrasAtivos)).not.toContain(true);
  });

  it("do envio ao vencimento", async () => {
    const { id } = await criarPedido({ contactEmail: "cliente@exemplo.com" });
    const arquivo = "abc123.webp";
    await mkdir(join(media, "_pedidos", String(id)), { recursive: true });
    await writeFile(join(media, "_pedidos", String(id), arquivo), await sharp({ create: { width: 800, height: 450, channels: 3, background: "#c2352b" } }).webp().toBuffer());

    expect(await salvarEnvio((await pedidoPorId(id))!, envio(arquivo))).toBe(true);
    const enviado = (await pedidoPorId(id))!;
    expect(enviado.postId).toMatch(/^[0-9a-f-]{36}$/);
    const [rascunho] = await query<{ status: string; post_type: string; origin: string; content_html: string; categorias: number }>(
      `SELECT status, post_type, origin, content_html,
         (SELECT COUNT(*) FROM post_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.post_id = posts.id AND c.slug = 'publicidade') AS categorias
       FROM posts WHERE id = ?`,
      [enviado.postId],
    );
    expect(rascunho).toMatchObject({ status: "draft", post_type: "news", origin: "publi" });
    expect(Number(rascunho.categorias)).toBe(1);
    expect(rascunho.content_html).toContain("publicidade de Loja Teste");

    await exec("UPDATE sponsored_orders SET status = 'aguardando_pagamento', price_cents = 1990 WHERE id = ?", [id]);
    expect(await marcarPago((await pedidoPorId(id))!, { id: "ORD1" } as never, 1990)).toBe("publicado");
    const [post] = await query<{ status: string; content_html: string; featured_image: string; image_width: number; sponsored_until: string | null }>(
      "SELECT status, content_html, featured_image, image_width, sponsored_until FROM posts WHERE id = ?",
      [enviado.postId],
    );
    expect(post.status).toBe("published");
    expect(post.featured_image).toMatch(/^\/media\/patrocinado\/[0-9a-f]{24}\.webp$/);
    expect(post.content_html).not.toContain("/admin/patrocinado/arquivo"); // a 1ª imagem é só a capa
    expect(Number(post.image_width)).toBe(800);
    expect(post.sponsored_until).not.toBeNull();
    expect((await pedidoPorId(id))!.status).toBe("no_ar");

    // Fora da home, das laterais e do RSS por padrão; nas listagens que pedem, aparece com o nome de quem pagou.
    const [{ slug }] = await query<{ slug: string }>("SELECT slug FROM posts WHERE id = ?", [enviado.postId]);
    expect((await listPosts({})).total).toBe(0);
    expect((await listPosts({ patrocinadas: "incluir" })).items).toMatchObject([{ slug, patrocinador: "Loja Teste" }]);
    expect((await getPost(slug))!.patrocinio).toEqual({ nome: "Loja Teste" });

    // Comentários: fechados por padrão; o anunciante abre, o painel trava.
    expect(await abertosNaMateria(enviado.postId!)).toBe(false);
    expect(await definirComentarios(id, "abertos", "cliente")).toBeNull();
    expect(await abertosNaMateria(enviado.postId!)).toBe(true);
    await travarComentarios(id, true);
    expect(await abertosNaMateria(enviado.postId!)).toBe(false);
    expect(await definirComentarios(id, "abertos", "cliente")).toContain("fechados pela equipe");
    await travarComentarios(id, false);
    expect(await comentariosDoPedido(id)).toMatchObject({ modo: "fechados", travado: false, total: 0 });

    // Despublicar esconde sem encerrar o pedido; republicar devolve no mesmo endereço.
    expect(await despublicar(id, true)).toBeNull();
    expect(await getPost(slug)).toBeNull();
    expect((await pedidoPorId(id))!.status).toBe("no_ar");
    expect(await despublicar(id, true)).toContain("já está fora");
    expect(await despublicar(id, false)).toBeNull();
    expect(await getPost(slug)).not.toBeNull();

    // Venceu e a varredura ainda não rodou: já some do site.
    await exec("UPDATE posts SET sponsored_until = UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE WHERE id = ?", [enviado.postId]);
    expect((await listPosts({ patrocinadas: "incluir" })).total).toBe(0);
    expect(await getPost(slug)).toBeNull();

    await retirar(id, "vencido");
    const [arquivado] = await query<{ status: string }>("SELECT status FROM posts WHERE id = ?", [enviado.postId]);
    expect(arquivado.status).toBe("archived");
    expect((await pedidoPorId(id))!.status).toBe("encerrado");
    expect(await despublicar(id, false)).toContain("pago ou no ar");
  });

  it("pedido recusado apaga o rascunho e a categoria dele", async () => {
    const { id } = await criarPedido({ contactEmail: "outro@exemplo.com" });
    await salvarEnvio((await pedidoPorId(id))!, { ...envio("x.webp"), titulo: "Outro anúncio para recusar", imagens: [] });
    const { postId } = (await pedidoPorId(id))!;
    // O rascunho do cliente não é apagado pelo "excluir rascunhos" do painel.
    expect(await excluirRascunhos([postId!])).toBe(0);
    // "Outro": exige o texto, e o que o dono escreveu chega ao cliente junto dos motivos da lista.
    expect(await decidir(id, "ajuste", { motivos: ["outro"], outro: "  ", nota: "", valorCentavos: null })).toContain("escreva");
    expect(await decidir(id, "ajuste", { motivos: ["titulo", "outro"], outro: "Troque a foto\n do elenco.", nota: "", valorCentavos: null })).toBeNull();
    const ajustado = (await pedidoPorId(id))!;
    expect(ajustado).toMatchObject({ status: "ajuste", decisionReasons: ["titulo", "outro:Troque a foto do elenco."] });
    expect(textoDaSituacao(ajustado, "https://x")).toContain("exagero; Troque a foto do elenco. ");
    expect(await decidir(id, "recusar", { motivos: ["fora"], nota: "", valorCentavos: null })).toBeNull();
    expect(await query("SELECT 1 FROM posts WHERE id = ?", [postId])).toHaveLength(0);
    expect(await query("SELECT 1 FROM post_categories WHERE post_id = ?", [postId])).toHaveLength(0);
  });
});
