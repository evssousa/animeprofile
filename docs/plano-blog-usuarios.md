# Plano: recriar o Blog dos usuários (público, área do autor e painel)

Plano de 2026-12-02, pedido do dono: "recriar o menu Blog dos usuários". Segue a regra de refatorar menus: auditoria de
**todas** as páginas ligadas ao menu, correções, melhorias de uso (celular e computador) e uma lista de ideias para
implementar e para remover, que **o dono escolhe antes** de começar (seção 4). Sem resposta, vale a recomendação de cada item.

## Objetivo

Transformar o blog, hoje só leitura dos 13 posts importados, num blog de verdade: o usuário escreve, guarda rascunho,
publica, edita e apaga os próprios posts; o leitor curte, salva, segue o autor e denuncia; a equipe modera e promove os
melhores a artigo em `/admin/blog`. Tudo pronto **atrás do login fechado**, com prévia "ver como" no painel, como no quarto otaku.

## Contexto

### As três pontas e como se ligam

O pedido cobre três lugares que usam as mesmas tabelas (`blog_*`):

| Ponta | Endereços | Quem usa | Hoje |
|---|---|---|---|
| **Blog público** (leitura) | `/blog`, `/blog/:username/:slug`, `/blog/u/:username`, `/blog/categoria/:slug`, `/blog/tag/:slug`, RSS, sitemap, seção da home, bloco "Do blog" da Central | qualquer visitante (e o Google) | ✅ no ar, só leitura |
| **Área do autor** (escrita) | `/blog/editor` (novo e `?id=` para editar) e `/blog/dashboard` ("Meu blog"), os mesmos endereços do site antigo | usuário logado | "volta em breve" (`ACCOUNT_PENDING` em `app/routes.ts`) |
| **Moderação** | `/admin/blog` ("Blog dos usuários" na barra do painel) | admin | cai na rota coringa "Esta tela ainda está sendo construída" |

A ligação: o autor grava em `blog_posts` pela área do autor; o público só vê o que passa em `VISIBLE_BLOG` (publicado, com
data passada e, depois deste plano, **não escondido pela equipe**); a moderação muda `hidden_at`/`status`/`promoted_post_id`
e o autor vê o resultado (com o motivo) no "Meu blog". O item **"Blog" do menu lateral** (`app/lib/nav.ts`, `auth: true`)
aponta para `/blog`; o atalho de escrever passa a ser o botão "Escrever" dentro do `/blog` e o "Meu blog" no menu do usuário.

### Login fechado

`obterUsuarioLogado` (`app/server/auth/usuario.server.ts`) devolve `null` até a Parte B das contas (decisão do dono:
login só quando todos os menus e telas estiverem 100%). Por isso este plano constrói a escrita **agora, atrás do login**,
com o mesmo esquema do quarto otaku: as telas de escrita mostram o "volta em breve" para todos, e o admin testa de verdade
pela prévia `/admin/users/:id/blog` ("ver como" o usuário, gravando no blog dele). Quando o login abrir, nada muda no código
do blog.

### Site antigo (referência, `animeprofile-old`)

- Editor em Markdown com barra de botões, dentro do perfil (`src/components/profile/BlogPostEditor.tsx`; `/blog/editor` só
  redirecionava para `/perfil?tab=blog`); capa por **URL colada**; categorias e tags em texto livre separado por vírgula;
  nota de qualidade 0–100 (`src/components/blog/BlogQualityScore.tsx`); agendar; rascunho no navegador; limite diário por
  plano VIP e nível mínimo para publicar; recompensa em AP Coins por minuto lido.
- Leitor: curtir, palmas, salvar e seguir autor (`BlogEngagementBar.tsx`).
- Painel `/admin/blog` (`src/routes/admin.blog.tsx`): números, abas (Podem virar artigo, Já são artigo, Ocultos por
  denúncia, Rascunhos, Todos), busca, ordem por qualidade, "Tornar artigo oficial" (com AP Coins ao autor), ocultar,
  reexibir, voltar para rascunho e excluir, com motivo que ia na notificação.
- `/blog/dashboard` (métricas do autor e ganhos) era **só para admin** no fim.

## 1. Auditoria do que existe hoje

### 1.1 Rotas e arquivos

| Endereço | Arquivo | O que faz |
|---|---|---|
| `/blog` | `app/routes/blog-list.tsx` | Lista em linhas (`BlogRow`), ordem Recentes/Mais curtidos/Mais comentados, busca `?q`, paginação, lateral `loadSidebar("blog")`, botão RSS no cabeçalho |
| `/blog/:username/:slug` | `app/routes/blog-post.tsx` | Post: cabeçalho escuro com a capa **desfocada** de fundo, texto com anúncios, tags, botões de reação **desativados**, cartão do autor, "Denunciar" → `/contato`, comentários (leitura), relacionados, lateral; 301 se o username do endereço for outro |
| `/blog/u/:username` | `app/routes/blog-author.tsx` | Blog do autor: grade de `BlogTile`, filtros de categoria/tag numa coluna de 280 px, RSS do autor |
| `/blog/categoria/:slug`, `/blog/tag/:slug` | `app/routes/blog-taxonomia.tsx` | Lista em linhas + lateral; `noindex` com menos de 3 posts |
| `/blog/rss.xml`, `/blog/u/:username/rss.xml` | `app/routes/blog-feeds.ts` → `blogRss` em `app/server/seo/feeds.server.ts` | 50 mais recentes |
| `/sitemap-blog.xml` | `sitemapBlog` em `feeds.server.ts` | Posts não promovidos + cada autor uma vez |
| `/blog/criadores` | `app/routes/redirect-temp.ts` | 302 para `/blog` |
| `/blog/editor`, `/blog/dashboard` | `ACCOUNT_PENDING` → `contas-em-breve.tsx` | "volta em breve" |
| `/admin/blog` | rota coringa `admin/*` → `em-construcao.tsx` | "em construção"; item na barra em `app/lib/admin-nav.ts` (sem `pronto`) |
| Home | `app/routes/home.tsx` (seção "Blog da comunidade", `latestBlogWithCover(6)`) | 6 posts com capa |
| Central | bloco `doBlog` em `app/lib/sidebar.ts` | 5 recentes |
| Visitas | `app/visitas/config.ts` | conta leitura em `blog_posts.views_count`; aba "Blog" no painel |

Servidor: `app/server/blog/blog.server.ts` (listas, post, autor, taxonomia, lateral, home, feeds, **`importBlog`**),
`app/server/blog/markdown.server.ts`, `app/lib/blog.ts` (tipos, `blogUrl`, `stripMarkdown`), `app/components/blog.tsx`
(`BlogAvatar`, `BlogRow`, `BlogTile`, `BlogStats`). Testes em `tests/blog.test.ts`.

### 1.2 Banco

| Tabela | Migration | Usada pelo código? |
|---|---|---|
| `blog_posts` (autor = `post_authors.id` = `users.id`; `content_md` NOT NULL; `status` padrão `'published'`; contadores; `quality_score`; `promoted_post_id`) | 010 | sim (leitura) |
| `blog_categories`, `blog_tags` (**de cada autor**, `user_id`), `blog_post_categories`, `blog_post_tags` | 010 | sim |
| `blog_post_comments` | 010 | sim (leitura) |
| `blog_post_reactions` (`kind` like/clap), `blog_post_bookmarks`, `blog_author_followers` | 021 (importadas) | **não** |
| `reports` (denúncias genéricas, `target_type`) | 026 | só o quarto (fatia A) |

Última migration: **026**. A próxima livre é **027**.

### 1.3 O que já funciona bem

Endereços iguais ao antigo, 301 do username errado, canonical para o artigo quando o post foi promovido, JSON-LD
`BlogPosting`, RSS geral e por autor, sitemap, lateral do sistema único, contador de leituras pela coleta de visitas,
sanitização própria para texto de usuário (`sanitizeUserHtml`, links externos com `nofollow ugc`).

### 1.4 Problemas e espaços vazios (achados no código)

| # | Onde | Problema | Gravidade |
|---|---|---|---|
| A1 | `blog.server.ts` `importBlog` | Ainda está ligado ao `applySnapshot`/`/api/importar`. Se a exportação do antigo rodar de novo, ele **apaga todo post, categoria, tag e comentário que não veio do retrato** (`prune` e `DELETE FROM blog_post_comments`). Com usuários escrevendo, isso apagaria tudo deles | **alta** (antes de qualquer escrita) |
| A2 | `blog-post.tsx` | A capa só aparece **desfocada** no fundo do cabeçalho; nunca nítida. Em celular o post parece sem imagem | média |
| A3 | `blog-post.tsx` | Botões "curtidas" e "palmas" desativados com "Reagir chega com as contas": interface morta | média |
| A4 | `blog-list.tsx` | "Mais curtidos" ordena por um número congelado desde a importação | baixa |
| A5 | `blog-list.tsx` / `where()` | A busca olha título, resumo e **@ do autor**, mas não o nome do autor nem as tags | baixa |
| A6 | `blog-author.tsx` | `BlogTile` mostra `@autor` em todo cartão (repetido na página do próprio autor), sem data nem resumo; migalhas sem "Início"; sem lateral; sem link para o perfil | média |
| A7 | categorias/tags | São **de cada autor**: o mesmo assunto vira várias categorias com grafias diferentes; `/blog/categoria/:slug` junta por slug, mas o nome mostrado é o de quem tem mais posts | média |
| A8 | `blog_posts.status` | Padrão `'published'` e sem coluna de "escondido pela equipe": qualquer insert esquecido sai publicado; moderação não tem onde gravar | alta (para a escrita) |
| A9 | `content_md` NOT NULL | Posts escritos no editor novo não teriam Markdown | alta (para a escrita) |
| A10 | `blog_posts.slug` | Único no site todo (não por autor); o slug precisa de sufixo `-2` em colisão | baixa |
| A11 | `app/lib/username.ts` `RESERVADOS` | Não reserva `editor`, `dashboard`, `categoria`, `tag` e `criadores` (só `u` e `blog`); um usuário chamado `editor` teria o blog sombreado por `/blog/editor` | média |
| A12 | `server-app.js` | `/blog/*` recebe cache público de 60 s. As telas do autor leem a sessão: precisam de `no-store` e `noindex` (como `/quarto`) | alta (para a escrita) |
| A13 | contadores | `comments_count`/`likes_count` vieram prontos do antigo; ninguém confere se batem com as linhas | baixa |
| A14 | capas importadas | O plano de 2026-11-14 dizia que as capas do blog ficariam apontando para o Supabase "até a fase 6". O Supabase antigo **não existe mais**. Se alguma `cover_url` ainda for `supabase.co`, a capa está quebrada (o `Cover` esconde com a letra) | conferir |
| A15 | `blog-post.tsx` | "Denunciar" leva a `/contato` (e-mail). Sem login é o certo; com login vira denúncia de verdade | — |
| A16 | `nav.ts` | O item "Blog" só aparece para logado, mas `/blog` é público, indexado, está na home e na lateral da Central. Visitante não acha o blog pelo menu | decisão (pergunta 3) |
| A17 | `/admin/blog` | Não existe tela; a ficha do usuário (`/admin/users/:id`) só conta posts | — |
| A18 | `blog-post.tsx` | Sem "Editado em", sem botão "Editar" para o próprio autor, sem "Seguir" | — |

## 2. O que "recriar" significa (fluxo completo)

### 2.1 Autor (logado)

1. **Entrar na escrita:** botão "Escrever" no cabeçalho do `/blog` (só aparece para logado, pelo marcador `ap_logado`, igual
   aos itens do menu) e "Meu blog" no menu do usuário. Visitante que abrir `/blog/editor` vê o "volta em breve" (hoje) e,
   depois do login aberto, vai para `/login?voltar=/blog/editor`.
2. **Meu blog (`/blog/dashboard`):** números do autor (posts publicados, leituras, curtidas, seguidores), abas
   Publicados · Rascunhos · Escondidos pela equipe, cada post com leituras/curtidas/comentários, "Editar", "Ver",
   "Apagar". Post escondido mostra o motivo da equipe.
3. **Editor (`/blog/editor`, `/blog/editor?id=<id>`):** capa enviada do aparelho (vira WebP em `/media/blog/`), título,
   resumo, texto no editor visual (o `EditorTexto` do painel em modo usuário), **1 categoria** da lista fixa (ideia I3) e
   até **5 tags**. Rascunho salvo no servidor ao clicar e a cada 20 s com mudança (com cópia no navegador contra queda),
   checklist "Para publicar", nota de qualidade, versão contra outra aba (`version`), aviso ao sair sem salvar, Ctrl+S.
4. **Publicar:** confere as regras no servidor (seção 3.3), gera o slug a partir do título (travado depois de publicado),
   grava `published_at`, calcula `quality_score`, atualiza o `post_authors` do autor (nome, @, avatar) e leva para o post.
   Limite: 3 publicações por dia por conta; rascunhos até 30.
5. **Editar publicado:** salva direto (o endereço não muda); o post ganha "Editado em …" se a edição for 10 min depois de publicar.
6. **Voltar para rascunho:** tira do site (o endereço passa a dar 404).
7. **Apagar:** confirmação; apaga o post, as ligações de categoria/tag, reações, salvos e comentários numa transação.
   Post que virou artigo: o artigo **fica** (o aviso diz isso).

### 2.2 Leitor

- **Curtir** (uma reação só; ideia R3), **Salvar** e **Seguir autor**, com as tabelas da 021 que já têm os dados
  importados. O estado de cada pessoa vem de `GET /api/blog/estado?post=<id>` (sem cache) porque a página do post é
  guardada 60 s pela CDN e não pode ter nada da sessão.
- **Comentar:** fica com o módulo de comentários do site (as matérias também são só leitura hoje). Este plano **não**
  constrói comentário; quando o módulo existir, o blog liga nele (tabela `blog_post_comments`).
- **Denunciar:** com login, abre um diálogo que grava em `reports` (`target_type = 'blog_post'`); sem login, continua o
  link para `/contato`. Nada automático (decisão de 2026-12-01).
- **Autor do post** vê "Editar este post" no lugar do "Seguir" (pelo `/api/blog/estado`).

### 2.3 Moderação (`/admin/blog`)

Números (Publicados, Autores, Leituras, Viraram artigo, Denúncias abertas), abas com contagem
(Publicados · Podem virar artigo · Já são artigo · Escondidos · Denunciados · Rascunhos), busca por título ou @, ordem
(recentes, qualidade, leituras), e por post: Ver, Tornar artigo oficial, Esconder (motivo obrigatório, o autor vê),
Reexibir, Voltar para rascunho (motivo), Apagar (motivo). Tudo grava em `blog_moderation_log`. Ficha do usuário
ganha o cartão "Blog" com os posts dele e o botão "Ver blog como…".

### 2.4 SEO, RSS e sitemap

- `VISIBLE_BLOG` passa a exigir `hidden_at IS NULL`: lista, post, lateral, home, RSS e sitemap obedecem sozinhos.
- Post com menos de 150 palavras não publica (regra), então não há página rala.
- `dateModified` = `updated_at` (já é); "Editado em" visível.
- Telas do autor: `noindex` e `no-store` (`server-app.js`).
- Sitemap: entram também as categorias fixas com 3 posts ou mais (hoje nenhuma página de categoria entra).

### 2.5 Lateral

Continua a do sistema único (`loadSidebar("blog")`). Muda só: "Destaques da semana" passa a ter sentido (a
`quality_score` é calculada ao publicar) e a página do autor ganha a lateral (ideia I6). Nada de bloco novo.

## 3. Design (decidido, para o executor seguir)

### 3.1 Direção visual

"Caderno do autor dentro do Top 10 claro": escrever deve parecer com ler. O editor mostra o texto na mesma coluna e
tipografia do post publicado (`.prose-ap`, Sora), sem moldura de painel administrativo, sem cores novas. O olho vê
primeiro o **título grande** e o espaço de escrever; depois o botão **Publicar** (único elemento vermelho cheio da tela);
por último a lateral com checklist, categoria e tags. Evitar: formulário com rótulos em cima de cada campo, caixas
dentro de caixas, ícones decorativos, mais de um botão `brand` por tela.

### 3.2 Tokens (todos já existem em `app/app.css`; não criar cor nova)

| Uso | Claro | Escuro |
|---|---|---|
| Fundo da página | `paper` `#faf7f7` | `#121014` |
| Cartões, barra do editor | `surface` `#ffffff` | `#1b171a` |
| Zona da capa vazia, hover | `sunken` `#f4eded` | `#231e21` |
| Texto / secundário | `ink` `#1c1414` / `ink-soft` `#6e5f5f` | `#f4eff0` / `#ab9d9f` |
| Bordas | `line` `#efe6e6` | `#2f282b` |
| Botão Publicar, item ativo | `brand` `#c2352b` (texto `brand-ink`) | igual |
| Fundo de chip ativo | `brand-soft` `#fbedec` | `#3a1b19` |
| Checklist ok / qualidade alta | `ok` `#1f7a4d` em `ok-soft` `#e8f5ee` | `#4cc98f` em `#15291f` |
| Qualidade média, avisos | `warn` `#8a5a00` em `warn-soft` `#fdf3dc` | `#f0b04a` em `#2e2412` |
| Salvo/salvando | `info` `#2558b8` | `#6f9cf0` |
| Foco | `#2b5bd7` (anel de 2 px, já global) | igual |

Raios: cartões `rounded-[18px]` (como `BlogRow`), botões `rounded-[10px]`, chips `rounded-full`. Sombra só na barra
fixa do editor quando a página rolou: `shadow-[0_6px_18px_rgba(28,20,20,.06)]`. Espaços: grade de 4 px; seções da
lateral com `gap-5`; padding de cartão `p-5`.

### 3.3 Regras de publicação (aparecem no checklist; o servidor confere de novo)

| Regra | Valor | Bloqueia? |
|---|---|---|
| Título | 10 a 120 caracteres | sim |
| Resumo | até 300 caracteres | não (sem resumo, usa o começo do texto) |
| Texto | 150 palavras ou mais | sim |
| Categoria | exatamente 1 | sim |
| Tags | até 5, cada uma até 30 caracteres | sim (passou de 5) |
| Capa | recomendada, 1280 px ou mais | não (aviso amarelo se menor que 800 px) |
| Limite | 3 publicações por dia; 30 rascunhos | sim |

Nota de qualidade (`app/lib/blog-regras.ts`, função pura, porta do `analyzeBlogPost` do antigo sem palavra-chave):
palavras (até 40 pts: 150 = 10, 400 = 25, 800+ = 40), intertítulos H2/H3 (15), imagem no texto ou capa (15), link
interno para o site (10), resumo preenchido (10), parágrafos de até 80 palavras (10). 0 a 100.

### 3.4 Editor `/blog/editor` (componente `app/components/blog/autor/EditorBlog.tsx`)

- **Barra fixa** logo abaixo do topo do site (`sticky top-[60px] z-20`), altura 56 px, `bg-surface border-b border-line`:
  - esquerda: `← Meu blog` (link, `ink-soft`, 0,9rem, ícone `ArrowLeft`);
  - centro (some abaixo de 640 px): estado em 0,82rem `ink-soft`: "Rascunho · salvo há 2 min" / "Salvando…" (ponto
    `info` pulsando, sem pulsar com "reduzir movimento") / "Publicado · alterações não salvas" (ponto `warn`) /
    "Não foi possível salvar. Tentar de novo" (texto `brand`, botão);
  - direita: "Pré-visualizar" (botão secundário, abre o post renderizado num `<dialog>` de tela cheia com o mesmo
    componente da página pública) e **"Publicar"** (`brand`, 44 px de altura) ou "Salvar alterações" se já publicado.
    Desativado com checklist incompleto; ao passar o mouse/tocar mostra "Falta: texto com 150 palavras".
- **Corpo, computador (≥1024 px):** `mx-auto max-w-[1180px] grid grid-cols-[minmax(0,1fr)_320px] gap-10 px-8 py-8`.
  - Coluna do texto (largura máxima 720 px, centralizada na coluna):
    1. **Capa**, `aspect-[16/9] rounded-[18px]`. Vazia: `border-2 border-dashed border-line bg-sunken`, ícone `ImagePlus`
       32 px `ink-soft`, "Adicionar capa" (0,95rem, 700) e "JPG, PNG ou WebP até 5 MB · melhor com 1280 px de largura"
       (0,8rem `ink-soft`); hover `border-ink-soft`; aceita arrastar e soltar (borda vira `brand`). Enviando: imagem
       local com véu `bg-ink/40` e barra de progresso fina `brand` embaixo. Com capa: imagem `object-cover`, no canto
       superior direito duas pílulas `bg-white/90 text-ink` "Trocar" e "Tirar" (ícones `RefreshCw`, `X`). Erro:
       `Aviso tom="erro"` abaixo com a mensagem do servidor.
    2. **Título**: `textarea` que cresce sozinho, sem borda, 2,25rem (celular 1,75rem), peso 800, `tracking-[-0.035em]`,
       `placeholder:text-ink-soft/60` "Título do post". Contador "38/120" à direita só a partir de 100 caracteres.
    3. **Resumo**: `textarea` sem borda, 1,05rem `ink-soft`, 2 linhas, placeholder "Uma ou duas frases sobre o post
       (aparece na lista e no Google)". Linha fina `border-b border-line` abaixo, `pb-5 mb-6`.
    4. **Texto**: `EditorTexto` com a prop nova `modo="usuario"` (barra: H2, H3, negrito, itálico, link, lista, lista
       numerada, citação, imagem, desfazer, refazer; **sem** YouTube, card de anime, spoiler, "Ver HTML" e biblioteca de
       mídias), barra de ferramentas `sticky top-[116px]`, área com `min-h-[420px]` e classe `prose-ap`.
  - Lateral (`sticky top-[132px] self-start flex flex-col gap-5`), cartões `rounded-[18px] border border-line bg-surface p-5`:
    1. **Para publicar**: título do cartão 0,95rem 800; lista com ícone `CheckCircle2` `ok` ou `Circle` `ink-soft`
       por regra da 3.3; embaixo a **Qualidade**: barra de 8 px `rounded-full bg-sunken` com preenchimento `ok` (≥70),
       `warn` (40–69) ou `ink-soft` (<40) e "72/100"; texto de ajuda 0,8rem: a dica que mais soma pontos ("Um intertítulo
       (H2) deixa o texto mais fácil de ler: +15").
    2. **Categoria**: chips de rádio (`role="radiogroup"`), `rounded-full px-3.5 py-2 text-[0.85rem] font-semibold`,
       normal `border border-line`, selecionado `bg-ink text-paper` (como os filtros do `/blog`), foco com o anel azul.
    3. **Tags**: campo `h-11 rounded-[10px] border border-line` "Adicionar tag e Enter"; tags como chips `#nome` com `X`;
       vírgula e Enter adicionam; Backspace no campo vazio tira a última; abaixo "Sugestões:" com até 6 tags em alta do
       blog (clicar adiciona). "5/5" em `warn` ao chegar no limite.
    4. Para post publicado: cartão **Endereço** com o link do post (0,85rem, quebra com `overflow-wrap:anywhere`) e
       "Voltar para rascunho" (botão de texto `ink-soft`) e "Apagar post" (texto `brand`), ambos com `Confirmar`.
- **Celular (<1024 px):** uma coluna `px-4 py-5`; a lateral vira, **abaixo do texto**, os mesmos cartões empilhados, e a
  barra fixa ganha à direita um botão "Revisar" que rola até "Para publicar" quando faltar algo. Campos com 16 px (sem
  zoom no iPhone). Sem rolagem lateral em 360 px.
- **Microanimações:** só `transition-colors 150ms` em botões/chips e o ponto de "Salvando…"; nada com
  `prefers-reduced-motion: reduce`.

### 3.5 Meu blog `/blog/dashboard` (componente `app/components/blog/autor/MeuBlog.tsx`)

- `PageHeader` com rótulo "Blog da comunidade", título "Meu blog", intro "Seus posts, rascunhos e números." e, dentro,
  o botão **"Escrever post"** (`bg-brand text-brand-ink rounded-[10px] h-11 px-5`, ícone `PenSquare`) e o link "Ver meu
  blog público" (`text-white/80 underline`).
- Faixa de 4 números (`grid grid-cols-2 sm:grid-cols-4 gap-3`, cartões `rounded-[18px] border bg-surface p-4`, número
  1,6rem 800, rótulo 0,8rem `ink-soft`): Posts publicados · Leituras · Curtidas · Seguidores.
- Abas como os filtros do `/blog` (pílulas, ativo `bg-ink text-paper`): Publicados (n) · Rascunhos (n) · Escondidos (n,
  só aparece se houver; contagem em `brand`).
- Lista: linhas no formato do `BlogRow` (capa 4:3 de 112/176 px à esquerda), título, data ("Publicado há 3 dias" /
  "Editado há 2 h" / "Rascunho, salvo há 5 min"), `BlogStats`, e à direita os botões de ícone de 44 px "Editar"
  (`PenLine`), "Ver" (`ExternalLink`, só publicado) e menu `…` com "Voltar para rascunho" e "Apagar". Escondido: faixa
  `warn-soft` dentro da linha com "Escondido pela equipe: <motivo>. Edite e peça revisão pelo Contato."
- **Vazio:** `Vazio` com ícone `PenSquare`, "Você ainda não escreveu nenhum post", "Conte o que achou do último episódio,
  faça uma lista ou uma teoria." e o botão "Escrever o primeiro post".
- **Carregando** não existe (página do servidor); **erro** de ação aparece em `Aviso` no topo da lista.

### 3.6 Post público (ajustes)

- **Capa nítida**: logo abaixo do cabeçalho escuro, `mx-auto max-w-[960px] -mt-8 sm:-mt-12 relative`, imagem
  `aspect-[16/9] rounded-[18px] object-cover shadow-[0_24px_50px_rgba(60,20,20,.16)]`, `fetchpriority="high"`. Sem capa:
  nada (o fundo do cabeçalho fica liso). O fundo desfocado continua.
- **Barra de ações** (no lugar do cartão de reações desativado; **some do HTML** enquanto o login estiver fechado):
  `flex flex-wrap gap-2` com botões pílula de 44 px `border border-line bg-surface px-4 font-semibold`:
  "Curtir · 12" (`Heart`; ativo: `bg-brand-soft text-brand border-brand/30`, coração preenchido, animação de escala
  1→1,15→1 em 180 ms), "Salvar" (`Bookmark`), e à direita "Seguir @autor" (`UserPlus`; ativo "Seguindo", `UserCheck`).
  Para o próprio autor: "Editar este post" (`PenLine`) no lugar de Seguir. Visitante sem login que clicar: vai para
  `/login?voltar=<post>`. Erro: o botão volta ao estado anterior e aparece um aviso curto embaixo.
- Linha de meta ganha "· Editado em 12/12" quando for o caso.
- "Denunciar": com login, diálogo (`<dialog>`) com 3 motivos em rádio (Ofensivo ou ódio · Spam ou propaganda · Cópia de
  outro autor · Outro) e campo opcional de 300 caracteres; sem login, o link de hoje.

### 3.7 Blog do autor `/blog/u/:username` (ajustes)

- Cabeçalho: avatar 64 px, nome, @, "N posts · N seguidores", botão "Seguir" (mesmo da 3.6, só com login), RSS.
- Lista em linhas (`BlogRow` com `semAutor` para não repetir o nome) em vez de grade; filtros de categoria e tag viram
  pílulas roláveis acima da lista no celular e continuam na coluna da direita no computador, **acima** da lateral do
  blog (`Sidebar` com `loadSidebar("blog")`). Migalhas: Início › Blog › nome.

### 3.8 Painel `/admin/blog` (kit `app/components/admin/ui.tsx`)

`Cabecalho` ("Blog dos usuários", desc "Posts que a comunidade escreve. Os melhores viram artigo; denunciados e
problemáticos são moderados aqui."), 5 `Numero`, `Abas` com `n`, linha de busca (400 ms) + `<select>` de ordem, lista
em linhas (miniatura 96×64, título, @autor com link para `/admin/users/:id`, `Selo` de estado: Rascunho neutro,
Escondido `aviso`, Artigo `ok`, "N denúncias" `perigo`; data, leituras, curtidas, comentários, "Qualidade 72" com cor
da 3.4) e à direita "Ver", "Tornar artigo" (`Botao` secundário, ícone `Award`) e menu `…` (Esconder, Reexibir, Voltar
para rascunho, Apagar). Esconder/Voltar/Apagar abrem `Confirmar` com campo de motivo (obrigatório para esconder e
apagar). Aba Denunciados mostra embaixo de cada post as denúncias (motivo, nota, quando) com "Resolver" e "Descartar".
Vazio por aba com `Vazio`. Celular: ações descem para baixo do texto (como o antigo), sem rolagem lateral em 360 px.

### 3.9 Reuso

`PageHeader`, `Pagination`, `Sidebar`/`loadSidebar`, `BlogRow`/`BlogTile`/`BlogStats`/`BlogAvatar`
(`app/components/blog.tsx`), `EditorTexto` (`app/components/admin/EditorTexto.tsx`, ganha `modo`), kit do painel
(`app/components/admin/ui.tsx`: `Cabecalho`, `Numero`, `Abas`, `Selo`, `Botao`, `Confirmar`, `Vazio`, `Aviso`),
`FaixaPrevia` (`app/components/admin/FaixaPrevia.tsx`), `Fechado` do quarto (`app/components/mundo/usuario/Fechado.tsx`,
para o "volta em breve"), `sanitizeUserHtml`, `saveOwnMedia`/`isImageBytes` (`media-import.server.ts`), `routePath`.

### 3.10 Critério de pronto (visual)

Conferir em **390 px** e **1440 px**, tema claro e escuro: editor com o título grande como primeira coisa, Publicar como
único botão vermelho cheio, lateral fixa no computador e empilhada no celular, sem rolagem lateral; Meu blog com os 4
números numa linha no computador e 2×2 no celular; post com a capa nítida; `/admin/blog` sem rolagem lateral em 360 px.

## 4. Ideias para o dono escolher

### Implementar

| # | Ideia | Tam. | Recomendação | Por quê |
|---|---|---|---|---|
| I1 | Escrita completa (Meu blog + editor + publicar/editar/apagar) atrás do login, com prévia "ver como" no painel | G | **Sim** | É o "recriar" em si; fica pronto para o dia do login |
| I2 | Editor visual (Tiptap do painel em modo usuário) no lugar do Markdown do antigo | M | **Sim** (pergunta 1) | Celular sem sintaxe; mesmo editor que já está testado; HTML limpo por `sanitizeUserHtml` |
| I3 | **Categorias fixas do blog** (8: Opinião, Análise, Review, Lista, Teoria, Notícia comentada, Diário otaku, Fanfic e criação) + tags livres | M | **Sim** | Acaba com a mesma categoria em 5 grafias (A7) e dá páginas de categoria que valem indexar |
| I4 | Moderação `/admin/blog` com promover a artigo, esconder com motivo, log | M | **Sim** | A tela já está na barra; sem ela não dá para abrir a escrita |
| I5 | Curtir, salvar e seguir autor (com os dados importados da 021) | M | **Sim** | As tabelas e os dados já existem; hoje são botões mortos |
| I6 | Página do autor em lista com lateral, seguidores e "Seguir" | P | **Sim** | Corrige A6 |
| I7 | Capa nítida no post | P | **Sim, já** | Corrige A2 sem depender de nada |
| I8 | Denúncia de post com login (`reports`) + aba Denunciados | P | **Sim** | Tabela pronta (026); sem isso, a moderação é às cegas |
| I9 | "Escolhido da equipe": destaque fixo no topo do `/blog` (1 post, coluna `featured_at`) | P | Sim | Dá vitrine aos bons textos sem economia |
| I10 | Aba "Seguindo" no `/blog` (posts de quem sigo), carregada no navegador | M | Depois | Só vale com gente escrevendo; precisa de endpoint sem cache |
| I11 | Agendar publicação (reusa a tarefa `publicar-agendados`) | P | Depois | Pouco usado no antigo; fácil de pôr depois |
| I12 | Notificar seguidores e o autor (post novo, curtida, moderação) | M | Depois | Depende do sistema de notificações (sino), que não existe ainda |
| I13 | Busca também no nome do autor e nas tags (A5) | P | Sim | Uma linha no `where()` |
| I14 | Estatísticas por dia no Meu blog (gráfico de leituras) | M | Depois | O contador de visitas guarda por página e dia; dá para ler depois |
| I15 | Embed de YouTube no editor do usuário (lista branca, iframe gerado no servidor) | P | Depois | Pedido comum, mas abre superfície de abuso; ver uso real primeiro |

### Remover / desligar

| # | O quê | Tam. | Recomendação | Por quê |
|---|---|---|---|---|
| R1 | **Tirar o blog do `importBlog`/`applySnapshot`** (a importação do antigo acabou) | P | **Sim, antes de tudo** | A1: rodar a exportação de novo apagaria os posts dos usuários |
| R2 | Cartão de reações desativado ("Reagir chega com as contas") | P | **Sim, já** | Interface morta; volta como barra de ações real (I5) |
| R3 | **Palmas** (fica só "Curtir"; o número mostrado soma curtidas + palmas importadas) | P | Sim (pergunta 4) | Duas reações quase iguais confundem; os dados antigos não se perdem |
| R4 | Recompensas em AP Coins (por minuto lido, por promoção), limite por VIP e nível mínimo | — | **Fora até a economia** | A economia ainda não foi refeita; o limite fica fixo em 3/dia |
| R5 | `/blog/criadores` (ranking de criadores) | P | Manter o 302 | Depende da economia (ganhos de criador) |
| R6 | Capa por URL colada (antigo) | — | Não trazer | Imagem de fora quebra e pesa; só envio |
| R7 | Ordem "Mais comentados" no `/blog` enquanto ninguém comenta | P | Manter | Os comentários importados já dão sentido a ela; volta a andar quando o módulo de comentários existir |
| R8 | `blog_post_reads`/marcos (antigo) | — | Não trazer | Já ficaram de fora na importação (decisão 2026-11-29) |

## 5. Passos de implementação (fatias, uma por commit)

Ordem: **A** vai ao ar já (só leitura). **B** a **F** ficam prontas atrás do login, testadas pela prévia do painel.
Antes de cada push: `npm run build` (loaders usam `routePath`) e `npm test` rodando de `C:\` maiúsculo.

### Fatia A — correções da leitura (P, sem migration, vai ao ar já)

1. **R1:** em `app/server/content/import-old.server.ts` (`applySnapshot`), tirar a chamada a `importBlog`; em
   `blog.server.ts`, apagar `importBlog`, `replaceLinks` e `OldBlogSnapshot`; ajustar `tests/blog.test.ts` (sai o teste do
   `applySnapshot` com blog). Conferir: `grep importBlog` sem resultado; testes passam.
2. **A14:** rodar na produção `SELECT COUNT(*) FROM blog_posts WHERE cover_url LIKE '%supabase%'` (e o mesmo com
   `content_html LIKE '%supabase.co%'`). Se der mais que 0, copiar as imagens do backup do storage
   (`C:\Users\evsli\animeprofile-backup\`) para `/media/blog/` e trocar os endereços por um script em `scripts/` (anotar
   no plano o número achado). Se der 0, anotar "conferido".
3. **I7:** capa nítida em `blog-post.tsx` (3.6).
4. **R2:** tirar o cartão de reações desativado de `blog-post.tsx`.
5. **I13:** `where()` em `blog.server.ts`: busca também em `a.name` e no nome das tags (`EXISTS` em `blog_post_tags`).
   Teste novo em `tests/blog.test.ts`.
6. **I6:** `blog-author.tsx` com lista em linhas (`BlogRow` ganha prop `semAutor`), filtros acima da lateral, migalhas
   com Início, `loadSidebar("blog")`.
7. **A11:** acrescentar a `RESERVADOS` (`app/lib/username.ts`): `editor`, `dashboard`, `categoria`, `tag`,
   `criadores`, `seguindo`, `rss.xml`, `escrever`. Teste em `tests/` do username.
8. **A13:** consulta de conferência (só leitura) dos contadores: `comments_count` × `COUNT(blog_post_comments)`; se
   houver diferença, um `UPDATE` de acerto na migration 027 (passo 9).

> **Feita em 2026-12-02 (o dono mandou seguir as recomendadas):** passos 1, 3, 4, 5, 6 e 7. O `importBlog` saiu do app (o `seedBlog` ficou em
> `tests/helpers/blog-seed.ts`, só para testes); capa nítida e contador "curtidas" (curtidas + palmas) na linha de meta do post; busca por nome do autor e
> das tags; `/blog/u/:username` em lista (`BlogRow semAutor`), com Início nas migalhas, filtros no celular acima da lista e a lateral do blog; nomes
> reservados. **Faltam o 2 (conferir capas do Supabase) e o 8 (contadores)**: precisam de consulta na produção.

### Fatia B — banco e regras, sem tela (M)

9. **Migration `db/migrations/027_blog_autoria.sql`** (roda no deploy; conferir no log do Coolify):
   ```sql
   -- 027: blog dos usuários com escrita e moderação (docs/plano-blog-usuarios.md).
   ALTER TABLE blog_posts
     MODIFY content_md MEDIUMTEXT NULL,                          -- posts novos são HTML do editor; o Markdown dos importados fica
     MODIFY status VARCHAR(20) NOT NULL DEFAULT 'draft',         -- draft | published
     ADD COLUMN version INT UNSIGNED NOT NULL DEFAULT 0 AFTER status,   -- conflito entre abas
     ADD COLUMN edited_at DATETIME(3) NULL AFTER published_at,          -- "Editado em" (edição depois de publicar)
     ADD COLUMN hidden_at DATETIME(3) NULL,                             -- escondido pela equipe
     ADD COLUMN hidden_reason VARCHAR(200) NULL,                        -- o autor vê este texto
     ADD COLUMN featured_at DATETIME(3) NULL,                           -- escolhido da equipe (I9)
     ADD KEY idx_blog_autor_status (author_id, status, updated_at),
     ADD KEY idx_blog_visiveis (status, hidden_at, published_at);

   CREATE TABLE IF NOT EXISTS blog_moderation_log (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     blog_post_id CHAR(36) CHARACTER SET ascii NOT NULL,       -- sem FK: o registro fica depois de apagar o post
     post_title VARCHAR(300) NOT NULL,
     action VARCHAR(16) NOT NULL,                              -- esconder | reexibir | rascunho | apagar | promover | destacar
     reason VARCHAR(200) NULL,
     done_by VARCHAR(40) NOT NULL,                             -- 'admin' (variáveis) ou id do usuário da equipe
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY idx_bml_post (blog_post_id, created_at)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   -- Categorias fixas do blog (I3): dono = '00000000-0000-0000-0000-000000000000' (constante BLOG_SITE_OWNER).
   INSERT IGNORE INTO blog_categories (id, user_id, name, slug) VALUES
     (UUID(), '00000000-0000-0000-0000-000000000000', 'Opinião', 'opiniao'),
     (UUID(), '00000000-0000-0000-0000-000000000000', 'Análise', 'analise'),
     (UUID(), '00000000-0000-0000-0000-000000000000', 'Review', 'review'),
     (UUID(), '00000000-0000-0000-0000-000000000000', 'Lista', 'lista'),
     (UUID(), '00000000-0000-0000-0000-000000000000', 'Teoria', 'teoria'),
     (UUID(), '00000000-0000-0000-0000-000000000000', 'Notícia comentada', 'noticia-comentada'),
     (UUID(), '00000000-0000-0000-0000-000000000000', 'Diário otaku', 'diario-otaku'),
     (UUID(), '00000000-0000-0000-0000-000000000000', 'Fanfic e criação', 'fanfic-e-criacao');
   -- Os posts importados mantêm as categorias de cada autor (as páginas juntam por slug, como hoje).
   ```
   Mais o `UPDATE` de acerto dos contadores do passo 8, se precisar. **MariaDB:** nada de `CAST(? AS JSON)`.
   Se o dono recusar I3, sai o `INSERT`; se recusar I9, sai `featured_at`.
10. `VISIBLE_BLOG` (`blog.server.ts`) ganha `AND b.hidden_at IS NULL`; o contador de visitas (`app/visitas/config.ts`)
    não muda. Teste: post escondido some de lista, post, lateral, RSS e sitemap.
11. **`app/lib/blog-regras.ts`** (puro, servidor e navegador): `REGRAS` (3.3), `conferirPost(rascunho)` → lista de
    pendências, `qualidade(html, resumo, capa)` (3.3), `slugDoTitulo(titulo)`, `normalizarTag(nome)`,
    `CATEGORIAS_BLOG` (as 8). Testes em `tests/blog-regras.test.ts` (limites de cada regra, slug com acento e emoji,
    tag repetida, nota em 3 textos de exemplo).
12. **`app/server/blog/autoria.server.ts`**: `meusPosts(userId, aba)`, `numerosDoAutor(userId)`,
    `carregarParaEditar(userId, id)` (só do dono), `salvarRascunho(userId, dados, version)`,
    `publicar(userId, id, version, agora)` (regras + limite de 3 em 24 h + slug único com `-2`, `-3` + `quality_score` +
    `reading_minutes` + upsert do `post_authors` a partir de `users`/`profiles` + `published_at` na primeira vez e
    `edited_at` depois), `voltarParaRascunho`, `apagar` (transação: ligações, reações, salvos, comentários, post).
    Tudo em transação com `version` (`conflito: true` se mudou em outra aba). HTML sempre por `sanitizeUserHtml`;
    imagens do texto só de `/media/` do próprio site (as outras saem na limpeza). Testes de banco em
    `tests/blog-autoria.test.ts` (dono errado = recusado, conflito de versão, limite diário, slug repetido, apagar
    leva as ligações, rascunho nunca aparece em `listBlogPosts`).

> **Feita em 2026-12-02:** passos 9 a 12. Migration `027_blog_autoria.sql` (com as 8 categorias fixas e `featured_at`), `VISIBLE_BLOG` com `hidden_at IS NULL`,
> `app/lib/blog-regras.ts` e `app/server/blog/autoria.server.ts` (`salvar` cria/edita, `publicar`, `voltarParaRascunho`, `apagar`, `meusPosts`,
> `numerosDoAutor`, `carregarParaEditar`), com `tests/blog-regras.test.ts` e `tests/blog-autoria.test.ts`. O contador de curtidas do passo 8 não entrou na 027
> (precisa da consulta na produção).

### Fatia C — imagens do autor (P)

13. Extrair o miolo de `app/routes/admin/posts-imagem.ts` para `app/server/content/imagem-envio.server.ts`
    (`processarImagem(bytes, pasta, { maxBytes })`); o painel continua igual.
14. Rota `POST /blog/imagem` (`app/routes/blog-imagem.ts`): `exigirUsuario` **ou** admin com `?como=<userId>` (prévia);
    até 5 MB, sem animação, WebP 1600 px em `/media/blog/<sha1>.webp`; limite de 40 envios por usuário por dia (contagem
    em memória por processo é suficiente para começar). Registrar em `routes.ts` **antes** de `blog/:username/:slug`.

> **Feita em 2026-12-02:** passos 13 e 14. `app/server/content/imagem-envio.server.ts` (`processarImagem`), rota `POST /blog/imagem`
> (`app/routes/blog-imagem.ts`; usuário ou admin com `?como=`; 5 MB; 40 por dia), `tests/blog-imagem.test.ts`. **Deploy de A e B no ar em
> 2026-12-03 (migration 027 aplicada, conferida no log).**

### Fatia D — Meu blog e editor, atrás do login (G)

15. `EditorTexto` ganha `modo?: "painel" | "usuario"` (padrão `painel`, nada muda no painel); `usuario` esconde YouTube,
    anime, spoiler, "Ver HTML" e biblioteca (3.4).
16. Componentes `app/components/blog/autor/EditorBlog.tsx`, `MeuBlog.tsx`, `ChecklistPublicar.tsx`, `CampoTags.tsx`,
    `ZonaCapa.tsx`, seguindo a seção 3. Recebem `usuario` e `acaoBase` por prop (mesma tela no site e na prévia).
17. Rotas `app/routes/blog-editor.tsx` e `app/routes/blog-dashboard.tsx` (tirar `blog/editor` e `blog/dashboard` do
    `ACCOUNT_PENDING`; registrar antes de `blog/:username/:slug`): sem usuário → `Fechado` (o "volta em breve" de hoje;
    admin vê o aviso com o caminho da prévia, como `/quarto`). `noindex`.
18. `server-app.js`: incluir `blog\/(editor|dashboard|imagem)` no regex de `no-store`/`noindex` (com `(\.data)?`), **no
    mesmo commit** das rotas.
19. Prévia no painel: `app/routes/admin/usuario-blog.tsx` (`/admin/users/:id/blog`, Meu blog) e
    `app/routes/admin/usuario-blog-editor.tsx` (`/admin/users/:id/blog/editor`), com `FaixaPrevia`
    ("Você está vendo como @fulano. O que salvar aqui vale de verdade."), usando `usuarioParaPrevia`. Na ficha
    `/admin/users/:id`, cartão "Blog" (contagens + "Ver blog como…").
20. Botão "Escrever" no `PageHeader` do `/blog` e "Meu blog" no menu do usuário, ambos pelo marcador de logado
    (`<span>` no HTML do servidor, `NavLink` depois de montar, como em `plano-menus-logado.md` D1.3).

> **Feita em 2026-12-03:** passos 15 a 20 (o 20 sem o item "Meu blog" no menu do usuário, que hoje só existe para o admin). `EditorTexto modo="usuario"`,
> `EditorBlog.tsx` e `MeuBlog.tsx` (`app/components/blog/autor/`), `autoria-acoes.server.ts`, rotas `/blog/editor` e `/blog/dashboard` (mostram o "volta em breve"
> até o login abrir), prévia `/admin/users/:id/blog` e `/admin/users/:id/blog/editor`, `no-store` no `server-app.js`, botão "Escrever post" e "Meu blog" (só logado)
> no `/blog`, e o item "Blog" do menu agora é público (decisão 3). **Não feitos nesta fatia:** `ChecklistPublicar`, `CampoTags` e `ZonaCapa` ficaram dentro do
> `EditorBlog` (um arquivo só), as sugestões de tags e o cartão "Blog" na ficha do usuário. **Não testado no navegador** (sem sessão de admin aqui): só render no
> servidor (`tests/blog-autor-ui.test.tsx`), ações no banco e build.

### Fatia E — moderação `/admin/blog` (M)

21. `app/server/admin/blog-admin.server.ts`: `listarBlogAdmin(filtros)`, `numerosBlogAdmin()`, `esconder`, `reexibir`,
    `voltarRascunho`, `apagarComoEquipe`, `destacar` (I9; tira o destaque anterior), todos gravando em
    `blog_moderation_log`; `promoverAArtigo(id, categoriaIds)`: cria rascunho em `posts` (`kind = 'article'`,
    `author_id` = autor do blog, HTML e capa copiados, `origin = 'blog'`) e grava `promoted_post_id`; o canonical só muda
    quando o artigo for publicado (já é assim em `getBlogPost`). Testes em `tests/blog-admin.test.ts`.
22. Rota `app/routes/admin/blog.tsx` (3.8) registrada no `admin` antes do coringa; `pronto: true` no item de
    `app/lib/admin-nav.ts`.
23. `/blog` mostra o "Escolhido da equipe" (cartão grande `BlogTile` largo acima da lista, rótulo "Escolhido da equipe")
    quando houver `featured_at`.

> **Feita em 2026-12-03:** passos 21 a 23. `app/server/admin/blog-admin.server.ts` (listar, números, esconder, reexibir, voltar a rascunho, apagar,
> destacar, tornar artigo = rascunho em `posts`), rota `app/routes/admin/blog.tsx` (item "pronto" na barra), "Escolhido da equipe" no `/blog`,
> `tests/blog-admin.test.ts`. **Falta da E:** a aba "Denunciados" e o número "Denúncias abertas", que dependem da fatia F (denúncia de post em `reports`).

### Fatia F — leitor: curtir, salvar, seguir, denunciar (M)

24. `app/server/blog/interacoes.server.ts`: `estado(userId, postId)`, `alternarCurtida` (grava `kind = 'like'`; soma
    ou subtrai 1 em `likes_count`, **sem recontar** para não perder o número importado), `alternarSalvo`
    (`bookmarks_count`), `alternarSeguir` (não pode seguir a si mesmo), `denunciar` (`reports`, `target_type =
    'blog_post'`, um por pessoa). Testes.
25. `GET /api/blog/estado?post=` e `POST /api/blog/acao` (`app/routes/api.blog.ts`; `/api` já é `no-store`;
    `exigirUsuario` confere a origem).
26. Barra de ações e diálogo de denúncia no `blog-post.tsx` (3.6), montados só no navegador e só com o marcador de
    logado; "Seguir" e seguidores no `/blog/u/:username` (3.7).
27. Aba "Denunciados" no `/admin/blog` lendo `reports` (resolver/descartar). Se a fatia F da entrega 6 do quarto
    (`/admin/denuncias`) já existir, reaproveitar o servidor dela; se não, criar `app/server/denuncias.server.ts`
    genérico que ela usará depois.

> **Feita em 2026-12-03:** passos 24 a 27 (curtir, salvar, seguir, denunciar). `app/server/blog/leitor.server.ts`, `GET/POST /api/blog/leitor`
> (`api.blog-leitor.ts`), `BarraAcoes.tsx` no post (só aparece no navegador de quem está logado), motivos e `EstadoLeitor` em `app/lib/blog-regras.ts`,
> aba "Denunciados" e "Resolver/Descartar" em `/admin/blog`, `tests/blog-leitor.test.ts`. O botão "Denunciar" de `/contato` some para logado.

### Fatia G — SEO e docs (P)

28. `sitemapBlog`: incluir `/blog/categoria/<slug>` das categorias fixas com 3+ posts; `blog-post.tsx` mostra
    "Editado em" e usa `edited_at ?? updated_at` no `dateModified`.
29. Docs: status no `README.md`, `enderecos.md` (`/blog/imagem`, prévias), `banco-de-dados.md` (027), decisões, e a
    lista "Quando abrir o login" do `plano-contas-fase2.md` (tirar o "volta em breve" das telas do blog vem de graça).

## Riscos e cuidados

- **A1 primeiro.** Nenhum post de usuário pode existir enquanto `importBlog` estiver ligado.
- **Rotas:** `/blog/editor`, `/blog/dashboard` e `/blog/imagem` antes de `blog/:username/:slug` em `routes.ts`; React
  Router v7 pede `<rota>.data` ao clicar: o regex do `server-app.js` precisa do `(\.data)?`. Build antes do push.
- **Cache da CDN:** nada da sessão no loader das páginas públicas do blog (são guardadas 60 s). Estado do leitor só por
  `/api/blog/estado`.
- **HTML de usuário:** só `sanitizeUserHtml` (nunca `sanitizePostHtml`, que deixa `iframe`). Imagens externas no texto
  saem (só `/media/`).
- **Contadores importados:** curtir/salvar mexem com +1/−1; não recalcular a partir das linhas (99 contas do antigo não
  foram importadas, o número cairia).
- **Autor novo** precisa de linha em `post_authors` (kind `user`, id = `users.id`, slug = username) antes de aparecer em
  qualquer lista (o `JOIN` exige). Troca de @ no futuro: atualizar `post_authors.slug`; o post já redireciona (301).
- **Promover a artigo** não apaga nem muda o post do blog; apagar o post depois **não** apaga o artigo.
- **Prévia "ver como"** grava de verdade no blog do usuário: a `FaixaPrevia` precisa deixar isso claro; posts de teste
  devem ser apagados antes de abrir o login (anotar em Pendências).
- **Migration 027** muda o padrão de `status` para `'draft'`: conferir que nenhum código grava `blog_posts` sem
  `status` explícito (só a importação, que sai no passo 1).
- Testes no Windows a partir de `C:\` maiúsculo.

## Como verificar

- `npm test` (de `C:\`) e `npm run build` sem erro em cada fatia.
- Fatia A no ar: um post com capa mostra a imagem nítida em 390 e 1440 px; não há botões desativados; `/blog?q=<nome do
  autor>` acha; `/blog/u/<autor>` em lista com lateral; consulta da A14 anotada.
- Fatia B: migration 027 no log do Coolify; `SHOW COLUMNS FROM blog_posts` com as colunas novas; `/blog` igual a antes.
- Fatias C e D (prévia): em `/admin/users/<id>/blog/editor`, enviar capa, escrever 200 palavras, escolher categoria e 2
  tags, salvar, recarregar (tudo volta), abrir em outra aba e salvar nas duas (a segunda avisa conflito), publicar (abre o
  post público, entra em `/blog`, no RSS e no sitemap), editar ("Editado em"), voltar para rascunho (404), apagar.
  `/blog/editor` e `/blog/dashboard` sem login mostram o "volta em breve" com `Cache-Control: no-store`
  (`curl -I`).
- Fatia E: esconder um post (some do público, aparece com o motivo no Meu blog da prévia), reexibir, promover (rascunho
  em `/admin/posts`; publicar o artigo muda o canonical do post), log gravado.
- Fatia F: só testável com login aberto ou por teste automatizado; os testes de `interacoes.server.ts` cobrem.
- Visual: critério da 3.10.

## Perguntas ao dono

1. **Editor:** visual (o mesmo do painel, simplificado) **(recomendado)** ou Markdown com barra de botões, como no antigo?
2. **Publicação:** o post do usuário vai **direto ao ar**, com limite de 3 por dia, denúncia e moderação depois
   **(recomendado)**, ou o primeiro post de cada conta espera aprovação no `/admin/blog`?
3. **Menu:** mostrar o item "Blog" também para **visitantes** (o `/blog` já é público e está na home) **(recomendado)**,
   deixando só "Escrever" e "Meu blog" para logados? Ou manter como hoje (só logado vê o item)?
4. **Reações:** só **"Curtir"** (palmas antigas somadas no número) **(recomendado)** ou curtir + palmas como no antigo?

Sem resposta, seguem as recomendadas. A escolha das ideias da seção 4 também: sem resposta, vale a coluna "Recomendação".

> **Fatia G (SEO) feita em 2026-12-03:** o sitemap do blog ganhou as categorias com 3 posts ou mais. O resto da G (JSON-LD já existia, "Editado em" visível, `noindex` nas telas do autor) já estava coberto.
