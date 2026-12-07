import { type RouteConfig, index, route } from "@react-router/dev/routes";

// Os endereços seguem o site antigo (docs/enderecos.md). Os que saíram redirecionam em redirects.mjs.

// Páginas de texto em Markdown (app/content/paginas/<slug>.md, com "/" virando "-").
const TEXT_PAGES = [
  "sobre",
  "como-instalar",
  "legal/termos",
  "legal/privacidade",
  "legal/cookies",
  "legal/dmca",
  "legal/menores",
  "legal/padroes-editoriais",
  "site-novo",
];

// Endereços que dependem de conta (login, perfil, economia, feed...): mostram "volta em breve" (200, noindex) até as
// contas voltarem. Cada um sai desta lista quando a página for construída.
const ACCOUNT_PENDING = ["cadastro", "convite/:code", "w/:code"];

// Recursos que ainda estão sendo refeitos (loja, missões, feed...): mostram "volta em breve" de recurso (200, noindex).
const FEATURE_SOON = [
  "missoes", "conquistas", "ranking", "loja", "premium", "rubi", "pagamentos", "convidar", "indicacoes",
  "feed", "feed/post/:id", "mensagens", "explorar", "animes/favoritos", "animes/seguindo",
];

export default [
  index("routes/home.tsx"),
  route("noticias", "routes/posts-list.tsx", { id: "lista-noticias" }),
  route("artigos", "routes/posts-list.tsx", { id: "lista-artigos" }),
  route("noticias/:slug", "routes/post.tsx", { id: "materia-noticia" }),
  route("artigos/:slug", "routes/post.tsx", { id: "materia-artigo" }),
  route("categoria/:slug", "routes/taxonomia.tsx", { id: "categoria" }),
  route("tag/:slug", "routes/taxonomia.tsx", { id: "tag" }),
  route("autores/:slug", "routes/taxonomia.tsx", { id: "autor" }),
  route("busca", "routes/busca.tsx"),
  route("otaku-tv", "routes/otaku-tv.tsx"),
  route("quiz", "routes/quiz-list.tsx"),
  route("quiz/:slug", "routes/quiz.tsx"),
  route("figurinhas", "routes/figurinhas.tsx"),
  route("figurinhas/:slug", "routes/figurinha-album.tsx"),
  route("blog", "routes/blog-list.tsx"),
  route("blog/rss.xml", "routes/blog-feeds.ts", { id: "blog-rss" }),
  route("blog/criadores", "routes/redirect-temp.ts", { id: "blog-criadores" }),
  route("blog/categoria/:slug", "routes/blog-taxonomia.tsx", { id: "blog-categoria" }),
  route("blog/tag/:slug", "routes/blog-taxonomia.tsx", { id: "blog-tag" }),
  route("blog/u/:username/rss.xml", "routes/blog-feeds.ts", { id: "blog-rss-autor" }),
  route("blog/u/:username", "routes/blog-author.tsx"),
  route("api/blog/leitor", "routes/api.blog-leitor.ts"),
  route("blog/imagem", "routes/blog-imagem.ts"),
  route("blog/editor", "routes/blog-editor.tsx"),
  route("blog/dashboard", "routes/blog-dashboard.tsx"),
  route("blog/:username/:slug", "routes/blog-post.tsx"),
  route("animes", "routes/animes.tsx"),
  route("animes/calendario", "routes/animes-calendario.tsx"),
  route("animes/personagem/:id", "routes/personagem.tsx"),
  route("animes/:id", "routes/anime.tsx"),
  ...TEXT_PAGES.map((path) => route(path, "routes/pagina.tsx", { id: `pagina-${path}` })),
  route("contato", "routes/contato.tsx"),
  route("login", "routes/login.tsx"),
  route("sair", "routes/sair.ts"),
  route("aceite", "routes/aceite.tsx"),
  route("perfil", "routes/perfil.ts"),
  route("salvos", "routes/salvos.tsx"),
  route("check-in", "routes/check-in.tsx"),
  route("notificacoes", "routes/notificacoes.tsx"),
  route("u/:username", "routes/perfil-publico.tsx"),
  route("configuracoes", "routes/configuracoes.tsx"),
  route("configuracoes/foto", "routes/configuracoes-foto.ts"),
  route("configuracoes/dados", "routes/configuracoes-dados.ts"),
  route("esqueci-senha", "routes/esqueci-senha.tsx"),
  route("redefinir-senha", "routes/redefinir-senha.tsx"),
  route("admin/login", "routes/admin/login.tsx"),
  route("admin/sair", "routes/admin/sair.ts"),
  route("admin", "routes/admin/layout.tsx", [index("routes/admin/visitas.tsx"), route("retention", "routes/admin/metricas.tsx"), route("ai-news", "routes/admin/ai-news.tsx"), route("ai-news/previa/:id", "routes/admin/ai-news-previa.ts"), route("artigos-ia", "routes/admin/artigos-ia.tsx"), route("quizzes", "routes/admin/quizzes.tsx"), route("quizzes/novo", "routes/admin/quizzes-editar.tsx", { id: "quizzes-novo" }), route("quizzes/:id", "routes/admin/quizzes-editar.tsx", { id: "quizzes-editar" }), route("quizzes/:id/testar", "routes/admin/quizzes-testar.tsx"), route("posts", "routes/admin/posts.tsx"), route("posts/imagem", "routes/admin/posts-imagem.ts"), route("posts/anime", "routes/admin/posts-anime.ts"), route("posts/midias", "routes/admin/posts-midias.ts"), route("posts/novo", "routes/admin/posts-editar.tsx", { id: "posts-novo" }), route("posts/:id", "routes/admin/posts-editar.tsx", { id: "posts-editar" }), route("posts/:id/previa", "routes/admin/posts-previa.tsx"), route("agendamentos", "routes/admin/agendamentos.tsx"), route("categories", "routes/admin/categorias.tsx"), route("sistemas", "routes/admin/sistemas.tsx"), route("seguranca", "routes/admin/seguranca.tsx"), route("configuracoes", "routes/admin/configuracoes.tsx"), route("gamificacao", "routes/admin/gamificacao.tsx"), route("figurinhas", "routes/admin/figurinhas.tsx"), route("figurinhas/:id", "routes/admin/figurinhas-album.tsx"), route("emails", "routes/admin/emails.tsx"), route("denuncias", "routes/admin/denuncias.tsx"), route("importacao", "routes/admin/importacao.tsx"), route("importacao/estado", "routes/admin/importacao-estado.ts"), route("quarto", "routes/admin/quarto.tsx"), route("quarto/imagem", "routes/admin/quarto-imagem.ts"), route("quarto/arquivo", "routes/admin/quarto-arquivo.ts"), route("quarto/novo", "routes/admin/quarto-editar.tsx", { id: "quarto-novo" }), route("quarto/avatar", "routes/admin/quarto-avatar.tsx"), route("quarto/teste", "routes/admin/quarto-teste.tsx"), route("quarto/modelos", "routes/admin/quarto-modelos.tsx"), route("quarto/modelos/:id", "routes/admin/quarto-modelo.tsx"), route("quarto/:id", "routes/admin/quarto-editar.tsx", { id: "quarto-editar" }), route("blog", "routes/admin/blog.tsx"), route("users", "routes/admin/usuarios.tsx"), route("users/:id/quarto", "routes/admin/usuario-quarto.tsx"), route("users/:id/quarto/foto", "routes/admin/usuario-quarto-foto.ts"), route("users/:id/blog", "routes/admin/usuario-blog.tsx"), route("users/:id/blog/editor", "routes/admin/usuario-blog-editor.tsx"), route("users/:id/avatar", "routes/admin/usuario-avatar.tsx"), route("users/:id/avatar/rosto", "routes/admin/usuario-rosto.ts"), route("users/:id", "routes/admin/usuario.tsx"), route("*", "routes/admin/em-construcao.tsx")]),
  route("quarto", "routes/quarto.tsx"),
  route("quarto/foto", "routes/quarto-foto.ts"),
  route("quarto/avatar", "routes/quarto-avatar.tsx"),
  route("quarto/avatar/rosto", "routes/quarto-rosto.ts"),
  ...ACCOUNT_PENDING.map((path) => route(path, "routes/contas-em-breve.tsx", { id: `contas-${path}` })),
  ...FEATURE_SOON.map((path) => route(path, "routes/contas-em-breve.tsx", { id: `recurso-${path}` })),
  route("robots.txt", "routes/robots.ts"),
  ...["sitemap.xml", "sitemap-static.xml", "sitemap-news.xml", "sitemap-articles.xml", "sitemap-taxonomy.xml", "sitemap-animes.xml", "sitemap-quiz.xml", "sitemap-blog.xml", "sitemap-figurinhas.xml", "rss.xml"].map((f) =>
    route(f, "routes/feeds.ts", { id: `feed-${f}` }),
  ),
  route("unsubscribe", "routes/unsubscribe.tsx"),
  route("api/public/payments/webhook", "routes/api.mp-webhook.ts", { id: "mp-webhook" }),
  route("api/public/payments/mercado-pago", "routes/api.mp-webhook.ts", { id: "mp-webhook-2" }),
  route("api/health", "routes/api.health.ts"),
  // Resumo das visitas para o Escritório Claude (protegido pelo CRON_TOKEN).
  route("api/escritorio/:what", "routes/api.escritorio.ts"),
  route("api/eu", "routes/api.eu.ts"),
  route("api/eu/colecao", "routes/api.eu-colecao.ts"),
  route("api/eu/notificacoes", "routes/api.eu-notificacoes.ts"),
  route("api/eu/pacotes", "routes/api.eu-pacotes.ts"),
  route("api/salvar", "routes/api.salvar.ts"),
  route("api/sugestoes", "routes/api.sugestoes.ts"),
  route("api/agora", "routes/api.agora.ts"),
  route("api/v", "routes/api.v.ts"),
  route("api/cron/:job", "routes/api.cron.ts"),
  route("api/importar/:what", "routes/api.importar.ts"),
  route("api/robo/:acao", "routes/api.robo.ts"),
] satisfies RouteConfig;
