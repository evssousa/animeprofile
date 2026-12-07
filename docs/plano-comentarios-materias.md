# Plano: abrir os comentários das matérias (2026-12-07)

**Status: planejado em 2026-12-07 pelo planejador, a pedido do dono** ("Relacionado a perfis, precisamos abrir os comentários das matérias").
Sem resposta às decisões do fim, valem as recomendadas. Uma fatia por commit, cada uma testável sozinha.

## Objetivo

Quem está logado passa a comentar nas notícias e artigos (`/noticias/:slug` e `/artigos/:slug`): comentar, responder (1 nível), curtir,
editar por pouco tempo, apagar o próprio e reportar; o admin modera em `/admin/comentarios`. Tudo atrás de um sistema novo, **Comentários**,
que nasce **desligado**: com ele desligado a matéria continua exatamente como hoje (comentários antigos visíveis, só leitura).

## Contexto (o que existe hoje, conferido no código)

### Leitura na matéria
- `app/routes/post.tsx` (loader): `postComments(post.id)` de `app/server/content/posts.server.ts` (linha ~273) e rótulo `ago` com `timeAgo`.
  O componente é `Comments` em `app/components/post-extras.tsx` (linha 47): título com a contagem, um cartão "Comentar volta junto com as
  contas…", 3 comentários visíveis e o resto num `<details>` (`VISIVEIS = 3`). Respostas recuadas com borda à esquerda.
- `postComments` faz `JOIN post_authors a ON a.id = c.author_id` (**INNER**) e ordena do mais antigo ao mais novo; quem responde a um
  comentário que não existe vira raiz. O autor mostrado é a **cópia** em `post_authors` (nome, `slug` = @, avatar), não o perfil atual.
- Barra lateral: `latestComments` ("Últimos comentários") e `mostCommentedSince` ("Mais comentados do mês") em `posts.server.ts`,
  com cache de 5 min em `app/server/sidebar.server.ts` (linhas 76 e 114).

### Banco
- `post_comments` (migration 007): `id CHAR(36)`, `post_id`, `author_id`, `parent_id NULL` (resposta), `content TEXT`, `created_at`.
  Índices `(post_id, created_at)` e `(created_at)`. **Sem FK**, sem contadores, sem oculto/apagado/editado, sem origem.
- `post_comment_likes` (migration 021, espelho do antigo): PK `(comment_id, user_id)`, `created_at`, `imported_at`, FK `user_id → users`
  em cascata. **Sem FK para `post_comments`** (apagar comentário não apaga curtidas sozinho). Nenhum código lê esta tabela hoje.
- `post_authors` (003): `id`, `kind` (`ai`/`user`), `slug`, `name`, `avatar_url`, `bio`, **único `(kind, slug)`**.
- Os ids dos autores dos comentários importados são os mesmos de `users`/`profiles` (importação de 29/11); alguns autores não foram importados
  (contados como `comentarios_autor_ausente` em `app/server/importacao/etapas/social.server.ts`). Nível = `wallets.level`.
- `reports` (026): `target_type VARCHAR(16)`, `target_id VARCHAR(40)`, `reporter_id` (FK users), `reason`, `note`, `status`
  (`aberta|resolvida|descartada`), único `(target_type, target_id, reporter_id)`. Usado por `quarto` e `blog_post`.
- `notifications` (021 + 029): `notificar(conn, userId, {type, message, link})` em `app/server/notificacoes/notificacoes.server.ts`.
- `admin_log`: `log(alvo, acao, detalhe, motivo)` em `app/server/admin/log.server.ts`.

### Achados que o plano corrige
1. **O importador apaga todos os comentários:** `applySnapshot` em `app/server/content/import-old.server.ts` linha 167 faz
   `DELETE FROM post_comments` (o próprio comentário diz "quando o site novo aceitar comentários, apagar só os do site antigo"). A exportação
   está encerrada (README: "Não rodar mais"), mas a trava entra antes de qualquer comentário novo.
2. **"Conta excluída" não chega aos comentários:** `anonimizarConta` (`app/server/perfil/privacidade.server.ts` linha 114) anonimiza
   `profiles`, mas a matéria mostra a cópia de `post_authors`, que continua com nome, @ e foto da pessoa (também é dado pessoal guardado).
3. Comentário de autor que não está em `post_authors` some (INNER JOIN). Os comentários novos não vão gravar em `post_authors`.

### Cache e sessão (regras que não podem quebrar)
- A matéria é pública: `server-app.js` dá `public, s-maxage=60, stale-while-revalidate=120`. O HTML tem de ser **igual para todos**; o loader
  da matéria **não lê sessão**. Tudo o que depende de quem está logado é desenhado no navegador depois, como `BotaoSalvar.tsx`
  (`useMarcador()` + `fetch` em `/api/salvar`) e `FaixaDono`/`BarraXp`.
- `/api/*` já é `no-store` pela regex da linha 54 do `server-app.js`. A rota nova `/api/comentarios` **não precisa** mudar a regex; se
  alguma rota de página nova ler sessão, ela entra na regex no mesmo commit.
- Consequência: um comentário novo só aparece no HTML em cache depois de até ~3 min. Para quem está logado, a lista vem fresca pela API.

### Contas e sessão
- `exigirUsuario(request)` (`app/server/auth/usuario.server.ts`): 403 sem sessão e `sameOrigin` em qualquer método não-GET. O admin das
  variáveis age com a conta dele no banco (`contaDoAdmin`).
- `lerSessao` já recusa conta **suspensa**, fora da lista (modo `lista`) e tudo com o login `fechado` (`podeEntrar` em `abertura.server.ts`).
- `users`: `email_confirmed_at`, `terms_version`/`terms_accepted_at` (aceite atual `TERMOS_VERSAO = "2026-12"` em `app/lib/legal.ts`),
  `status`, `suspended_until`, `deletion_requested_at`, `created_at`. `/redefinir-senha` confirma o e-mail (`email_confirmed_at = COALESCE(...)`).
- Limites: padrão `login_attempts` + `hash16()` em `app/server/auth/senha.server.ts` (hash curto com `SESSION_SECRET`, nunca o IP).
- Papéis: **contas do banco entram sem papéis** (`getViewer`, `app/server/auth/viewer.server.ts`). O papel `moderator` existe em
  `user_roles` e em `admin-nav.ts` (Painel e Denúncias), mas na prática só o admin das variáveis tem papel. Ver "Moderadores" abaixo.

### Sistemas
`app/lib/sistemas.ts` (16 sistemas), `app/server/sistemas/sistemas.server.ts` (`portaoSistema`, `exigirSistemaApi`), migration 031,
`tests/sistemas.test.ts` (16 ids; padrão `todos === telaExiste`; arquivo listado chama o portão na 1ª linha) e `tests/sistemas-db.test.ts`
("cria as 16 linhas"). No navegador: `useSistemas()(id)` em `app/components/layout/UserMenu.tsx` devolve `{ visivel, previa }`.

## Decisões deste plano (do planejador; as do dono estão no fim)

| Ponto | Decisão | Por quê |
|---|---|---|
| Sistema | `comentarios`, grupo Comunidade, `conta: "parte"`, `rotas: ["/api/comentarios"]`, `requer: ["perfil"]`, padrão ✘/✘ | Regra dos sistemas; a matéria (página) **nunca** fecha por ele: só a escrita some |
| Autor exibido | Lido **ao vivo** de `users`/`profiles`/`wallets` (LEFT JOIN), com `post_authors` só de reserva para quem não foi importado | Nome, foto e @ atuais; "Conta excluída" funciona sozinho; comentário novo não precisa de linha em `post_authors` |
| Link do autor | `/u/<@>` só quando o perfil seria público agora (mesma regra de `busca.server.ts`: sistema `perfil` público, abertura ≠ `fechado`, conta `ativo`, sem exclusão pedida, liberada se `lista`) | Não gerar link que dá 404; a regra é igual para todos, então cabe no HTML em cache |
| Texto | Só texto simples. Normalizado no servidor, mostrado pelo React (escapa sozinho) com `whitespace-pre-line`. **Nunca** `dangerouslySetInnerHTML`. Links ficam como texto (decisão 1 do dono) | Sem HTML não há XSS nem spam de SEO |
| Tamanho | 2 a 1.000 caracteres, no máximo 20 linhas | Comentário, não post; cabe no celular |
| Respostas | 1 nível. "Responder" numa resposta responde à raiz e já começa o texto com `@fulano ` | Igual ao layout de hoje (recuo único) |
| Ordem | Raízes do **mais novo** para o mais antigo; respostas do mais antigo para o mais novo | Com 3 visíveis e o resto recolhido, o comentário novo precisa ficar em cima |
| Editar | Até **15 minutos** depois de publicar, só o autor; marca "editado" | Dá para corrigir erro de digitação; depois disso, respostas e curtidas já dependem do texto. O blog usa 10 min só para o selo; 15 é folga para celular |
| Apagar (autor) | Sempre "apagado lógico": `deleted_at`, texto esvaziado, curtidas apagadas. Some da tela; se tiver respostas visíveis, fica "Comentário apagado" no lugar | Não quebra a conversa e o texto sai do banco de verdade |
| Ocultar (moderação) | `hidden_at` (reversível). Mesma regra de exibição do apagado ("Comentário removido pela moderação") | O admin pode desfazer |
| Curtir | `post_comment_likes` + `post_comments.likes_count` (como `blog_posts.likes_count`), idempotente. Não curte o próprio | Contagem no HTML sem `COUNT` por página |
| Atualização | Otimista no navegador, sem recarregar; erro desfaz e devolve o texto ao campo | Pedido do dono |
| XP/AP Coins | **Nada** nesta entrega | Pedido do dono (ideia futura no fim) |

## Arquivos afetados

**Novos**
- `db/migrations/034_comentarios.sql`
- `app/lib/comentarios-regras.ts` (puro: limites, normalizar, links, hash, janela de edição, montar árvore, autor exibido, motivos)
- `app/server/comentarios/leitura.server.ts` (lista pública e lista "fresca" para a API)
- `app/server/comentarios/escrita.server.ts` (podeComentar, comentar, editar, apagar, curtir, reportar, limites)
- `app/server/comentarios/moderacao.server.ts` (fila, ocultar, reexibir, apagar, descartar denúncias)
- `app/routes/api.comentarios.ts` (GET estado + lista fresca; POST ações)
- `app/routes/admin/comentarios.tsx`
- `app/components/comentarios/Comentarios.tsx` (seção inteira), `ItemComentario.tsx`, `Composer.tsx`, `DialogoReportar.tsx`, `use-comentarios.ts` (estado no navegador)
- `tests/comentarios-regras.test.ts`, `tests/comentarios-db.test.ts`

**Alterados**
- `app/lib/sistemas.ts` (+ `comentarios`), `tests/sistemas.test.ts`, `tests/sistemas-db.test.ts`
- `app/routes.ts` (`route("api/comentarios", ...)` junto das outras APIs; `route("comentarios", "routes/admin/comentarios.tsx")` no painel, **antes** do coringa)
- `app/server/content/posts.server.ts` (`postComments` passa a chamar a leitura nova ou é substituída; `latestComments` e `mostCommentedSince` filtram oculto/apagado e usam o autor exibido; exportar `VISIBLE` ou criar `postVisivelPorId`)
- `app/routes/post.tsx` (usa o componente novo; loader continua sem sessão)
- `app/components/post-extras.tsx` (`Comments` sai; `ShareBar` fica)
- `app/server/content/import-old.server.ts` (apagar só `origin = 'old'`)
- `app/server/perfil/privacidade.server.ts` (`anonimizarConta` limpa a linha de `post_authors`)
- `app/lib/admin-nav.ts` (item "Comentários"), `app/routes/admin/denuncias.tsx` (tipo `post_comment`), `app/server/admin/contadores-menu.server.ts` (contador)
- Fatia opcional: `app/server/notificacoes/notificacoes.server.ts` (só uso), `app/routes/notificacoes.tsx` se precisar de ícone por tipo
- Docs: `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md` (034), `docs/arquitetura.md` (regra da ilha de comentários)

## Migration 034

> O README e o `plano-editar-perfil.md` citavam "034 — visitas ao perfil" (adiada, só se o dono aprovar). Esta fica com a **034**; as visitas
> passam para o próximo número livre quando forem feitas. Corrigir a menção nos dois docs na fatia 7.

```sql
-- 034: comentários abertos nas matérias (docs/plano-comentarios-materias.md).
-- origin: 'old' (vieram do site antigo) | 'site' (escritos aqui). O importador só apaga os 'old'.
ALTER TABLE post_comments
  ADD COLUMN origin VARCHAR(8) NOT NULL DEFAULT 'old' AFTER content,
  ADD COLUMN edited_at DATETIME(3) NULL AFTER created_at,
  ADD COLUMN deleted_at DATETIME(3) NULL AFTER edited_at,
  ADD COLUMN hidden_at DATETIME(3) NULL AFTER deleted_at,
  ADD COLUMN hidden_reason VARCHAR(200) NULL AFTER hidden_at,
  ADD COLUMN hidden_by VARCHAR(40) NULL AFTER hidden_reason,                   -- 'admin', 'denuncias' (automático) ou id da equipe
  ADD COLUMN likes_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER hidden_by,
  ADD COLUMN ip_hash CHAR(16) CHARACTER SET ascii NULL AFTER likes_count,     -- hash16 do IP (limite por IP); nunca o IP
  ADD COLUMN content_hash CHAR(16) CHARACTER SET ascii NULL AFTER ip_hash,    -- texto normalizado (anti-repetição)
  ADD KEY idx_comments_author (author_id, created_at),
  ADD KEY idx_comments_ip (ip_hash, created_at),
  ADD KEY idx_comments_parent (parent_id),
  ADD KEY idx_comments_moderacao (hidden_at, created_at);

-- curtidas importadas viram contador
UPDATE post_comments c
  JOIN (SELECT comment_id, COUNT(*) AS n FROM post_comment_likes GROUP BY comment_id) x ON x.comment_id = c.id
   SET c.likes_count = x.n;

-- sistema novo, nasce desligado (igual ao padrão do catálogo; um teste confere)
INSERT IGNORE INTO system_config (name, value) VALUES ('sistema.comentarios', '{"admin":false,"todos":false}');
```
Sem `CAST(? AS JSON)` (regra do MariaDB). Várias instruções no mesmo arquivo já funcionam (a 033 faz isso).

## Regras (fonte única: `app/lib/comentarios-regras.ts`, sem nada de servidor)

```ts
export const REGRAS_COMENTARIO = {
  min: 2, max: 1000, maxLinhas: 20, maxLinks: 2,          // >2 links: recusado
  editarMin: 15,                                           // janela de edição
  intervaloSeg: 15, porDezMin: 8, porDia: 50,              // por conta
  porDiaContaNova: 5, contaNovaHoras: 24,                  // conta criada há < 24 h (vale quando o /cadastro abrir)
  porDiaIp: 100,                                           // por hash16(IP)
  denunciasPorDia: 20, ocultarCom: 3,                      // 3 denúncias de contas diferentes ocultam (decisão 3)
  visiveis: 3,                                             // raízes antes do "Ver todos"
} as const;
export const MOTIVOS_COMENTARIO = ["ofensivo", "spam", "spoiler", "outro"] as const;
export const ROTULO_MOTIVO = { ofensivo: "Ofensivo ou ódio", spam: "Spam ou propaganda", spoiler: "Spoiler sem aviso", outro: "Outro" };

export function normalizarTexto(t: string): string;   // NFC; \r\n → \n; tira zero-width (\u200B-\u200D\uFEFF) e controles (menos \n);
                                                      // espaços no fim das linhas; 3+ linhas vazias → 1 linha vazia; trim
export function conferirTexto(t: string): { ok: true; texto: string } | { ok: false; erro: string };
//   erros: "Escreva pelo menos 2 caracteres." | "Máximo de 1.000 caracteres." | "Máximo de 20 linhas." |
//          "No máximo 2 links por comentário." | "Texto repetitivo." (mesmo caractere 20+ vezes seguidas)
export function contarLinks(t: string): number;       // http(s)://, www., e domínio solto (\b[a-z0-9-]+\.(com|net|org|br|ru|xyz|io|me|ly|gg|tv)\b)
export function hashTexto(t: string): string;         // minúsculas, sem acentos e sem espaços repetidos → sha256 → 16 hex (no servidor usar node:crypto; aqui só a normalização: exportar `chaveTexto`)
export function podeEditar(criadoEm: string, agora = Date.now()): boolean;  // < 15 min
export function montarArvore<T extends ItemBase>(linhas: T[]): (T & { respostas: T[] })[];
//   raízes mais novas primeiro; respostas mais antigas primeiro; resposta cujo pai é resposta → sob a raiz; pai inexistente → raiz;
//   apagado/oculto sem respostas visíveis some; com respostas vira { placeholder: "apagado" | "moderacao" } sem texto nem autor
export function autorExibido(l: LinhaAutor, perfilPublico: (l: LinhaAutor) => boolean): AutorExibido;
//   users.status = 'excluido' → { nome: "Conta excluída", username: null, avatar: null, link: null, nivel: null }
//   perfil existe → { nome: display_name || username, username, avatar, nivel: level ?? 1, link: perfilPublico ? `/u/${username}` : null }
//   só post_authors → { nome: a.name, username: a.slug, avatar: a.avatar_url, nivel: null, link: null }
//   nada → { nome: "Conta removida", ... nulls }
```

## Servidor

### Leitura (`app/server/comentarios/leitura.server.ts`)
- `comentariosDaMateria(postId): Promise<ListaComentarios>`: uma consulta com `LEFT JOIN users u ON u.id = c.author_id LEFT JOIN profiles p
  ON p.id = c.author_id LEFT JOIN wallets w ON w.user_id = c.author_id LEFT JOIN post_authors a ON a.id = c.author_id` (limite de 500 linhas),
  `montarArvore` + `autorExibido` (a regra do link usa `lerAbertura()` e `sistemasPublicos()` lidos **uma vez** por chamada). Devolve
  `{ total, raizes }`; cada item: `id, parentId, texto, criadoEm, editado, curtidas, autor, placeholder?`. Nunca devolve `author_id`, `ip_hash`
  nem e-mail. Usada pelo loader da matéria (público) e pela API.
- `latestComments`/`mostCommentedSince`: acrescentar `AND c.deleted_at IS NULL AND c.hidden_at IS NULL`; `latestComments` passa a usar o
  mesmo `autorExibido` (LEFT JOINs) para não mostrar o nome de conta excluída na lateral.

### Escrita (`app/server/comentarios/escrita.server.ts`)
Todas recebem `userId` da sessão (nunca do formulário), `agora` opcional (testes) e `ip` (já em `hash16`).
- `podeComentar(userId)` → `{ ok: true } | { ok: false; motivo: "sem_arroba" | "termos" | "email" | "exclusao" | "suspenso" }`.
  Lê `users` + `profiles`: `status = 'ativo'` (suspenso com prazo vencido conta como ativo, igual a `podeEntrar`), `deletion_requested_at IS NULL`,
  `terms_version IS NOT NULL`, `email_confirmed_at IS NOT NULL`, `profiles.username IS NOT NULL`.
- `comentar(userId, { postId, texto, paiId? }, ipHash, agora)`: `conferirTexto`; matéria visível (mesmo `VISIBLE` de `posts.server.ts`);
  pai da mesma matéria, não apagado/oculto (se o pai for resposta, usar o pai dele); limites (abaixo); repetição (mesmo `content_hash` do mesmo
  autor nas últimas 24 h → "Você já publicou esse comentário."); `INSERT` com `id = uuidv7()`, `origin = 'site'`, `ip_hash`, `content_hash`.
  Devolve o item pronto para a tela (com `autorExibido`).
- Limites (contagens em `post_comments`, com `origin = 'site'`, apagados contam): último comentário da conta há < 15 s → "Espere alguns
  segundos."; ≥ 8 em 10 min ou ≥ 50 no dia (≥ 5 se a conta tem < 24 h) → "Você atingiu o limite de comentários por agora."; ≥ 100 no dia pelo
  `ip_hash` → mesma mensagem. Sem tabela nova: os índices `idx_comments_author` e `idx_comments_ip` cobrem.
- `editar(userId, id, texto, agora)`: só o autor, `podeEditar`, não apagado/oculto, `conferirTexto`; atualiza `content`, `content_hash`, `edited_at`.
- `apagar(userId, id)`: só o autor; `deleted_at`, `content = ''`, `content_hash = NULL`, `likes_count = 0`, apaga as curtidas. Idempotente.
- `curtir(userId, id, ligar)`: como `alternar` do blog (`app/server/blog/leitor.server.ts`): `INSERT IGNORE`/`DELETE` em `post_comment_likes`
  e `likes_count ± 1` só se `affected`; recusa o próprio, apagado ou oculto. Devolve `{ curtiu, curtidas }`.
- `reportar(userId, id, motivo, nota)`: motivo válido; não o próprio; até 20 por dia por conta; `INSERT IGNORE INTO reports (target_type,
  target_id, ...) VALUES ('post_comment', ?, ...)` (`post_comment` tem 12 caracteres, cabe em `VARCHAR(16)`). Se houver **3 denúncias abertas
  de contas diferentes**, oculta na mesma transação (`hidden_by = 'denuncias'`, `hidden_reason = 'Ocultado por denúncias, aguardando revisão'`).
- `estadoDoLeitor(userId, postId)` → `{ pode: PodeComentar, curtidos: string[], meus: { id, editarAte: string | null }[], reportados: string[] }`.

### API (`app/routes/api.comentarios.ts`, `/api/comentarios`)
Padrão de `api.blog-leitor.ts`. **Primeira linha** de `loader` e `action`: `await exigirSistemaApi(request, "comentarios");` (o teste confere).
- `GET ?post=<uuid>`: `exigirUsuario` → `{ ok, lista: ListaComentarios, eu: EstadoLeitor }` com `Cache-Control: no-store`.
- `POST` (`FormData`, `intent`): `comentar` (`post`, `texto`, `pai?`), `editar` (`id`, `texto`), `apagar` (`id`), `curtir` (`id`, `ligar`),
  `reportar` (`id`, `motivo`, `nota?`). `exigirUsuario` já confere `sameOrigin`. Validar entrada com `zod` (ids `^[0-9a-f-]{36}$`).
  Erros de regra → 400 `{ ok: false, erro }`; limite → 429 `{ ok: false, erro }`; motivo de conta → 403 `{ ok: false, motivo }`.
- O `hash16(clientIp(request) || "local")` é calculado aqui e passado para `comentar`.

### Moderação (`app/server/comentarios/moderacao.server.ts`)
- `filaComentarios({ aba: "recentes" | "denunciados" | "ocultos", busca?, pagina })`: 50 por página; cada linha com texto (até 300 caracteres),
  autor exibido + `author_id` (só no painel), matéria (título + link `#c-<id>`), curtidas, denúncias abertas (motivos e notas), estado.
- `ocultar(id, motivo, por)`, `reexibir(id, por)` (limpa `hidden_*`), `apagarModeracao(id, por)` (igual ao apagar do autor + `hidden_by`),
  `descartarDenuncias(id, por)`; ocultar/apagar marcam as denúncias abertas como `resolvida`, descartar como `descartada`.
- Cada ação grava `log(authorId, "comentario_<acao>", { id, postId, motivo })` (sem o texto do comentário).

## Interface (design concreto)

### Direção visual
Conversa limpa no estilo do site antigo (escuro neutro, vermelho do `brand` só no botão principal e na curtida ativa). O olho vê primeiro o
**título com a contagem e o campo de comentar**, depois os comentários (nome forte, texto legível), por último as ações pequenas em cinza.
Evitar: caixas dentro de caixas, cada comentário num cartão, ícones coloridos, botões grandes em cada comentário.

### Tokens (todos já existem em `app/app.css`; claro / escuro)
- Fundo da seção: `paper` `#fcfafa` / `#0d0d0d`. Cartão do campo: `surface` `#ffffff` / `#181818`, borda `line` `#e5dede` / `rgb(46 46 46 / .6)`, `shadow-card`.
- Texto `ink` `#1a1314` / `#f5f5f5`; secundário `ink-soft` `#5f5354` / `#a4a4a4`; realce/hover `sunken` `#f3f0f0` / `#262626`.
- Ação principal e curtida ativa: `brand` `#c2352b` / `#c94a40`, texto `brand-ink` `#fff`, fundo suave `brand-soft` `#fbedec` / `#2c1917`.
- Prévia do admin: `info` `#2558b8` / `#6f9cf0` com `bg-info-soft` (mesmo selo do plano de sistemas).
- Fontes: título `font-display text-2xl font-bold` (como hoje); nome `text-[0.9rem] font-bold`; texto `text-[0.95rem] leading-relaxed`;
  meta e ações `text-[0.8rem]`. Raios: cartão `rounded-2xl`, botões `rounded-full`. Espaço entre raízes `gap-6`, respostas `gap-4`.
- Transições 150 ms com `motion-reduce:transition-none`.

### Estrutura da seção (`<section id="comentarios">`, no mesmo lugar de hoje, depois de "Publicado em…")
1. **Título**: ícone `MessageCircle` `size-6 text-brand` + "N comentários" (contagem dos visíveis). Ao lado, só para o admin em prévia,
   selo `Prévia` (`rounded-full bg-info-soft px-2 py-0.5 text-[0.7rem] font-bold uppercase tracking-[0.06em] text-info`, `title="Só você vê (Sistemas)"`).
2. **Faixa de entrada** (`mt-4`), uma de quatro, sempre com a mesma moldura `rounded-2xl border border-line bg-surface p-4 shadow-card`
   e **altura mínima de 7.5rem** reservada no HTML do servidor quando o sistema é público (evita o salto ao hidratar):
   - *Sistema desligado* (como hoje, texto novo): "Os comentários estão fechados por enquanto." + se houver antigos: " Os comentários abaixo
     vieram do site anterior." (sem botão, sem altura mínima).
   - *Visitante* (`useMarcador().logado === false`): tile `grid size-10 place-items-center rounded-xl bg-brand-soft text-brand` com `MessageCircle`;
     "**Entre para comentar**" + linha `text-ink-soft` "Use sua conta do Anime Profile para participar da conversa."; à direita botão
     `inline-flex h-11 items-center rounded-full bg-brand px-5 font-bold text-brand-ink hover:brightness-110` "Entrar", para
     `/login?redirect=<url da matéria>%23comentarios`. No celular o botão desce e ocupa a largura (`w-full sm:w-auto`).
   - *Logado sem poder* (`eu.pode.ok === false`): mesmo desenho com tile `bg-sunken text-ink-soft` e ícone `Info`; texto e ação por motivo:
     `sem_arroba` "Escolha seu @ para comentar." → "Editar perfil" (`/configuracoes`); `termos` "Aceite os termos para comentar." → `/aceite`;
     `email` "Confirme seu e-mail para comentar." → "Confirmar e-mail" (`/esqueci-senha`, que confirma ao criar/redefinir a senha);
     `exclusao` "Sua conta está com exclusão marcada." (sem botão).
   - *Logado que pode* (**Composer**): à esquerda o avatar da conta (`Avatar` de `app/components/sidebar.tsx`, `size-10`, dados do `useViewer()`);
     `textarea` sem borda própria (`w-full resize-none bg-transparent text-[0.95rem] leading-relaxed outline-none placeholder:text-ink-soft`),
     `min-h-24`, cresce até `max-h-60` e depois rola; placeholder "Comente sobre a matéria…". O **cartão** ganha `focus-within:border-brand/50`.
     Linha de baixo (`mt-3 flex items-center justify-between gap-3`): contador `"0/1000"` `text-[0.75rem] tabular-nums text-ink-soft`
     (vira `text-brand` acima de 900) e, só em `sm:` para cima, a dica "Seja gentil. Links aparecem como texto."; à direita botão
     "Publicar" (mesmo estilo do "Entrar"), `disabled:opacity-50` com menos de 2 caracteres. Enviando: `Loader2 size-4 animate-spin
     motion-reduce:animate-none` + "Publicando…". `Ctrl/Cmd + Enter` publica. Erro: `<p role="alert" class="mt-2 text-[0.85rem] text-brand">`.
     Enquanto a API não respondeu (`eu` carregando): a moldura vazia com uma barra `h-10 rounded-xl bg-sunken animate-pulse` (respeitar reduced motion).
3. **Lista** (`mt-6`, `ul` com `gap-6`): as 3 primeiras raízes e o resto no `<details>` "Ver todos os N comentários" (como hoje).
   Vazio com sistema aberto: `p` `text-ink-soft` "Ninguém comentou ainda. Seja o primeiro!" (no lugar da lista).

### Item de comentário (`ItemComentario.tsx`, `li id="c-<id>" class="scroll-mt-24"`)
- Linha 1: `Avatar size-10` (link para `/u/@` quando `autor.link`; senão `span`). Ao lado, `p text-[0.9rem]`: nome `font-bold`
  (link `hover:underline` quando houver), `@username` `text-ink-soft`, selo de nível `ml-1 rounded-full bg-sunken px-1.5 py-0.5 text-[0.7rem]
  font-bold text-ink-soft` "Nv. 12" (só quando `nivel`), `·` e `time` com o `ago` (`title` com a data longa), "· editado" `text-ink-soft`.
- Texto: `mt-1 whitespace-pre-line break-words [overflow-wrap:anywhere] text-[0.95rem] leading-relaxed`.
- Placeholder (apagado/oculto com respostas): círculo `size-10 rounded-full bg-sunken`, texto `italic text-ink-soft` "Comentário apagado" ou
  "Comentário removido pela moderação"; sem nome, sem ações.
- Ações (`mt-1.5 flex items-center gap-1 text-[0.8rem] font-semibold text-ink-soft`), cada botão `inline-flex min-h-9 items-center gap-1.5
  rounded-full px-2.5 hover:bg-sunken hover:text-ink focus-visible:outline` (área de toque ≥ 36 px de altura; nos 390 px dá para tocar):
  - **Curtir**: `Heart size-4` + número `tabular-nums` (some se 0). Ativo: `text-brand` e `fill-current`, `aria-pressed`. Pequeno "pulo" do coração
    (`scale-125` por 150 ms) ao ligar, desligado com `motion-reduce`.
  - **Responder** (`MessageCircle size-4`), abre o Composer compacto **abaixo das respostas da raiz** (`min-h-[4.5rem]`, botões "Responder" e
    "Cancelar" `h-10`), já focado.
  - **Mais** (`MoreHorizontal size-4`, `aria-label="Mais ações"`, `aria-haspopup="menu"`): menu `absolute right-0 z-20 mt-1 w-44 rounded-xl border
    border-line bg-surface p-1 shadow-card`, itens `flex h-10 w-full items-center gap-2 rounded-lg px-3 hover:bg-sunken`: "Editar" (`Pencil`, só o
    autor e só dentro dos 15 min), "Apagar" (`Trash2`, só o autor, texto `text-brand`), "Reportar" (`Flag`, só de outros; "Reportado" desativado se já
    reportou). Fecha com Esc, clique fora e ao escolher. O botão some se não houver item.
  - Visitante e sistema desligado: em vez dos botões, só o número de curtidas estático (`Heart size-4` + n) quando > 0. **O servidor sempre
    desenha esta versão estática**; os botões entram depois que o `eu` chega (mesma altura `min-h-9`, nada pula).
- **Editar**: o texto vira `textarea` (mesmo estilo do Composer dentro de `rounded-xl border border-line p-3`), botões "Salvar" (brand) e
  "Cancelar"; contador igual.
- **Apagar**: confirmação na própria linha, sem modal: "Apagar este comentário?" + "Apagar" (`text-brand font-bold`) + "Cancelar".
- **Reportar**: `<dialog>` copiado do desenho de `app/components/blog/BarraAcoes.tsx` (linhas 112-132): título "Reportar comentário", rádios com
  `ROTULO_MOTIVO`, nota opcional (300), "Enviar" (brand). Depois: "Obrigado. A equipe vai olhar." e o item vira "Reportado".
- Respostas: `ul mt-4 ml-6 flex flex-col gap-4 border-l-2 border-line pl-5` (como hoje); no celular `ml-3 pl-3`.

### Otimista (`use-comentarios.ts`)
- Estado inicial = a lista do loader (HTML público). Se `logado` e sistema visível: `GET /api/comentarios?post=<id>` troca pela lista fresca e
  traz `eu`. Sem `logado`: nada é pedido.
- Publicar: item temporário (`id: "tmp-<n>"`, `opacity-60`, meta "Enviando…") no topo (ou no fim das respostas da raiz); campo limpo. Sucesso:
  troca pelo item do servidor e destaca 1,2 s (`bg-brand-soft/60 rounded-xl transition-colors`, sem animação com reduced motion). Erro: tira o
  temporário, devolve o texto ao campo e mostra o erro.
- Curtir: muda na hora; erro desfaz. Editar/apagar: aplica na hora; erro desfaz e mostra o erro abaixo do item (`role="alert"`).
- Depois de publicar, `history.replaceState` com `#c-<id>` não é preciso; só rolar suavemente até o item se ele ficou fora da tela.

### Prévia do admin
Com o sistema "Para mim", `useSistemas()("comentarios")` devolve `{ visivel: true, previa: true }` para o admin: ele vê o Composer e o selo
"Prévia"; os outros veem a faixa "fechados por enquanto". O admin comenta com a própria conta (`contaDoAdmin`).

### Painel `/admin/comentarios`
- Barra: grupo **Comunidade**, depois de "Denúncias": `{ label: "Comentários", href: "/admin/comentarios", icon: MessageSquareText, desc:
  "Comentários das matérias: denunciados, ocultos e recentes.", papeis: ["admin"], pronto: true }` + contador "acao" com os comentários
  denunciados abertos em `contadores-menu.server.ts`.
- Tela (kit de `app/components/admin/ui.tsx`): `Cabecalho` "Comentários" (desc "Ocultar é reversível; apagar não."); 3 `Numero` (Denunciados,
  Ocultos, Hoje); abas `Denunciados` (padrão se houver), `Ocultos`, `Recentes`; busca por texto ou @; lista em `Cartao` com linhas `divide-y`:
  avatar + nome/@ + link "Ver conta" (`/admin/users/:id`), texto (até 300), matéria (link para `url#c-<id>`, nova aba), quando, curtidas,
  denúncias (selos com o motivo e a nota). Ações por linha com `BarraAcoes`/`Botao`: "Ocultar" (pede motivo curto), "Reexibir", "Apagar"
  (`Confirmar tom="perigo"`), "Descartar denúncias". Vazio: `Vazio` "Nada por aqui". Celular: a linha empilha e as ações ficam num menu "Mais",
  como nas outras telas do painel.
- `/admin/denuncias`: `TIPO.post_comment = "Comentário"`, link para `/admin/comentarios?aba=denunciados`.

## Moderadores (papel `moderator`)
Hoje **não podem moderar**: `getViewer` dá `papeis: []` a toda conta do banco, então só o admin das variáveis passa em `requireAdmin`.
Mínimo para abrir aos moderadores (fatia M, fora da ordem, só se o dono quiser; decisão 4):
1. `lerSessao` lê `user_roles` (só `moderator`) e `getViewer` passa `papeis` (o `/api/eu` e o marcador `data-papeis` já sabem lidar).
2. `requireEquipe(request)` em `viewer.server.ts` (admin **ou** moderator; `sameOrigin` em POST).
3. O loader do layout do painel (`app/routes/admin/layout.tsx`) aceita equipe, mas cada tela continua com `requireAdmin`, menos `/admin`,
   `/admin/denuncias` e `/admin/comentarios` (que passam a `requireEquipe`); `admin-nav.ts` já filtra por `papeis`.
4. `log()` com `admin_id` = id do moderador (hoje grava `NULL`).
5. Teste: conta com `moderator` entra em `/admin/comentarios` e oculta; não entra em `/admin/users` nem em `/admin/sistemas`.

## Fatias (na ordem; uma por commit)

Em cada fatia: `npm run typecheck`, os testes **dos arquivos tocados** (de `C:\` maiúsculo; a suíte completa leva ~35 min), `npm run build`,
commit e push. A migration roda no deploy; conferir `schema_migrations` e o log do Coolify.

### Fatia 1 — Migration 034, catálogo e travas (P), sem mudança visível
1. `db/migrations/034_comentarios.sql` (acima).
2. `app/lib/sistemas.ts`: `"comentarios"` em `SISTEMA_IDS` (depois de `"reportar"`) e no catálogo: `{ id: "comentarios", nome: "Comentários",
   icone: MessageSquareText, grupo: "Comunidade", desc: "Comentar nas notícias e artigos. Os comentários já publicados continuam visíveis.",
   conta: "parte", rotas: ["/api/comentarios"], arquivos: ["routes/api.comentarios.ts"], requer: ["perfil"], telaExiste: true, padrao: DESLIGADO }`.
3. `app/routes/api.comentarios.ts` provisório: `loader` e `action` com `exigirSistemaApi(request, "comentarios")` na 1ª linha e depois
   `return Response.json({ ok: false, erro: "Em breve." }, { status: 404, headers: { "Cache-Control": "no-store" } })`; registrar em `app/routes.ts`.
4. `tests/sistemas.test.ts`: 16 → 17; o teste de padrões vira "sem tela ⇒ desligado" (`if (!s.telaExiste) expect(p[s.id].todos).toBe(false)`)
   mais `expect(padroes().comentarios).toEqual({ admin: false, todos: false })`; casos novos em `sistemaDaRota`: `/api/comentarios` → `comentarios`,
   `/noticias/x` → `null`. `tests/sistemas-db.test.ts`: "cria as 17 linhas".
5. `import-old.server.ts`: `DELETE FROM post_comments WHERE origin = 'old'` e atualizar o comentário da linha 161.
6. `anonimizarConta`: `UPDATE post_authors SET name = 'Conta excluída', slug = CONCAT('excluido-', LEFT(id, 13)), avatar_url = NULL, bio = NULL
   WHERE id = ? AND kind = 'user'` (o `slug` precisa ser único em `(kind, slug)`; o prefixo do id basta).
*Pronto:* testes passam; em produção `SELECT name, value FROM system_config WHERE name = 'sistema.comentarios'` dá `{"admin":false,"todos":false}`;
`/admin/sistemas` mostra "Comentários" desligado no grupo Comunidade; a matéria igual a antes.

### Fatia 2 — Leitura nova (M), primeira mudança visível (pequena)
1. `comentarios-regras.ts`: `normalizarTexto`, `montarArvore`, `autorExibido`, `REGRAS_COMENTARIO`, tipos.
2. `leitura.server.ts`: `comentariosDaMateria` (LEFT JOINs, regra do link). `post.tsx` passa a usá-la (mantém o `ago` por item).
3. `latestComments` e `mostCommentedSince` filtram apagado/oculto e usam `autorExibido`.
4. `app/components/comentarios/Comentarios.tsx` + `ItemComentario.tsx` só na versão estática (nível, link do perfil, curtidas estáticas,
   `id="c-<id>"`, ordem nova, placeholder, faixa "fechados por enquanto"). `Comments` sai de `post-extras.tsx`.
5. Testes: `tests/comentarios-regras.test.ts` (árvore, autor, normalizar); ajustar `tests/content.test.ts` e `tests/sidebar.test.ts` se
   esperavam a ordem/forma antiga.
*Pronto:* numa matéria com comentários antigos (ex.: abrir uma com muitos pela lateral "Mais comentados"): nomes atuais, "Nv." nos que têm
carteira, link para `/u/@` só com o perfil público, mais novo em cima; `curl -sI` da matéria continua `public, s-maxage=60` e sem `Set-Cookie`.

### Fatia 3 — Escrita no servidor e API (M), sem tela
1. Regras puras restantes (`conferirTexto`, `contarLinks`, `chaveTexto`, `podeEditar`, motivos).
2. `escrita.server.ts` (podeComentar, comentar, editar, apagar, curtir, estadoDoLeitor, limites, repetição). `reportar` fica para a fatia 5.
3. `api.comentarios.ts` de verdade (GET e POST sem `reportar`).
4. `tests/comentarios-db.test.ts` (lista abaixo, menos moderação e notificações).
*Pronto:* testes passam; em produção, com o sistema desligado, `curl -s -o /dev/null -w "%{http_code}" "https://animeprofile.com.br/api/comentarios?post=x"` → 404.

### Fatia 4 — Interface de escrever (G)
1. `use-comentarios.ts`, `Composer.tsx`, ações no `ItemComentario.tsx` (curtir, responder, mais: editar/apagar), as 4 faixas de entrada, prévia.
2. `post.tsx`: passa `postId`, `url` e a lista inicial para `Comentarios`.
*Pronto (critério visual):* em 1440 px e 390 px, claro e escuro, com o sistema **"Para mim"** ligado em `/admin/sistemas`:
(a) admin logado vê o selo "Prévia" e o Composer com o próprio avatar; publica "teste" → aparece em cima, esmaecido, e firma sem recarregar;
(b) curte um comentário antigo (coração vermelho e número +1), recarrega e continua curtido; (c) responde a uma resposta e ela entra sob a raiz
com "@fulano "; (d) edita dentro de 15 min ("· editado"), "Editar" some do menu depois; (e) apaga: some (ou vira "Comentário apagado" se tiver
resposta); (f) janela anônima: faixa "fechados por enquanto", nenhum botão; (g) 390 px sem rolagem lateral, botões com toque confortável,
nada "pula" ao carregar (mesma altura antes e depois da hidratação). `view-source:` da matéria não tem nome nem avatar do admin.

### Fatia 5 — Reportar e moderação (M)
1. `reportar` (+ ocultar com 3) em `escrita.server.ts`, intent na API, `DialogoReportar.tsx`.
2. `moderacao.server.ts`, `app/routes/admin/comentarios.tsx`, item na barra, contador, tipo em `/admin/denuncias`.
3. Testes de banco da moderação.
*Pronto:* com 2 contas de teste liberadas: B reporta o comentário de A → aparece em Denunciados com o motivo; "Ocultar" → na matéria vira
placeholder ou some (até ~3 min no cache para visitantes; na hora para quem está logado); "Reexibir" volta; `admin_log` tem as 2 linhas.

### Fatia 6 — Notificação de resposta (P, opcional; recomendada)
1. Em `comentar`, se houver pai e o autor do pai ≠ quem respondeu e a conta do pai está ativa: `notificar(conn, autorDoPai, { type: "comentario_resposta",
   message: "<nome> respondeu ao seu comentário em “<título até 80>”", link: "<url da matéria>#c-<id novo>" })`, na mesma transação.
2. **Sem enxurrada:** se já existe aviso **não lido** do mesmo tipo com o mesmo link da raiz (`<url>#c-<raiz>`), não cria outro (usar o link da raiz,
   não o da resposta, para agrupar).
3. Quem foi citado com `@` **não** é avisado (fica para depois; evita spam de menções).
4. Teste no `comentarios-db.test.ts`.
*Pronto:* B responde a A → o sino de A ganha 1 e o aviso leva à matéria no comentário; B responde 3 vezes → continua 1 aviso não lido.

### Fatia 7 — Docs e abertura (P)
`README.md` (status, Próximos passos, Pendências), `decisoes.md`, `banco-de-dados.md` (034 e a mudança de "visitas" para o próximo número),
`plano-editar-perfil.md` (a menção à 034), `arquitetura.md` (comentários: HTML público estático + ilha no navegador pela API). Roteiro ao dono
nas Pendências: ligar "Para mim", testar, e ligar "Para todos" quando quiser (decisão 5).

## Testes

**Unitários** (`tests/comentarios-regras.test.ts`): `normalizarTexto` (CRLF, zero-width, 3+ linhas vazias, NFC, trim); `conferirTexto`
(1 e 2 caracteres, 1.000 e 1.001, 21 linhas, 3 links, "aaaa…" 20 vezes); `contarLinks` (`https://x.com`, `www.x.com.br`, `site.ru`, "e.g." não conta);
`chaveTexto` (maiúsculas, acentos e espaços dão a mesma chave); `podeEditar` (14:59 sim, 15:01 não); `montarArvore` (ordem das raízes e respostas,
resposta de resposta sob a raiz, pai inexistente vira raiz, apagado sem respostas some, apagado com resposta vira placeholder sem texto nem autor);
`autorExibido` (excluído, perfil com e sem link, só `post_authors`, nada).

**Catálogo**: `tests/sistemas.test.ts` (17, `comentarios` desligado, portão na 1ª linha de `api.comentarios.ts`); `tests/sistemas-db.test.ts` (17 linhas).

**Banco** (`tests/comentarios-db.test.ts`, `mysql-memory-server` 8.4 + `migrate`, padrão de `tests/sistemas-db.test.ts`): 034 cria as colunas e
copia `likes_count` de curtidas semeadas; `podeComentar` para cada motivo (sem @, sem termos, sem e-mail confirmado, exclusão pedida, suspenso) e ok;
`comentar` grava `origin = 'site'`, `ip_hash`, `content_hash`; matéria em rascunho ou inexistente → erro; pai de outra matéria → erro; resposta de
resposta grava `parent_id` da raiz; intervalo de 15 s, 8 em 10 min, 50 no dia, 5 no dia para conta nova e 100 por IP (com `agora` injetado);
repetição em 24 h; `editar` dentro e fora dos 15 min e por outra conta; `apagar` esvazia o texto, zera e apaga curtidas, e é idempotente;
`curtir` idempotente, contador certo, próprio recusado; `comentariosDaMateria` não mostra oculto/apagado e mostra "Conta excluída" depois de
`anonimizarConta(id, { forcar: true })` (e `post_authors` limpo); `latestComments` sem ocultos; `applySnapshot` com retrato vazio não apaga
`origin = 'site'` (se o teste de conteúdo já monta o retrato, reaproveitar `tests/content.test.ts`); fatia 5: reportar uma vez por conta,
próprio recusado, 20/dia, 3 contas ocultam, ocultar/reexibir/apagar gravam `admin_log` e resolvem denúncias; fatia 6: aviso criado, não duplica
não lido, não avisa a si mesmo.

**Comandos** (sempre de `C:\` maiúsculo; abrir o terminal em `C:\Users\...` e não em `c:\`):
`npx vitest run tests/comentarios-regras.test.ts tests/comentarios-db.test.ts tests/sistemas.test.ts tests/sistemas-db.test.ts` (+ `tests/content.test.ts`,
`tests/sidebar.test.ts`, `tests/conta-db.test.ts` quando a fatia mexer neles), depois `npm run typecheck` e `npm run build`. Suíte completa só se
mexer em algo compartilhado (leva ~35 min).

## Riscos e cuidados

- **Cache:** o loader de `post.tsx` continua sem ler sessão; nada do usuário no HTML. Conferir `curl -sI https://animeprofile.com.br/noticias/<slug>`
  (`public, s-maxage=60`, sem `Set-Cookie`) depois das fatias 2 e 4.
- **Hidratação:** o servidor desenha só a versão estática (curtidas como número, faixa reservada); `useMarcador`, `useViewer` e a API entram depois.
  Não ler `document.cookie` no primeiro render.
- **Atraso visível:** comentário novo ou ocultado leva até ~3 min para refletir para visitantes (CDN) e 5 min na lateral (cache em memória).
  Logados veem na hora pela API. Aceito; está na desc da tela do painel.
- **Importador:** a trava `origin = 'old'` vem na fatia 1, antes de existir qualquer comentário `site`. Não rodar a exportação antiga de novo.
- **Curtidas órfãs:** `post_comment_likes` não tem FK para `post_comments`; apagar sempre limpa as curtidas no código.
- **Exclusão em massa** (`usuarios-excluir.server.ts`) já pula quem tem comentários: continua certo.
- **Dados pessoais:** a API e o HTML nunca levam `author_id`, e-mail, `ip_hash`. O painel mostra `author_id` só para o admin.
- **`post_authors` único `(kind, slug)`:** os comentários novos não escrevem lá (de propósito). Não usar `garantirAutor` do blog aqui.
- **`reports.target_type` é `VARCHAR(16)`:** `post_comment` cabe (12).
- **Abertura x convite:** com o login em "Só a lista", o visitante vê "Entrar para comentar" mas quase ninguém consegue entrar (o `/cadastro` está
  "em breve"). Por isso a recomendação de "Para todos" só com o login em "Todos" (decisão 5).
- **Sistema desligado:** a escrita some (API 404), a leitura continua igual para todos. Nunca pôr o portão no loader da matéria.
- **React Router:** a rota da API entra em `app/routes.ts`; a do painel antes do coringa. `npm run build` antes de cada push.
- **Testes:** Vitest a partir de `C:\` maiúsculo; nada de e-mail real nos testes ou nos docs (repo público).

## Como verificar

- Por fatia: `npm run typecheck`, os testes da fatia (de `C:\`), `npm run build`.
- Produção depois da fatia 1: `schema_migrations` com 034; `SHOW COLUMNS FROM post_comments` com as 9 colunas novas; `SELECT COUNT(*) FROM post_comments WHERE likes_count > 0`
  bate com `SELECT COUNT(DISTINCT comment_id) FROM post_comment_likes` (só os ids que existem em `post_comments`).
- Depois da fatia 4: o critério visual da fatia 4 (1440 e 390 px, claro e escuro), com "Para mim".
- Depois da fatia 5: o roteiro de denúncia com 2 contas de teste; `/admin/denuncias` mostra "Comentário".
- `curl -sI` da matéria sem `Set-Cookie`; `curl -s -o /dev/null -w "%{http_code}" "https://animeprofile.com.br/api/comentarios?post=x"` → 404 com o sistema desligado.

## Fica de fora (de propósito)

- XP, AP Coins e missões por comentar (**ideia futura:** XP pequeno por comentário com teto diário e só depois de 1 curtida de outra conta, para não
  premiar spam; entraria na `economy_config`).
- Comentários do blog (`blog_post_comments`): mesma base serve depois, com `target` próprio.
- Menções com aviso, GIF, imagem, emoji picker, ordenar por "mais curtidos", paginação na API (limite de 500 por matéria basta hoje).
- Turnstile e lista de palavras proibidas (se houver spam real, entram na tela Segurança).
- "Comentários recentes" no perfil `/u/:username` (**ideia opcional**: aba ou bloco com os 5 últimos, só os visíveis, com link para `#c-<id>`; seguir o
  sistema `comentarios`; precisa de cuidado com o HTML público do perfil, que já é cacheado).
- Moderadores (fatia M acima), salvo se o dono pedir.

## Decisões do dono (sem resposta, vale a recomendada)

1. **Links nos comentários:** **recomendado: só texto** (aparecem, mas não são clicáveis). Alternativa: clicáveis com `rel="nofollow ugc noopener"` e
   `target="_blank"` (atrai spam de SEO).
2. **Editar:** **recomendado: até 15 minutos**, com "editado". Alternativa: sem edição (só apagar e escrever de novo).
3. **Ocultar sozinho com denúncias:** **recomendado: sim, com 3 denúncias de contas diferentes** (fica oculto até você revisar). Alternativa: nada some
   sozinho, como no blog.
4. **Moderadores:** **recomendado: não agora** (só você modera; a fatia M fica pronta no plano para quando houver moderador ativo).
5. **Quando abrir para todos:** **recomendado: "Para mim" logo depois da fatia 4 e "Para todos" junto com o login em "Todos"**. Alternativa: "Para
   todos" já com "Só a lista" (só os liberados comentam; visitantes veem "Entrar para comentar").
6. **Aviso de resposta no sino (fatia 6):** **recomendado: sim.** Alternativa: deixar para depois.
