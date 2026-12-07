# Plano: Sistemas com dois interruptores (para mim · para todos) (2026-12-07)

**Status: FEITO em 2026-12-07 (fatias 1 a 7), com as recomendadas das 6 perguntas.** Falta só a conferência visual do dono.
**Mudança pedida pelo dono depois:** sistema desligado NÃO mostra "volta em breve": responde o 404 comum do site, como se não existisse (onde este plano fala de
"404 com `sistemaFechado`" e "volta em breve" para sistema desligado, vale o 404 comum).

Plano temporário, escrito em 2026-12-07 pelo planejador, a pedido do dono:

> Voltar com o item **Sistemas** na barra do `/admin`. O site está voltando por inteiro e os sistemas serão ativados aos poucos
> (ex.: o Blog, que antes era pouco usado). Cada sistema tem **2 interruptores independentes**: (1) **para o admin** (ver como
> está ficando enquanto desenvolve); (2) **para os demais usuários**, ligado só quando o desenvolvimento terminar.

Lista do dono (16 sistemas; menus irmãos entram no sistema pai): Quiz, Otaku TV, Feed, Blog, Figurinhas, Quarto Otaku (com Meu
avatar), Missões, Ranking, Mensagens, Check-in, Meu Perfil, Salvos, Loja, Premium, Indicações, Reportar um problema.

## Objetivo

Um catálogo único dos 16 sistemas no código e uma tela `/admin/sistemas` com dois interruptores por sistema. Menus, páginas, APIs
de escrita, home e sitemaps obedecem ao mesmo estado, **sem quebrar o cache** (HTML público igual para todos) e com a proteção
feita **no servidor**, não só escondendo o menu.

## Contexto (auditoria do que existe hoje)

| Peça | Como decide hoje | Arquivo |
|---|---|---|
| Barra do painel | Lista fixa; "Sistemas" saiu em 06/12 (a chave do login foi para o topo de Usuários) | `app/lib/admin-nav.ts` (comentário da linha 4) |
| Chave do login | `system_config` `contas.abertura` = `fechado`/`lista`/`todos`, cache de 30 s, `podeEntrar()` | `app/server/auth/abertura.server.ts`, `app/components/admin/CartaoAbertura.tsx` (em `/admin/users`), ações em `app/server/admin/contas-admin.server.ts` (gravam em `admin_log`) |
| Menu lateral, gaveta, barra de baixo, rodapé | Constantes em `nav.ts`; item `auth` sai no HTML como texto escondido por CSS (`logado:`), vira link no navegador de quem tem o marcador `ap_logado` | `app/lib/nav.ts`, `app/components/layout/SideNav.tsx`, `BottomNav.tsx`, `Footer.tsx` |
| Menu do usuário e ícones do topo | `USER_MENU` em blocos e `HEADER_ACOES` (check-in, mensagens, sino); estado do usuário por `GET /api/eu` (store `useViewer` em `UserMenu.tsx`) | `app/components/layout/UserMenu.tsx`, `AcoesLogado.tsx`, `app/routes/api.eu.ts` |
| Páginas que não existem | `FEATURE_SOON` (missões, ranking, loja, premium, feed, mensagens...) → `contas-em-breve.tsx`, **200 + noindex**, cache público | `app/routes.ts` linhas 22-26, `app/routes/contas-em-breve.tsx`, `app/components/ContasEmBreveConteudo.tsx` (variante `recurso`) |
| Páginas de conta prontas | Loader chama `obterUsuarioLogado`; sem sessão: "volta em breve" (`/quarto`), aviso (`/check-in`) ou redireciona ao login (`/salvos`). Ficam `no-store` pela regex do `server-app.js` linha 54 | `app/routes/quarto.tsx`, `check-in.tsx`, `salvos.tsx`, `blog-dashboard.tsx`, `blog-editor.tsx` |
| Páginas públicas | Quiz, Otaku TV, Blog (leitura), Figurinhas (catálogo), `/u/:username`: cache público 60 s + SWR 120 s, **não leem sessão** | `server-app.js` linhas 72-77 |
| Prévia "ver como" | Telas do painel em `/admin/users/:id/{quarto,avatar,blog}`, sempre do admin, independentes do login | `app/routes/admin/usuario-*.tsx` |
| SEO | Índice com `sitemap-quiz/blog/figurinhas.xml`; `sitemap-static` lista `/otaku-tv`, `/quiz`, `/blog`, `/figurinhas`; RSS do blog | `app/server/seo/feeds.server.ts` (linhas 28-31 e 43), `app/routes/feeds.ts`, `app/routes/blog-feeds.ts` |
| Home | Seções Quiz (linha 155 e chamada da linha 245), Blog (170), Coleção/Figurinhas (360), Otaku TV (405) | `app/routes/home.tsx` |
| Admin | Só o admin das variáveis `ADMIN_*` (cookie assinado `__ap_admin`) tem papel `admin`; contas do banco entram sem papéis | `app/server/admin/auth.server.ts` (`ADMIN_COOKIE`, `isAdmin`), `app/server/auth/viewer.server.ts` |

**O que falta:** não existe nenhum estado "ligado só para o admin". Hoje só há "existe e está no menu" ou "volta em breve", e
os itens de recursos que não existem aparecem no menu de quem está logado. Não há um lugar único que diga quais rotas, menus e
APIs pertencem a cada parte do site.

**Observação:** o `docs/README.md` (status da linha "Fechar os menus") ainda diz "liberar a própria conta em `/admin/sistemas`",
mas a chave mora em `/admin/users` desde 06/12. Este plano corrige o texto.

## Decisões deste plano (propostas; o dono pode mudar pelas perguntas)

| Ponto | Decisão | Por quê |
|---|---|---|
| Onde guardar | `system_config`, uma linha por sistema: `name = 'sistema.<id>'`, `value = {"admin":bool,"todos":bool}`. Migration 031 só semeia as 16 linhas (`INSERT IGNORE`) | Tabela já existe (001), mesmo padrão de `contas.abertura`; uma linha por sistema = gravação atômica e `updated_at` por sistema |
| "Para todos" inclui o admin | Efetivo para o admin = `admin OR todos`. Na tela, ligar "Para todos" liga "Para mim" junto; com "Para todos" ligado, o "Para mim" fica travado ligado (dica "Inclui você") | Um sistema que todos veem e o admin não vê não faz sentido; os dois continuam guardados separados |
| Quem é "admin" | Só a sessão do admin das variáveis (cookie `__ap_admin`). A conta do banco do dono logada por `ap_session` conta como usuário comum | É o único papel que existe hoje (`papeis: []` para contas do banco) |
| Convívio com a chave do login | São **independentes e se somam**. Sistema decide **o que existe**; a chave decide **quem tem sessão**. Parte pública (ler quiz, blog, catálogo) depende só do sistema; parte de conta depende dos dois | Nada da chave muda; ela continua em `/admin/users` e aparece só como resumo em Sistemas |
| Desligado para todos | Item **some** de todos os menus (nem como texto escondido); página responde **404 + noindex** com o conteúdo "<Nome> volta em breve"; APIs e ações respondem 404; sai do sitemap, do RSS e da home | Honesto para o Google (não indexa casca vazia) e sem beco para a pessoa |
| Ligado só para o admin | Admin vê tudo normal + selo **"Prévia"** no item do menu e faixa azul no topo da página; para os outros, igual a desligado | O dono vê exatamente o que os outros verão quando abrir |
| Cache | Estado público (lista de sistemas "para todos") vem num **loader da raiz**, igual para todos (pode ficar em cache). O que só o admin vê é desenhado **no navegador** com o `/api/eu`. Página de sistema "só admin" lê a sessão **apenas** se o pedido trouxer o cookie `__ap_admin`, e o `server-app.js` marca todo pedido com esse cookie como `private, no-store` | Mantém a regra "página pública não lê sessão" para visitantes e contas |
| Telas do painel | `/admin/blog`, `/admin/quarto`, `/admin/figurinhas`, prévias "ver como" etc. **nunca** fecham pelo interruptor | São ferramentas do admin para desenvolver o sistema |
| Dependências | Só **aviso** (não bloqueia) | O dono pode querer testar fora de ordem |
| Fora do catálogo (sempre ligados) | `/contato`, `/configuracoes` (Editar perfil, Privacidade), `/notificacoes` e o sino, `/login` e afins, `/animes/favoritos`, `/animes/seguindo`, `/cadastro`, `/convite/:code`, `/w/:code`, webhook do Mercado Pago | São núcleo da conta, institucionais ou do cadastro; o webhook nunca pode falhar |
| Estado inicial | A migration reproduz **o que está no ar hoje** (o deploy não muda nada para o público), exceto que os itens de recursos que ainda não existem **saem do menu** (ficam desligados) | Deploy seguro; o dono passa a ligar aos poucos |

## Catálogo dos sistemas (fonte única: `app/lib/sistemas.ts`)

Regras de rota: casamento **por segmento** (`p === r || p.startsWith(r + "/")`), sem `/admin` e sem `.data` (tirar o sufixo antes).
`arquivos` = arquivos de rota que **precisam** chamar o portão (o teste confere). Grupo = bloco da tela `/admin/sistemas`.

| id | Nome | Ícone (lucide) | Grupo | Conta? | Rotas (prefixos) | Arquivos com portão (páginas, ações e APIs) | Menus que ganham `sistema` | SEO e home | Requer | Tela existe | Inicial: mim / todos |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `quiz` | Quiz | `Puzzle` | Descobrir | não | `/quiz` | `routes/quiz-list.tsx`, `routes/quiz.tsx` (loader e action da pontuação) | NAV, BOTTOM_NAV, FOOTER_LINKS | `sitemap-quiz.xml`; `/quiz` no static; home: seção `quiz` e botão da linha 245 | — | sim | ✔ / ✔ |
| `otaku-tv` | Otaku TV | `MonitorPlay` | Descobrir | não | `/otaku-tv` | `routes/otaku-tv.tsx` | NAV, MENU_ATALHOS | `/otaku-tv` no static; home: link da linha 405 | — | sim | ✔ / ✔ |
| `feed` | Feed | `MessagesSquare` | Comunidade | sim | `/feed`, `/explorar` | `routes/contas-em-breve.tsx` (pelo caminho) | NAV, FOOTER_LINKS | — | `perfil` | não | ✘ / ✘ |
| `blog` | Blog | `PenSquare` | Comunidade | leitura não, escrita sim | `/blog` | `blog-list.tsx`, `blog-post.tsx`, `blog-author.tsx`, `blog-taxonomia.tsx`, `blog-feeds.ts`, `blog-editor.tsx`, `blog-dashboard.tsx`, `blog-imagem.ts`, `api.blog-leitor.ts` (rota `/api/blog/leitor`) | NAV, MENU_ATALHOS, FOOTER_LINKS, USER_MENU "Meu blog" | `sitemap-blog.xml`, `/blog/rss.xml`, RSS por autor; `/blog` no static; home: seção `blog` | — | sim | ✔ / ✔ |
| `figurinhas` | Figurinhas | `Sparkles` | Coleção | catálogo não, coleção sim | `/figurinhas` | `figurinhas.tsx`, `figurinha-album.tsx`, `api.eu-colecao.ts` (`/api/eu/colecao`), `api.eu-pacotes.ts` (`/api/eu/pacotes`) | NAV, MENU_ATALHOS, FOOTER_LINKS | `sitemap-figurinhas.xml`; `/figurinhas` no static; home: bloco "Coleção" (linha 360) | — | sim | ✔ / ✔ |
| `quarto` | Quarto Otaku (com Meu avatar) | `Sofa` | Coleção | sim | `/quarto` (inclui `/quarto/avatar`, `/quarto/foto`, `/quarto/avatar/rosto`) | `quarto.tsx`, `quarto-foto.ts`, `quarto-avatar.tsx`, `quarto-rosto.ts` | NAV "Quarto Otaku", USER_MENU "Meu avatar" | — | — | sim | ✔ / ✔ |
| `missoes` | Missões (com Conquistas) | `Award` | Recompensas | sim | `/missoes`, `/conquistas` | `contas-em-breve.tsx` | NAV | — | `checkin` | não | ✘ / ✘ |
| `ranking` | Ranking | `Trophy` | Recompensas | sim | `/ranking` | `contas-em-breve.tsx` | NAV, FOOTER_LINKS | — | `checkin` | não | ✘ / ✘ |
| `mensagens` | Mensagens | `MessageCircle` | Comunidade | sim | `/mensagens` | `contas-em-breve.tsx` | HEADER_ACOES `mensagens` | — | `perfil` | não | ✘ / ✘ |
| `checkin` | Check-in | `CalendarCheck` | Recompensas | sim | `/check-in` | `check-in.tsx` (loader e action) | HEADER_ACOES `checkin` | — (links internos: `EconomiaTopo`, `FaixaDono`, `CheckinTela`) | — | sim | ✔ / ✔ |
| `perfil` | Meu Perfil | `User` | Seu espaço | dono sim, página pública não | `/perfil`, `/u` | `perfil.ts`, `perfil-publico.tsx` | USER_MENU "Meu perfil" | `/u/` já é noindex | — | sim | ✔ / ✔ |
| `salvos` | Salvos | `Bookmark` | Seu espaço | sim | `/salvos` | `salvos.tsx`, `api.salvar.ts` (`/api/salvar`) | USER_MENU "Salvos"; botão `BotaoSalvar.tsx` some | — | — | sim | ✔ / ✔ |
| `loja` | Loja (com Pagamentos e Rubis) | `ShoppingBag` | Loja | sim | `/loja`, `/pagamentos`, `/rubi` | `contas-em-breve.tsx` | USER_MENU "Loja", "Pagamentos" | — | `checkin` | não | ✘ / ✘ |
| `premium` | Premium | `Crown` | Loja | sim | `/premium` | `contas-em-breve.tsx` | USER_MENU "Premium" | — | `loja`, `checkin` | não | ✘ / ✘ |
| `indicacoes` | Indicações | `Gift` | Loja | sim | `/indicacoes`, `/convidar` | `contas-em-breve.tsx` | USER_MENU "Indicações" | — | `checkin` | não | ✘ / ✘ |
| `reportar` | Reportar um problema | `Bug` | Seu espaço | não | — (leva a `/contato`, que nunca fecha) | — | USER_MENU "Reportar um problema" | — | — | sim | ✔ / ✔ |

Notas do catálogo:
- **Loja de pacotes** dentro de `/figurinhas` é do sistema Figurinhas (não da Loja). Os benefícios do Premium de quem já é Premium
  (saves do check-in etc.) continuam valendo com o sistema Premium desligado: o sistema cobre só a página e o menu.
- O webhook `/api/public/payments/*` **nunca** passa pelo portão.
- `FOOTER_LINKS` "Feed", "Ranking" e "Figurinhas" e `HEADER_ACOES` entram na mesma regra dos menus.

Formato do código (`app/lib/sistemas.ts`, sem nada de servidor, pode ir para o navegador):

```ts
export const SISTEMA_IDS = ["quiz", "otaku-tv", "feed", "blog", "figurinhas", "quarto", "missoes", "ranking", "mensagens", "checkin", "perfil", "salvos", "loja", "premium", "indicacoes", "reportar"] as const;
export type SistemaId = (typeof SISTEMA_IDS)[number];
export type EstadoSistema = { admin: boolean; todos: boolean };
export type GrupoSistema = "Descobrir" | "Comunidade" | "Coleção" | "Recompensas" | "Seu espaço" | "Loja";
export type Sistema = {
  id: SistemaId; nome: string; icone: LucideIcon; grupo: GrupoSistema; desc: string;
  conta: "nao" | "parte" | "sim";      // "parte" = leitura pública, escrita com conta
  rotas: string[];                      // prefixos de página e de API
  arquivos: string[];                   // caminhos relativos a app/ que precisam do portão (teste)
  sitemaps?: string[];                  // ex.: ["/sitemap-quiz.xml"]
  fixas?: string[];                     // entradas do sitemap-static, ex.: ["/quiz"]
  requer?: SistemaId[];
  telaExiste: boolean;
  padrao: EstadoSistema;                // igual à migration 031 (o teste confere)
};
export const SISTEMAS: Sistema[] = [/* a tabela acima, na ordem dela */];
export const sistemaPorId: (id: SistemaId) => Sistema;
export function sistemaDaRota(pathname: string): SistemaId | null; // tira ".data" e "/" final; casa por segmento
export function efetivo(e: EstadoSistema): { paraAdmin: boolean; paraTodos: boolean }; // paraAdmin = admin || todos
export function avisosDependencia(estados: Record<SistemaId, EstadoSistema>): Partial<Record<SistemaId, string[]>>;
// ex.: { premium: ["Precisa de Loja ligada para todos."] } — aviso se o sistema está "todos" e o requisito não; ou "admin" e o requisito nem para o admin.
```

`desc` (texto curto na tela): Quiz "Quizzes de personalidade e de conhecimento."; Otaku TV "Vídeos, trailers e aberturas."; Feed
"Publicações da comunidade."; Blog "Leitura pública e escrita de quem tem conta."; Figurinhas "Álbuns, coleção e pacotes.";
Quarto Otaku "Quarto em 3D e o avatar (Meu avatar)."; Missões "Missões e conquistas."; Ranking "Classificação por XP."; Mensagens
"Conversas entre membros."; Check-in "Resgate diário, sequência e baú."; Meu Perfil "Página pública /u/ e a faixa do dono.";
Salvos "Matérias e posts guardados."; Loja "Loja, pagamentos e Rubis."; Premium "Assinatura e benefícios."; Indicações "Convidar
amigos."; Reportar um problema "Atalho do menu do usuário para o Contato.".

## Como cada estado se comporta

| | Desligado (✘/✘) | Só para mim (✔/✘) | Para todos (✔/✔) |
|---|---|---|---|
| Menu (visitante e conta) | some (nem no HTML) | some | aparece (itens `auth` seguem a regra de hoje) |
| Menu (admin) | some | aparece com selo **Prévia** (só no navegador) | aparece normal |
| Página (visitante e conta) | 404 + noindex, conteúdo "<Nome> volta em breve" | igual a desligado | normal (sem tela pronta: "volta em breve" 200 + noindex, como hoje) |
| Página (admin) | igual a visitante | normal + faixa azul "Prévia" no topo | normal |
| Ações e APIs do sistema | 404 para todos | só o admin passa | normal (e a regra de login de hoje) |
| Sitemap, RSS, home | fora | fora | dentro |

**Texto da página fechada** (reusa `ContasEmBreveConteudo` variante `recurso`): título "<Nome> volta em breve", o texto de hoje
("Estamos refazendo esta parte..."), botões de hoje. Status 404, `<meta name="robots" content="noindex">`.

## Design técnico (como cada peça lê o estado)

1. **Servidor (`app/server/sistemas/sistemas.server.ts`):**
   - `lerSistemas(): Promise<Record<SistemaId, EstadoSistema>>`: `SELECT name, value, updated_at FROM system_config WHERE name LIKE 'sistema.%'`,
     cache de 30 s (`cached("sistemas", 30_000, ...)`); id sem linha ou JSON ruim → `padrao` do catálogo; erro de banco → todos os
     `padrao` (registrar `console.error` curto).
   - `sistemasPublicos(): Promise<SistemaId[]>` (os com `todos`).
   - `gravarSistema(id, campo: "admin" | "todos", valor: boolean)`: regra "ligar todos liga admin"; "desligar admin com todos ligado"
     → erro `"Desligue para todos primeiro."`; grava com `INSERT ... ON DUPLICATE KEY UPDATE value = VALUES(value)`; `clearCache()`;
     `admin_log` com `action = 'sistema'`, `detail = {"id","campo","de","para"}` (mesmo `log()` de `contas-admin.server.ts`; mover
     a função `log` para `app/server/admin/log.server.ts` e importar dos dois lugares).
   - `historicoSistemas(limite = 20)` (do `admin_log` com `action = 'sistema'`, mais novo primeiro) e `mudancas()` (`updated_at` por id).
   - `portaoSistema(request, id): Promise<"todos" | "admin">` para **loaders e actions de páginas**: se `todos` → devolve `"todos"`
     **sem ler cookie nem sessão**; se `admin` e `temCookieAdmin(request)` e `await isAdmin(request)` → `"admin"`; senão
     `throw data({ sistemaFechado: id }, { status: 404, headers: { "X-Robots-Tag": "noindex" } })`.
   - `exigirSistemaApi(request, id)`: mesma regra; no lugar do `throw data`, `throw Response.json({ erro: "indisponivel" }, { status: 404, headers: { "Cache-Control": "no-store" } })`.
2. **`app/server/admin/auth.server.ts`:** `export const temCookieAdmin = (r: Request) => new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=`).test(r.headers.get("Cookie") ?? "")` (só presença; quem decide é o `isAdmin`).
3. **`server-app.js`:** logo **antes** do middleware de cache público (linha 72), um middleware: se o pedido traz `__ap_admin=` no
   cookie → `res.setHeader("Cache-Control", "private, no-store")`. O de cache público já pula quem tem `Cache-Control`. Com isso, o
   admin nunca recebe nem gera cópia em cache, e o loader pode ler a sessão dele.
4. **Raiz (`app/root.tsx`):** `export async function loader() { return { sistemas: await sistemasPublicos().catch(() => padroesPublicos()) }; }`
   (não lê `request`); `export function shouldRevalidate({ formMethod, defaultShouldRevalidate }) { return formMethod ? defaultShouldRevalidate : false; }`
   (só recarrega depois de um envio, como o do painel). `ErrorBoundary`: se `isRouteErrorResponse(error) && error.data?.sistemaFechado`,
   desenha `<ContasEmBreveConteudo label={nome} recurso />` com `<title>` "<Nome> volta em breve | Anime Profile" e `<meta name="robots" content="noindex" />`.
5. **`/api/eu`:** só quando `v.papeis` tem `admin`, acrescenta `sistemasAdmin: SistemaId[]` (os com `admin || todos`). Nada novo para os outros.
   Em `UserMenu.tsx`, o tipo `Estado` ganha `sistemasAdmin?: SistemaId[]`.
6. **Navegador (`app/lib/use-sistema.ts`):** `useSistema(id?: SistemaId): { visivel: boolean; previa: boolean }`.
   - `id` indefinido → `{ visivel: true, previa: false }`.
   - `publicos = useRouteLoaderData("root")?.sistemas ?? padroesPublicos()`; se tem `id` → visível, sem prévia.
   - senão, `useViewer()`: se `fase === "pronto"` e `sistemasAdmin?.includes(id)` → `{ visivel: true, previa: true }`; senão invisível.
   - Na hidratação o `useViewer` devolve "carregando" (o servidor nunca desenha item de prévia), então não há diferença entre servidor e navegador.
7. **Menus:** `NavItem`, `UserMenuItem`, `MENU_ATALHOS`, `BOTTOM_NAV`, `HEADER_ACOES` ganham `sistema?: SistemaId`. Componentes
   (`SideNav.tsx` `NavGroups` e `AtalhosGaveta`, `BottomNav.tsx`, `Footer.tsx`, `UserMenu.tsx`, `AcoesLogado.tsx`) filtram por
   `useSistema(item.sistema).visivel` **antes** do resto da lógica (a regra `auth`/`papeis` continua igual). Para cada item, um
   componente pequeno (`<ItemSistema>` ou o próprio `li`) chama o hook; não chamar hook dentro de `.filter`.
8. **Páginas:** cada arquivo da coluna "Arquivos com portão" chama `await portaoSistema(request, "<id>")` na **primeira linha** do
   `loader` e da `action` (antes de sessão e banco); APIs chamam `exigirSistemaApi`. O valor `"admin"` volta no loaderData como
   `previa: true` só se a tela quiser usar; a faixa azul é desenhada pela raiz (item 9), então nenhuma tela precisa mudar além do portão.
   `contas-em-breve.tsx`: `const id = sistemaDaRota(path); if (id) await portaoSistema(request, id);`.
9. **Faixa de prévia (`app/components/layout/FaixaPrevia.tsx`):** na raiz, acima do `<Outlet />` do site (não no `/admin`):
   `const id = sistemaDaRota(pathname); const s = useSistema(id ?? undefined); if (!id || !s.previa) return null;`.
10. **SEO:** `sitemapIndex(now, publicos)` filtra `SITEMAPS` pelos `sitemaps` dos sistemas desligados; `sitemap-static` filtra `fixas`;
    `routes/feeds.ts` responde 404 para o sitemap de sistema não público; `blog-feeds.ts` passa pelo portão (RSS some).
11. **Home (`routes/home.tsx`):** o loader da home já é público; ler `sistemasPublicos()` lá e não montar as seções de Quiz, Blog,
    Coleção e o link da Otaku TV quando o sistema não for público (não consultar o banco dessas seções). O admin não vê prévia na home
    (decisão de simplicidade; a prévia é pelo menu e pela página).

## Design visual

**Direção:** a tela é um painel de controle sóbrio, no kit do `/admin` (cartões com borda fina, um só bloco escuro). Lê-se como uma
lista de luzes: verde = no ar, azul = só você, cinza = desligado. Nada de cores novas; nada de ícones decorativos além do ícone do
sistema. Evitar tabela larga com rolagem lateral no celular.

**Hierarquia:** (1) o bloco escuro com quantos estão no ar / só você / desligados e o estado do login; (2) os grupos com as linhas e
os dois interruptores; (3) por último, "Últimas mudanças".

**Tokens** (todos já existem em `app/app.css`; claro / escuro):
- No ar: `ok` `#1f7a4d` / `#4cc98f`, fundo `ok-soft` `#e8f5ee` / `#15291f`.
- Só você (prévia): `info` `#2558b8` / `#6f9cf0`, fundo `info-soft` `#e9f0fc` / `#18233a`.
- Desligado: `sunken` `#f3f0f0` / `#262626`, texto `ink-soft` `#5f5354` / `#a4a4a4`, borda `line` `#e5dede` / `rgb(46 46 46 / .6)`.
- Aviso de dependência: `warn` `#8a5a00` / `#f0b04a`.
- Fontes e tamanhos: os do kit (`Cabecalho` 1.75rem; nome do sistema `text-[0.95rem] font-bold`; desc `text-[0.8rem] text-ink-soft`;
  rotas `font-mono text-[0.72rem] text-ink-soft`). Raios: cartões 14 px, tile do ícone `rounded-xl`, interruptor pílula.
  Transição 150 ms com `motion-reduce:transition-none`.

**Estrutura de `/admin/sistemas`:**
1. `Cabecalho` "Sistemas", desc "Ligue cada parte do site primeiro só para você, para ver enquanto desenvolve, e depois para todos."
2. Bloco escuro (`rounded-[14px] bg-night p-5 text-night-ink`, o único da tela): linha de 3 números `text-[2rem] font-extrabold tabular-nums`
   com rótulos pequenos em maiúsculas (`text-[0.7rem] tracking-[0.08em] uppercase text-night-ink/70`): "No ar" (n), "Só você" (n),
   "Desligados" (n), em `grid grid-cols-3 gap-3`. Abaixo, `text-[0.9rem] text-night-ink/80`: "Login dos usuários: **Só a lista** · 1
   liberado" + botão-link "Mudar em Usuários" (`inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-4 font-bold hover:bg-white/10`, ícone `Users`).
   Uma linha `text-[0.8rem] text-night-ink/70`: "Para mim: só você vê, com o selo Prévia. Para todos: visitantes e contas. A mudança chega aos visitantes em até 3 minutos (cache)."
3. Um `Cartao` por grupo, na ordem Descobrir, Comunidade, Coleção, Recompensas, Seu espaço, Loja (`titulo` = grupo). Dentro, linhas
   com `divide-y divide-line`.
   - **Linha** (`grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center`):
     - Esquerda (`flex gap-3 min-w-0`): tile do ícone `grid size-10 shrink-0 place-items-center rounded-xl` com cor do estado
       (no ar `bg-ok-soft text-ok`; só você `bg-info-soft text-info`; desligado `bg-sunken text-ink-soft`), ícone `size-5`.
       Texto: nome + `Selo` do estado ao lado ("No ar" `ok`, "Só você" `info`, "Desligado" `neutro`); desc; rotas em mono
       (até 3, depois "+N"); selos pequenos extras `neutro` quando for o caso: "Tela ainda não existe", "Precisa de conta".
       Avisos de dependência embaixo: `flex items-center gap-1.5 text-[0.8rem] text-warn` com `AlertTriangle` 14 px.
     - Direita (`flex items-center justify-between gap-5 md:justify-end`): dois `Interruptor` com rótulo visível à esquerda de cada
       um ("Para mim" com `tom="info"`, "Para todos" com `tom="ok"`); embaixo, alinhado à direita, `text-[0.72rem] text-ink-soft`
       "Mudou em 07/12, 14:32" (ou nada se nunca mudou).
   - Celular (< 768 px): a direita desce para baixo do texto, ocupando a largura, interruptores um em cada ponta.
4. `Cartao` "Últimas mudanças" (`icone={History}`): `Tabela` com Quando (`dd/mm HH:mm`), Sistema, Mudança ("Para todos: desligado → ligado").
   Vazio: `Vazio icone={History} titulo="Nenhuma mudança ainda"`.

**Componente novo `Interruptor` (em `app/components/admin/ui.tsx`):**
```ts
export function Interruptor({ ligado, rotulo, tom = "ok", ocupado, disabled, dica, onMudar }: { ligado: boolean; rotulo: string; tom?: "ok" | "info"; ocupado?: boolean; disabled?: boolean; dica?: string; onMudar: (v: boolean) => void })
```
- `<label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[0.85rem] font-semibold">` + texto do rótulo + `button role="switch" aria-checked={ligado} aria-label={rotulo}`.
- Trilho `relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 motion-reduce:transition-none`:
  ligado `border-transparent bg-ok` (ou `bg-info`); desligado `border-line bg-sunken`.
- Bolinha `grid size-5 place-items-center rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.3)] transition-transform duration-150`:
  `translate-x-1` desligado, `translate-x-6` ligado. `ocupado`: `Loader2 size-3 animate-spin motion-reduce:animate-none text-ink-soft` dentro da bolinha e clique travado.
- `disabled`: `opacity-50 cursor-not-allowed`; `dica` vira `title` (ex.: "Inclui você enquanto estiver ligado para todos").
- Foco: o contorno global de foco (não remover `outline`). Hover: trilho desligado `hover:bg-line`.

**Confirmações (`Confirmar`, já existe):**
- Ligar "Para todos": `tom="primario"`, título "Abrir <Nome> para todos?", texto: "O item aparece no menu de todos e as páginas
  (<rotas>) abrem." + se tiver sitemap: " Entram no sitemap." + se `conta !== "nao"` e o login não estiver em "Todos": " O login está
  em <modo>: quem não pode entrar vê só a parte pública." + se `!telaExiste`: " A tela ainda não existe: as pessoas verão 'volta em
  breve'." + avisos de dependência. Botão "Abrir para todos".
- Desligar "Para todos": `tom="perigo"`, título "Fechar <Nome> para todos?", texto: "Visitantes e contas passam a ver 'volta em
  breve' e o item sai do menu." + se tiver sitemap/páginas públicas: " As páginas saem do sitemap; se ficar fechado por dias, o
  Google tira essas páginas da busca." Botão "Fechar".
- "Para mim": sem confirmação.

**Selo "Prévia" no site:**
- Item do menu lateral/gaveta/menu do usuário: pílula à direita do texto `ml-auto rounded-full bg-info-soft px-1.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.06em] text-info`,
  com `title="Só você vê (Sistemas)"`. Na lateral recolhida (72 px): no lugar da pílula, ponto `absolute right-2 top-2 size-2 rounded-full bg-info ring-2 ring-sidebar`.
- Ícones do topo (`AcoesLogado.tsx`): o mesmo ponto azul no canto do ícone.
- `FaixaPrevia`: `mb-4 flex items-center gap-2 rounded-xl border border-info/40 bg-info-soft px-3 py-2 text-[0.85rem] text-info`, ícone `EyeOff` 16 px,
  texto "**Prévia** · Só você vê <Nome>. Para os outros, esta página mostra 'volta em breve'." e link à direita "Sistemas" (`/admin/sistemas`, `font-bold underline`). Some no `/admin`.

**Reuso:** `Cabecalho`, `Cartao`, `Selo`, `Aviso`, `Confirmar`, `Tabela`, `Vazio`, `Botao` de `app/components/admin/ui.tsx`;
`useFetcher` como no `CartaoAbertura.tsx`; `ContasEmBreveConteudo` (variante `recurso`); `useViewer` e `recarregarViewer` de `UserMenu.tsx`;
`nav-estilo.ts` para as classes de item.

**Estados da tela:** carregando = a tela vem pronta do loader (sem esqueleto); salvando = interruptor `ocupado` e valor otimista
(`fetcher.formData`); erro = volta o valor e `Aviso tom="erro"` no topo "Não deu para salvar. Tente de novo."; sucesso = sem aviso
(o interruptor já mostra), e `recarregarViewer()` para o menu do admin se atualizar.

**Critério de pronto visual:** em 1440 px e 390 px, claro e escuro: só um bloco escuro; 6 cartões de grupo; nenhuma rolagem lateral
em 390 px; os dois interruptores com 44 px de área de toque e rótulo visível; cores verde/azul/cinza batendo com o selo da linha; ao
ligar "Para mim" num sistema desligado, o item aparece no menu do site com "Prévia" depois de recarregar e a página mostra a faixa azul.

## Arquivos afetados

**Novos**
- `db/migrations/031_sistemas.sql`
- `app/lib/sistemas.ts`, `app/lib/use-sistema.ts`
- `app/server/sistemas/sistemas.server.ts`, `app/server/admin/log.server.ts` (a função `log` que hoje está em `contas-admin.server.ts`)
- `app/routes/admin/sistemas.tsx`, `app/components/admin/LinhaSistema.tsx`
- `app/components/layout/FaixaPrevia.tsx`, `app/components/layout/SeloPrevia.tsx`
- `tests/sistemas.test.ts`, `tests/sistemas-db.test.ts`

**Alterados**
- `app/lib/admin-nav.ts` (item de volta), `app/routes.ts` (rota `sistemas` antes do `route("*")`), `app/components/admin/ui.tsx` (`Interruptor`)
- `app/server/admin/auth.server.ts` (`temCookieAdmin`), `app/server/admin/contas-admin.server.ts` (importa `log`), `server-app.js`
- `app/root.tsx` (loader, `shouldRevalidate`, `ErrorBoundary`, `FaixaPrevia`), `app/routes/api.eu.ts`, `app/components/layout/UserMenu.tsx`
- `app/lib/nav.ts` (campo `sistema`), `app/components/layout/SideNav.tsx`, `BottomNav.tsx`, `Footer.tsx`, `AcoesLogado.tsx`, `app/components/BotaoSalvar.tsx`
- Os arquivos de rota da coluna "Arquivos com portão", `app/routes/contas-em-breve.tsx`, `app/components/ContasEmBreveConteudo.tsx` (se precisar de `label` vindo de fora)
- `app/server/seo/feeds.server.ts`, `app/routes/feeds.ts`, `app/routes/home.tsx`
- `tests/nav.test.ts`
- Docs: `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md` (031), `docs/arquitetura.md` (regra do cookie do admin e do portão)

## Migration 031

```sql
-- 031: interruptores dos sistemas (docs/plano-sistemas-interruptores.md). Uma linha por sistema em system_config.
-- "admin" = o admin das variáveis vê (prévia); "todos" = visitantes e contas. Valores = o que estava no ar em 2026-12-07.
INSERT IGNORE INTO system_config (name, value) VALUES
  ('sistema.quiz',       '{"admin":true,"todos":true}'),
  ('sistema.otaku-tv',   '{"admin":true,"todos":true}'),
  ('sistema.feed',       '{"admin":false,"todos":false}'),
  ('sistema.blog',       '{"admin":true,"todos":true}'),
  ('sistema.figurinhas', '{"admin":true,"todos":true}'),
  ('sistema.quarto',     '{"admin":true,"todos":true}'),
  ('sistema.missoes',    '{"admin":false,"todos":false}'),
  ('sistema.ranking',    '{"admin":false,"todos":false}'),
  ('sistema.mensagens',  '{"admin":false,"todos":false}'),
  ('sistema.checkin',    '{"admin":true,"todos":true}'),
  ('sistema.perfil',     '{"admin":true,"todos":true}'),
  ('sistema.salvos',     '{"admin":true,"todos":true}'),
  ('sistema.loja',       '{"admin":false,"todos":false}'),
  ('sistema.premium',    '{"admin":false,"todos":false}'),
  ('sistema.indicacoes', '{"admin":false,"todos":false}'),
  ('sistema.reportar',   '{"admin":true,"todos":true}');
```
Texto JSON como string (o banco de produção já foi MariaDB: nada de `CAST(? AS JSON)`). Não precisa desfazer: apagar as linhas
volta aos padrões do código.

## Estado inicial recomendado (por quê)

| Sistema | Mim / Todos | Situação hoje |
|---|---|---|
| Quiz, Otaku TV | ✔ / ✔ | Públicos e indexados desde novembro |
| Blog | ✔ / ✔ | Leitura pública e indexada; escrita testada pelo dono em 03/12 (ver pergunta 1) |
| Figurinhas | ✔ / ✔ | Catálogo público; coleção e pacotes prontos (economia etapa 2) |
| Quarto Otaku | ✔ / ✔ | Pronto atrás do login (entregas 1 a 5 e voxel); visitas seguem com `VISITAS_ABERTAS = false` |
| Check-in | ✔ / ✔ | Pronto (etapa 2); valores reais do dump ainda a conferir (ver pergunta 2) |
| Meu Perfil, Salvos | ✔ / ✔ | Prontos em 06/12 |
| Reportar um problema | ✔ / ✔ | Leva ao Contato |
| Feed, Missões, Ranking, Mensagens, Loja, Premium, Indicações | ✘ / ✘ | Não existem; hoje aparecem no menu de quem entra e levam a "volta em breve". **Muda:** saem do menu |

Enquanto o login estiver em "Só a lista", "para todos" num sistema de conta só alcança as contas liberadas.

## Fatias (na ordem; uma por commit)

Cada fatia: `npm run typecheck`, `npm test` (a partir de `C:\` maiúsculo), `npm run build`, commit e push. Migration roda no deploy;
o Claude confere `schema_migrations` e o log do Coolify.

### Fatia 1 — Catálogo e campo `sistema` nos menus (P), sem mudança visível
1. Criar `app/lib/sistemas.ts` com a tabela do catálogo, `sistemaDaRota`, `efetivo`, `avisosDependencia`, `padroesPublicos()`.
2. `app/lib/nav.ts`: acrescentar `sistema` aos itens (NAV: Quiz, Otaku TV, Feed, Blog, Figurinhas, Quarto Otaku, Missões, Ranking;
   BOTTOM_NAV: Quiz; MENU_ATALHOS: Otaku TV, Blog, Figurinhas; HEADER_ACOES: checkin, mensagens; USER_MENU: Meu perfil, Meu avatar,
   Meu blog, Salvos, Loja, Premium, Pagamentos (`loja`), Indicações, Reportar um problema (`reportar`); FOOTER_LINKS: Feed, Blog,
   Ranking, Figurinhas, Quiz). Itens fora do catálogo ficam sem o campo.
3. `tests/sistemas.test.ts`: 16 ids únicos; rotas sem sobreposição entre sistemas; `sistemaDaRota` (`/quiz/x` → quiz, `/quiz.data` → quiz,
   `/quartos` → null, `/blog/u/ana` → blog, `/admin/blog` → null, `/contato` → null, `/u/ana` → perfil, `/conquistas` → missoes);
   `requer` com ids válidos e sem ciclo; **padrões iguais aos da migration 031** (ler o arquivo SQL e comparar); todo item de menu
   com `to` cumpre `item.sistema === sistemaDaRota(item.to)` (exceção explícita: "Reportar um problema", `to: "/contato"`, `sistema: "reportar"`);
   cada arquivo em `arquivos` existe.
*Pronto:* testes passam; o site não muda.

### Fatia 2 — Migration 031, servidor e cache do admin (M), sem mudança visível
1. `db/migrations/031_sistemas.sql` (acima).
2. `app/server/admin/log.server.ts` com a função `log` (mover de `contas-admin.server.ts`, que passa a importar).
3. `app/server/sistemas/sistemas.server.ts` (item 1 do design técnico) e `temCookieAdmin` em `auth.server.ts`.
4. `server-app.js`: middleware do cookie do admin antes do cache público (item 3).
5. `tests/sistemas-db.test.ts` (banco de verdade, padrão de `tests/auth-db.test.ts`, `mysql-memory-server` 8.4): a migration cria as
   16 linhas iguais aos padrões; `lerSistemas` com uma linha apagada devolve o padrão; JSON quebrado devolve o padrão;
   `gravarSistema("feed","todos",true)` deixa `{admin:true,todos:true}`; desligar admin com todos ligado dá o erro; `admin_log` ganha
   a linha `sistema` com `de`/`para`; depois de gravar, `lerSistemas` já devolve o novo (cache limpo); `portaoSistema`: sistema "todos"
   num pedido **sem cookie** devolve `"todos"`; "só admin" sem cookie lança 404 com `sistemaFechado`; "só admin" com o cookie do
   admin (gerar com `login()` de `auth.server.ts` usando `ADMIN_EMAIL`/`ADMIN_PASSWORD_HASH` de `hashPassword` em `app/server/admin/hash.ts`)
   devolve `"admin"`; cookie `__ap_admin=lixo` lança 404; `exigirSistemaApi` lança `Response` 404 JSON.
*Pronto:* `schema_migrations` com 031 na produção; `curl -sI https://animeprofile.com.br/` igual a antes (cache público);
`curl -sI -H "Cookie: __ap_admin=x" https://animeprofile.com.br/` com `Cache-Control: private, no-store`.

### Fatia 3 — Tela `/admin/sistemas` (M)
1. `app/lib/admin-nav.ts`: no grupo "Sistema", primeiro item: `{ label: "Sistemas", href: "/admin/sistemas", icon: ToggleRight, desc: "Ligar cada parte do site para você (prévia) e para todos.", papeis: ADMIN, pronto: true }`;
   atualizar o comentário do topo ("Sistemas voltou em 2026-12-07: interruptores por sistema; a chave do login segue em Usuários").
2. `app/routes.ts`: `route("sistemas", "routes/admin/sistemas.tsx")` dentro do painel, **antes** de `route("*")`.
3. `Interruptor` em `ui.tsx` (e trocar o comentário da linha 3, que cita "Interruptor" como futuro).
4. `routes/admin/sistemas.tsx`: `loader` com `requireAdmin`, `lerSistemas`, `mudancas`, `historicoSistemas`, `resumoAbertura()`;
   `action` com `requireAdmin` + `zod` (`intent: "mudar"`, `id` em `SISTEMA_IDS`, `campo`, `valor`), devolve `{ ok, msg }`.
   `LinhaSistema.tsx` com o desenho acima (um `useFetcher` por linha, valor otimista, confirmações).
*Pronto:* em 1440 e 390 px, claro e escuro, igual ao "Critério de pronto visual"; mudar um interruptor aparece em "Últimas mudanças".
Nada muda no site ainda (ninguém lê o estado).

### Fatia 4 — Menus obedecem (M), primeira mudança visível
1. `root.tsx`: `loader` e `shouldRevalidate` (item 4).
2. `api.eu.ts`: `sistemasAdmin` só para admin; `UserMenu.tsx`: tipo `Estado` com o campo.
3. `app/lib/use-sistema.ts` (item 6) e `SeloPrevia.tsx`.
4. Filtrar em `SideNav.tsx` (`NavGroups`, `AtalhosGaveta`), `BottomNav.tsx`, `Footer.tsx`, `UserMenu.tsx`, `AcoesLogado.tsx`;
   `BotaoSalvar.tsx` some com `salvos` invisível. Grupo da lateral que ficar sem itens visíveis some (como hoje).
5. Na tela de Sistemas, depois de um `ok`, chamar `recarregarViewer()`.
*Pronto:* visitante (janela anônima): Feed, Missões e Ranking não aparecem nem no código-fonte (`view-source:` sem "Missões");
admin: ligar "Para mim" em Ranking → recarregar → "Ranking" com "Prévia" na lateral; desligar → some. `curl -sI /` sem `Set-Cookie`.

### Fatia 5 — Portões nas páginas e APIs (M)
1. `portaoSistema` na primeira linha dos `loader`/`action` de cada arquivo da coluna "Arquivos com portão"; `exigirSistemaApi`
   nas APIs (`api.eu-colecao.ts`, `api.eu-pacotes.ts`, `api.salvar.ts`, `api.blog-leitor.ts`, `blog-imagem.ts`, `quarto-foto.ts`, `quarto-rosto.ts`).
2. `contas-em-breve.tsx`: portão pelo caminho.
3. `root.tsx`: `ErrorBoundary` com o caso `sistemaFechado`; `FaixaPrevia` acima do `<Outlet />` do site.
4. Teste de guarda em `tests/sistemas.test.ts`: o texto de cada arquivo em `arquivos` contém `portaoSistema(request, "<id>")` ou `exigirSistemaApi(request, "<id>")`.
*Pronto:* com Feed "só para mim": anônimo em `/feed` → 404 com "Feed volta em breve" e `noindex`; admin → página com a faixa azul.
Com Blog desligado para todos (teste local): `/blog` e `/api/blog/leitor` dão 404; `POST` no editor dá 404.

### Fatia 6 — SEO e home (P)
1. `feeds.server.ts`/`feeds.ts`: índice e `sitemap-static` sem os sistemas não públicos; sitemap do sistema desligado → 404.
2. `home.tsx`: seções e links de Quiz, Blog, Coleção e Otaku TV só quando públicos (sem consultar o banco delas quando fora).
3. Teste (em `tests/sistemas-db.test.ts` ou no teste de feeds que existir): com `quiz` desligado, `sitemapIndex` não lista `/sitemap-quiz.xml`.
*Pronto:* local, com Quiz desligado: `/sitemap.xml` sem o quiz, home sem a seção; religado, volta em até 30 s (local sem cache público).

### Fatia 7 — Docs (P)
`README.md` (status, Próximos passos, Pendências), `decisoes.md`, `banco-de-dados.md` (031), `arquitetura.md` (regra: página pública
só lê sessão pelo portão, e só com o cookie do admin; o `server-app.js` marca esses pedidos como `private, no-store`).

## Riscos e cuidados

- **Cache:** o portão só lê sessão com o cookie `__ap_admin`, e o middleware novo do `server-app.js` garante `no-store` nesses pedidos.
  Nunca chamar `getViewer`/`obterUsuarioLogado` antes do portão em página pública. Conferir com `curl -sI` nas duas formas (com e sem o cookie).
- **Atraso:** a mudança chega aos visitantes em até ~3 min (cache de 30 s do servidor + 60 s + 120 s de SWR). O admin vê na hora (sem cache).
- **Ordem do `server-app.js`:** o middleware do cookie fica **depois** dos estáticos (`/assets`, `/fonts`, `/media`) e **antes** do cache
  público. Não pôr `no-store` em `/assets`.
- **Hidratação:** o servidor nunca desenha item de prévia; o hook não pode ler `document` no primeiro render.
- **Hooks dentro de listas:** chamar `useSistema` num componente por item, não dentro de `.filter`.
- **Raiz:** o `loader` da raiz não pode lançar (usa `.catch` com os padrões), senão o site inteiro cai junto com o banco.
- **`shouldRevalidate`:** sem ele, o loader da raiz roda a cada clique (custa pouco por causa do cache, mas é à toa).
- **Rotas `.data`:** `sistemaDaRota` tira `.data` do fim; `routePath(request)` onde o loader usar o caminho.
- **Fechar sistema indexado** (Quiz, Blog, Figurinhas, Otaku TV): 404 tira as páginas do Google em dias. A confirmação avisa; reabrir
  devolve com o sitemap, mas a posição na busca pode demorar a voltar.
- **Webhook do Mercado Pago:** nunca entra em portão.
- **Prévia "ver como" e telas do painel:** não passam pelo portão (o admin desenvolve por elas).
- **Testes:** rodar o Vitest a partir de `C:\` maiúsculo; nada de e-mail real em testes ou docs (repo público).
- **React Router:** `npm run build` antes de cada push; a rota `sistemas` vem antes do coringa do painel.

## Como verificar

- `npm run typecheck`, `npm test` (de `C:\`), `npm run build` em cada fatia.
- Produção depois da fatia 2: `schema_migrations` com 031; `SELECT name, value FROM system_config WHERE name LIKE 'sistema.%'` com 16 linhas.
- `curl -sI https://animeprofile.com.br/quiz` → `Cache-Control: public, max-age=0, s-maxage=60...`, sem `Set-Cookie`.
- `curl -sI -H "Cookie: __ap_admin=x" https://animeprofile.com.br/quiz` → `private, no-store`.
- Depois da fatia 5, com Feed "só para mim": `curl -s -o /dev/null -w "%{http_code}" https://animeprofile.com.br/feed` → 404; o HTML tem `noindex`.
- Navegador: janela anônima x admin logado, 1440 e 390 px, claro e escuro: menu lateral, gaveta, barra de baixo, menu do usuário,
  ícones do topo; `/admin/sistemas` conforme o critério visual.

## Perguntas ao dono (nenhuma bloqueia; sem resposta, vale a recomendada)

1. **Blog agora:** a leitura do blog está no ar e indexada. **Recomendado: manter ligado para todos** (deploy não muda nada) e só
   desligar se quiser tirá-lo do ar. Alternativa: "só para mim" até revisar (os posts saem do Google).
2. **Check-in e pacotes antes do login "Todos":** **recomendado:** deixar ligados agora (só as contas liberadas alcançam) e, antes de
   pôr o login em "Todos", conferir os valores do dump; se quiser segurar, pôr Check-in em "só para mim".
3. **Página de sistema desligado:** **recomendado: 404 + noindex** com o texto "volta em breve". Alternativa: 200 + noindex (como hoje
   em "em breve"), que mantém as páginas no índice por mais tempo, mas o Google pode marcar como "soft 404".
4. **Editar perfil, Privacidade, Notificações e o sino:** **recomendado: fora do catálogo** (sempre ligados com o login), porque são
   o núcleo da conta. Alternativa: entrar no sistema "Meu Perfil".
5. **Prévia também na home** (seções de Quiz/Blog/Coleção/Otaku TV para o admin quando "só para mim"): **recomendado: não agora**
   (a home continua 100% igual para todos; a prévia é pelo menu e pela página).
6. **Dependências:** **recomendado: só avisar** (não impedir ligar Premium com a Loja desligada).
