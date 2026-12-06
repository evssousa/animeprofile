# Plano (temporário): design dos menus do painel e do site

Planejado em 2026-12-06. Pedido do dono: "deixe o design dos menus do painel e do site, organizados e bonitos".

## Objetivo

Deixar a barra do painel `/admin` e os menus do site (lateral, gaveta do celular e menu do usuário) com grupos que façam
sentido, um único estilo de item, estados claros (ativo, hover, foco, em construção) e contadores no painel. Nada muda em
rotas, permissões ou no HTML público (cache da CDN).

## Contexto (o que existe hoje e o que está ruim)

**Painel** (`app/lib/admin-nav.ts`, `AdminNav.tsx`, `AdminBottomNav.tsx`, `AdminShell.tsx`):
- 21 itens em **7 grupos**, dois deles com 1 item só (Moderação: Denúncias; Financeiro: Receita). Parece fragmentado.
- Na **lateral do computador** os 6 itens "em construção" (Molduras, Emblemas, Figurinhas, Níveis, Custos, Receita) aparecem
  misturados aos prontos, **com a mesma cara**: o clique leva a uma página de placeholder sem aviso. Na gaveta do celular eles
  já ficam num bloco "Em construção (6)" no fim (bom; levar isso para a lateral).
- O bloco "Anime Profile / Administração" no alto da lateral repete o topo (logo + selo "Painel") e come 60 px.
- O `title` de cada item é "Nome: descrição longa" (tooltip barulhento ao passar o mouse).
- Código duplicado: `Grupos` tem um `renderItem` e uma segunda cópia do mesmo HTML.
- Sem contadores: denúncias abertas, rascunhos do robô e falhas (tarefas, fontes, e-mails) só aparecem entrando na tela.

**Site** (`app/lib/nav.ts`, `SideNav.tsx`, `Header.tsx`, `UserMenu.tsx`, `BottomNav.tsx`):
- Lateral e barra de baixo estão boas (mesmo estilo do painel, que é a base do design abaixo). Ordem dos grupos de logado:
  Recompensas (Missões, Ranking, as duas "volta em breve") vem **antes** de Coleção (Figurinhas, Quarto, que funcionam).
- **Menu do usuário**: 13 itens + Sair em 3 blocos sem título, na ordem do antigo; "Administração" (o item mais usado pelo
  dono) fica no fim. Itens com 44 px também no computador deixam o menu com ~700 px de altura.
- **Gaveta do celular**: o bloco da conta (o menu do usuário inteiro, 14 linhas) fica no meio, depois dos grupos; a gaveta
  vira uma lista enorme para quem está logado.

O estilo de item atual (lateral do site e do painel) é bom e fica como base: fundo `brand-soft`, texto `brand` (no escuro
`glow`) e barrinha de 3 px à esquerda no ativo; `hover:bg-sunken` no resto. Não há paleta nova.

## Direção visual

Painel e site com **o mesmo "esqueleto" de menu**: rótulos de grupo pequenos em caixa alta, itens de 40 px (44 px onde é
toque), ícone Lucide de 20 px, um único jeito de mostrar "ativo". O olho vê primeiro **o item ativo** (único elemento com
cor), depois **os contadores vermelhos** (só onde há ação a fazer), por último os rótulos de grupo e o que está em
construção (cinza, recolhido). Evitar: cores novas, ícones coloridos, selos em todo lugar, sombras nos itens.

## Tokens (todos já existem em `app/app.css`)

| Uso | Classe | Claro | Escuro |
|---|---|---|---|
| Fundo da barra | `bg-surface` + `border-r border-line` | `#ffffff` / `#efe6e6` | `#1b171a` / `#2f282b` |
| Item normal | `text-ink`, ícone `text-ink-soft` | `#1c1414` / `#6e5f5f` | `#f4eff0` / `#ab9d9f` |
| Hover | `bg-sunken`, ícone passa a `text-ink` | `#f4eded` | `#231e21` |
| Ativo | `bg-brand-soft text-brand` (escuro: `dark:text-glow`) + barra 3 px `bg-brand` | `#fbedec` / `#c2352b` | `#3a1b19` / `#ff9a90` |
| Rótulo de grupo | `text-ink-soft`, 0,7rem, 700, `tracking-[0.12em]`, caixa alta | | |
| Contador de ação | `bg-brand text-brand-ink` | `#c2352b` / `#fff` | igual |
| Contador neutro | `bg-sunken text-ink-soft` (no item ativo: `bg-surface text-brand dark:text-glow`) | | |
| Alerta (falha) | ponto `bg-warn` | `#8a5a00` | `#f0b04a` |
| Foco | contorno global azul `#2b5bd7` (já em `app.css`), nos itens com `focus-visible:outline-offset-[-2px]` (para não ser cortado pela rolagem da barra) | | |

- Fonte: Sora (já global). Item: `text-[0.95rem] font-semibold`. Contador: `text-[0.7rem] font-bold tabular-nums`.
- Raios: item `rounded-xl` (12 px); contador `rounded-full`; menu suspenso `rounded-2xl`.
- Espaços: grupos separados por `gap-5` (20 px); itens por `gap-0.5`; padding do item `px-3`, `gap-3` entre ícone e texto.
- Alturas: lateral `h-10` (40 px); gaveta, menu do usuário no celular e barra de baixo: 44 px ou mais.
- Transição: `motion-safe:transition-colors motion-safe:duration-150` nos itens (o "reduzir movimento" global já zera).
- Sombras: só no menu suspenso (a que já existe: `shadow-[0_20px_50px_-20px_rgba(0,0,0,.35)]`).

## Estrutura

### Painel: grupos e ordem (5 grupos, 21 itens, sem mudar `href`, `papeis`, `pronto` nem `exact`)

1. **Visão geral:** Painel, Métricas
2. **Conteúdo:** Posts, Notícias IA, Artigos com IA, Quizzes, Categorias e tags
3. **Comunidade:** Usuários, Denúncias, Blog dos usuários, Quarto otaku
4. **Economia** (os 6 ainda em construção, na ordem em que ficam prontos: etapa 2 primeiro): Figurinhas, Níveis, Custos,
   Molduras, Emblemas, Receita
5. **Sistema:** Segurança, E-mails, Agendamentos, Importação

Saem os grupos "Moderação", "Usuários", "Economia e gamificação" e "Financeiro". Moderador continua vendo Painel e
Denúncias; autor, só Posts (a filtragem `adminNavVisivel` é a mesma).

### Painel: lateral (computador, a partir de 1024 px)

De cima para baixo:
1. (Sai o bloco "Anime Profile / Administração"; o topo escuro já tem logo + selo "Painel".)
2. Lista com rolagem (`FadeScroll`, igual): os grupos **só com os itens prontos**. Grupo sem item pronto some (Economia,
   hoje).
3. Seção **"Em construção"** no fim da lista, separada por `border-t border-line pt-3 mt-1`, como `<details>` fechado; abre
   sozinho se a página atual for um item dele. Some na lateral recolhida (`lg:hidden xl:block xl:mini:hidden`).
4. Pé (igual ao de hoje): cartão da conta e botão "Recolher menu".

Recolhida (72 px, de 1024 a 1279 px sempre e a partir de 1280 px quando escolhido): só ícones centrados, traço de 32 px
entre grupos (já existe), contador vira **ponto de 8 px** no canto do ícone.

### Painel: gaveta (abaixo de 1024 px) e barra de baixo

- Gaveta: cabeçalho escuro com logo **+ selo "Painel"** (igual ao topo) e o X; mesmos grupos e a mesma seção "Em
  construção" (itens com 44 px); pé com conta e "Ver o site" (igual).
- Barra de baixo: os mesmos 4 itens (Painel, Posts, Notícias IA, Usuários) + Menu. Item com contador ganha ponto no ícone;
  o botão Menu ganha ponto `bg-brand` se houver contador num item que **não** está na barra (ex.: Denúncias).

### Site: lateral e gaveta

- Grupos (dados em `NAV`): **Descobrir** (Início, News, Animes, Otaku TV, Quiz), **Comunidade** (Blog, Feed), **Coleção**
  (Figurinhas, Quarto Otaku), **Recompensas** (Missões, Ranking), **Equipe** (Administração). Só muda a posição de Coleção
  (sobe para antes de Recompensas): o que funciona vem antes do que ainda é "volta em breve". Visitante continua vendo
  Descobrir + Blog.
- Sem selo "em breve" (decisão de 2026-11-19, mantida; ver pergunta 2).
- Gaveta do celular, nova ordem (abaixo de 1024 px): cabeçalho → **cartão da conta (logado)** → busca → atalhos 2 × 2 → grupos
  → instalar o app → tema e links. Na faixa 1024–1279 px (gaveta pelo ☰ do topo) a mesma ordem, sem os atalhos (como hoje).
- O cartão da conta na gaveta é **recolhível**: fechado mostra avatar 40 px, nome, legenda e uma seta; aberto mostra os blocos
  do menu do usuário (itens de 44 px) e Sair.

### Site: menu do usuário (topo e gaveta)

Blocos com título (os títulos vêm dos dados), na ordem:

| Bloco | Itens |
|---|---|
| (só equipe, logo abaixo do cabeçalho do menu) | Administração, com selo "Equipe" à direita |
| **Seu espaço** | Meu perfil, Meu avatar, Meu blog, Salvos |
| **Conta** | Editar perfil, Privacidade e dados, App e notificações |
| **Loja** | Loja, Premium, Pagamentos, Indicações |
| (sem título, depois de uma linha) | Reportar um problema, Sair |

Mesmos 13 itens e destinos de hoje; muda só a ordem e os títulos (ver pergunta 1). Itens com 40 px no computador e 44 px
abaixo de 1024 px.

### O que não muda

Topo do site (`Header.tsx`: busca, "Agora", pílulas da equipe, ações de logado, economia), barra de baixo do site
(`BottomNav.tsx`), atalhos da gaveta (`MENU_ATALHOS`), rotas, permissões, `ROTAS_SEM_BARRA`, `ADMIN_BOTTOM_CANDIDATOS`, e o
HTML público (itens de logado continuam sem `href` e escondidos por CSS).

## Componentes (estados e acabamento)

### `ItemMenu` do painel (um componente só, substitui as duas cópias em `AdminNav.tsx`)

| Estado | Aparência |
|---|---|
| Normal | `text-ink`, ícone `text-ink-soft` |
| Hover | `bg-sunken`, ícone `text-ink` (classe `group` no link, `group-hover:text-ink` no ícone) |
| Foco (teclado) | contorno azul global, `focus-visible:outline-offset-[-2px]` |
| Ativo | `bg-brand-soft text-brand dark:text-glow`, barra 3 px `before:` à esquerda, `aria-current="page"` (já existe) |
| Em construção | dentro da seção recolhida; texto `text-ink-soft`, ícone `opacity-70`; hover e ativo iguais aos outros |
| Com contador | pill à direita (`ml-auto`); na lateral recolhida, ponto no ícone |
| `title` | só o nome do item (dica na lateral recolhida); a descrição longa sai do `title` (continua nos dados) |

### `Contador` (painel)

- **Ação** (denúncias abertas): `inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[0.7rem] font-bold text-brand-ink tabular-nums`; acima de 99 mostra "99+".
- **Neutro** (rascunhos do robô para revisar): mesma forma com `bg-sunken text-ink-soft`; no item ativo `bg-surface text-brand dark:text-glow`.
- **Alerta** (fonte do robô com 3+ falhas, tarefa com erro em 24 h, e-mail que falhou em 24 h): ponto `size-2 rounded-full bg-warn`. Alerta tem prioridade sobre o número neutro no mesmo item.
- Visível com `aria-hidden`; o texto para leitor de tela vai dentro do link: `<span className="sr-only">, 3 abertas</span>`.
- Lateral recolhida: a pill some (`lg:hidden xl:inline-flex xl:mini:hidden`) e aparece o ponto sobre o ícone:
  `absolute top-2 left-[calc(50%+4px)] hidden size-2 rounded-full ring-2 ring-surface lg:block xl:hidden xl:mini:block`
  (`bg-brand` para ação e neutro, `bg-warn` para alerta). No item ativo o anel é `ring-brand-soft`.
- Sem contador (zero ou erro de banco): nada aparece. Nunca mostrar "0".

### Seção "Em construção" (painel)

- `<details>` com `summary` sem marcador (`list-none [&::-webkit-details-marker]:hidden`), altura `h-9`, `px-3`, mesmo
  estilo do rótulo de grupo; à esquerda ícone `Hammer` 14 px; à direita a contagem em pill `bg-sunken px-1.5 rounded-full
  tracking-normal tabular-nums` e `ChevronDown` 14 px que gira 180° aberto (`group-open/obra:rotate-180`, com
  `motion-safe:transition-transform`). Hover no summary: `text-ink`.
- `open` quando a rota atual é um item dela; usar `key={String(aberto)}` no `<details>` para o estado acompanhar a navegação.

### Menu do usuário (`UserMenu.tsx`)

- Gatilho no topo: igual ao de hoje.
- Painel: `w-[min(18rem,calc(100vw-2rem))]`, `rounded-2xl border border-line bg-surface p-1.5`, sombra atual, abre com
  `motion-safe:animate-[ap-pop_150ms_ease-out]` (o keyframe `ap-pop` já existe em `app.css`).
- Cabeçalho: avatar 40 px, nome em 700, legenda `text-[0.8rem] text-ink-soft` (igual).
- Linha "Administração" (só equipe, por `podeVer`): item normal com ícone `text-brand dark:text-glow` e, à direita, selo
  `rounded-full bg-brand-soft px-2 py-0.5 text-[0.68rem] font-bold text-brand dark:text-glow` "Equipe".
- Título de bloco: `px-3 pt-2.5 pb-1 text-[0.68rem] font-bold tracking-[0.12em] text-ink-soft uppercase`, com `aria-hidden`;
  o bloco é `<div role="group" aria-label="Seu espaço">`.
- Item: `flex h-10 max-lg:h-11 w-full items-center gap-3 rounded-xl px-3 text-[0.95rem] font-semibold hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none`, ícone 18 px `text-ink-soft`.
- Sair: igual (vermelho). Teclado (setas, Home, End, Esc): igual ao de hoje, continua pegando `[role="menuitem"]`.
- Carregando: o círculo pulsando de hoje. Erro: some (como hoje, volta o "Entrar").

### Cartão da conta na gaveta (`UserMenuDrawer`)

- `<details className="group/conta mx-3 rounded-2xl border border-line">`; `summary` (`list-none`, `min-h-14`, `px-3 py-2`,
  `flex items-center gap-3`): avatar 40 px, nome + legenda, `ChevronDown` 18 px à direita que gira aberto.
- Aberto: `border-t border-line p-1.5` com os mesmos blocos do menu do usuário (itens de 44 px).
- Carregando: o mesmo esqueleto de hoje (círculo `animate-pulse`). Continua `hidden logado:block!`.

## Reuso

- Estilo atual dos itens: `SideNav.tsx` linhas 48–54 (vira a base da classe compartilhada).
- `FadeScroll` e `useSidebarMini` (`SideNav.tsx`), variantes `mini:`, `logado:`, `equipe:` (`app/app.css`).
- `ThemeToggle`, `Logo`, o selo "Painel" do `AdminShell.tsx` (linha 29).
- Keyframe `ap-pop` (`app/app.css`).
- Consultas que já existem (copiar o SQL, sem importar os módulos grandes): denúncias abertas
  (`social.server.ts` linha 303), rascunhos do robô e fontes falhando (`robot/painel.server.ts` linhas 243–297), erros de
  tarefa (`painel-leitura.server.ts` linha 46), falhas de e-mail (`painel-leitura.server.ts` linha 24).

## Arquivos afetados

| Arquivo | Fatia |
|---|---|
| `app/lib/admin-nav.ts` | 1, 3 |
| `tests/admin-nav.test.ts` | 1, 3 |
| `app/components/layout/nav-estilo.ts` (novo) | 2 |
| `app/components/admin/AdminNav.tsx` | 1, 2, 3 |
| `app/components/admin/AdminShell.tsx` | 2, 3 |
| `app/components/admin/AdminBottomNav.tsx` | 3 |
| `app/components/layout/SideNav.tsx` | 2 |
| `app/server/admin/contadores-menu.server.ts` (novo) | 3 |
| `app/routes/admin/layout.tsx` | 3 |
| `app/lib/nav.ts` | 4 |
| `app/components/layout/UserMenu.tsx` | 4 |
| `app/components/layout/Header.tsx` (só `MobileMenu`) | 4 |
| `app/routes/contas-em-breve.tsx` | 4 |
| `tests/nav.test.ts` | 4 |
| `docs/design.md`, `docs/README.md`, `docs/decisoes.md` | 5 |

## Passos

Uma fatia por commit; em cada uma: `npm run typecheck`, `npm test` (a partir de `C:\` maiúsculo) e `npm run build` antes do push.

### Fatia 1: painel, grupos novos (dados; muda só a ordem na tela)

1. Em `app/lib/admin-nav.ts`, reescrever `ADMIN_NAV` com os 5 grupos e a ordem da seção "Estrutura" (copiar os objetos de
   item como estão, só mudando de grupo/posição). Atualizar o comentário do topo (grupos de 2026-12-06).
2. Mover `separarEmConstrucao` de `AdminNav.tsx` para `app/lib/admin-nav.ts` (mesma assinatura) e importar de lá no
   `AdminNav.tsx`.
3. Em `tests/admin-nav.test.ts`: grupos esperados `["Visão geral", "Conteúdo", "Comunidade", "Economia", "Sistema"]`; lista de
   prontos `["Painel", "Métricas", "Posts", "Notícias IA", "Artigos com IA", "Quizzes", "Categorias e tags", "Usuários",
   "Denúncias", "Blog dos usuários", "Quarto otaku", "Segurança", "E-mails", "Agendamentos", "Importação"]`; o título do `it`
   acompanha. Novo teste: `separarEmConstrucao(adminNavVisivel(["admin"]))` dá `construcao` = Figurinhas, Níveis, Custos,
   Molduras, Emblemas, Receita, e `prontos` sem o grupo Economia. Os testes de papéis e da barra de baixo não mudam.
   **Verificar:** `npm test` verde; no `/admin` a barra aparece na ordem nova.

### Fatia 2: painel e site, um estilo de item

4. Criar `app/components/layout/nav-estilo.ts` com strings **literais e completas** (o Tailwind precisa enxergar cada
   classe; nada de montar nome de classe por partes):
   - `ROTULO_GRUPO = "px-3 pb-1 text-[0.7rem] font-bold tracking-[0.12em] text-ink-soft uppercase"`
   - `RAIL_TEXTO = "lg:sr-only xl:not-sr-only xl:mini:sr-only"` e `RAIL_ITEM = "lg:justify-center lg:px-0 xl:justify-start xl:px-3 xl:mini:justify-center xl:mini:px-0"`
   - `classeItem(ativo: boolean, toque = false)`: `group relative flex items-center gap-3 rounded-xl px-3 text-[0.95rem] font-semibold focus-visible:outline-offset-[-2px] motion-safe:transition-colors motion-safe:duration-150` + `h-11` (toque) ou `h-10` + a parte do ativo (`bg-brand-soft text-brand before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:rounded-full before:bg-brand dark:text-glow`) ou do normal (`text-ink hover:bg-sunken`).
   - `classeIcone(ativo: boolean)`: `size-5 shrink-0` + (`""` ou `text-ink-soft group-hover:text-ink`).
5. `AdminNav.tsx`: trocar `Grupos` por um `ItemMenu({ item, ativo, rail, toque, emObra, onNavigate })` único usando o
   `nav-estilo.ts`; `title={item.label}`; grupos com `gap-5` e `ROTULO_GRUPO`. Lateral e gaveta passam a usar
   `separarEmConstrucao`: grupos prontos em cima e a seção "Em construção" (`<details>`, especificação acima) no fim, nas
   duas. Na gaveta, itens com `toque` (44 px). Apagar `Marca` e o `renderItem` duplicado.
6. `AdminShell.tsx`: no cabeçalho da gaveta, depois do `<Logo />`, o mesmo selo "Painel" do topo (copiar o `<span>` da
   linha 29, dentro de um `div flex items-center gap-3`).
7. `SideNav.tsx` (`NavGroups`): usar `classeItem`, `classeIcone`, `ROTULO_GRUPO`, `RAIL_TEXTO`, `RAIL_ITEM`; `gap-5` entre
   grupos; na variante `drawer`, `toque = true`. **Não mexer** em `VISIVEL_LOGADO`/`VISIVEL_EQUIPE`/`VISIVEL_ADMIN` nem no
   `<span aria-hidden>` sem link (o teste do HTML público procura `hidden logado:block` e `hidden equipe:block`).
   **Verificar:** `tests/menu-lateral.test.tsx` verde; lateral do site igual à de antes a olho (só 4 px a mais entre grupos);
   no `/admin` a 1440 px, "Em construção (6)" fechado no fim; a 1100 px, só ícones, sem a seção; abrir `/admin/molduras` e
   ver a seção aberta com o item ativo.

### Fatia 3: painel, contadores

8. Em `app/lib/admin-nav.ts`: tipos
   `ContadorMenu = { tipo: "acao" | "neutro"; n: number; texto: string } | { tipo: "alerta"; texto: string }` e
   `ContadoresMenu = Partial<Record<string, ContadorMenu>>` (chave = `href`), e `formatarContador(n)` ("99+" acima de 99).
   Testes: `formatarContador(7)` = "7", `(100)` = "99+".
9. Criar `app/server/admin/contadores-menu.server.ts` com `contadoresBarraPainel(papeis: string[]): Promise<ContadoresMenu>`:
   - sem banco (`hasDatabase()` de `../db.server`) devolve `{}`; cada consulta com `.catch(() => 0)`, nunca lança;
   - guarda o resultado 30 s em memória (uma variável por "é admin" sim/não), para não consultar a cada clique;
   - moderador (sem admin): só denúncias. Admin: as 5 consultas em `Promise.all`:
     `SELECT COUNT(*) AS n FROM reports WHERE status = 'aberta'`;
     `SELECT COUNT(*) AS n FROM posts WHERE origin = 'robo' AND status = 'draft'`;
     `SELECT COUNT(*) AS n FROM ai_news_sources WHERE active = 1 AND fail_streak >= 3`;
     `SELECT COUNT(DISTINCT job) AS n FROM cron_runs WHERE status = 'error' AND started_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR`;
     `SELECT COUNT(*) AS n FROM email_log WHERE status = 'falhou' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR`;
   - monta: `/admin/denuncias` → ação "N abertas"; `/admin/ai-news` → alerta "N fontes com falha" se houver, senão neutro
     "N rascunhos para revisar"; `/admin/agendamentos` → alerta "tarefa com erro nas últimas 24 h"; `/admin/emails` → alerta
     "e-mail com falha nas últimas 24 h". Zero = sem chave.
10. `app/routes/admin/layout.tsx`: o loader devolve também `contadores` (depois do `requireAdmin`); o componente passa
    `contadores` ao `AdminShell`, que repassa a `AdminNav`, `AdminNavGaveta` e `AdminBottomNav` (prop opcional, padrão `{}`).
11. `AdminNav.tsx`: componente `Contador` (especificação acima) dentro do `ItemMenu`, mais o `sr-only`. O resumo da seção
    "Em construção" não leva contador.
12. `AdminBottomNav.tsx`: ponto `absolute top-2 left-[calc(50%+6px)] size-2 rounded-full ring-2 ring-surface` (`bg-brand` ou
    `bg-warn`) no ícone do item com contador, com `sr-only` do texto; no botão Menu, ponto `bg-brand` e `sr-only` "(há avisos)"
    se existir contador em `href` fora dos 4 itens da barra.
    **Verificar:** com uma denúncia aberta no banco local, pill vermelha "1" em Denúncias (lateral aberta), ponto na
    recolhida e no Menu da barra de baixo a 390 px; com tudo zerado, nada aparece; derrubar o banco local e ver o painel
    abrir sem contadores.

### Fatia 4: site, menu do usuário e gaveta

13. `app/lib/nav.ts`: em `NAV`, mover o grupo Coleção para antes de Recompensas. Trocar `USER_MENU` para blocos com título:
    `export type UserMenuBloco = { titulo?: string; itens: UserMenuItem[] }` e `USER_MENU: UserMenuBloco[]` na ordem da tabela
    "Site: menu do usuário" (o bloco de Administração primeiro, sem título, com `papeis: EQUIPE`; o último sem título com
    "Reportar um problema"). Exportar `USER_MENU_ITENS = USER_MENU.flatMap((b) => b.itens)`.
14. `app/routes/contas-em-breve.tsx`: trocar `USER_MENU.flat()` por `USER_MENU_ITENS`.
15. `UserMenu.tsx`: `Itens` percorre os blocos (filtrando por `podeVer` e sumindo com bloco vazio), desenha título, a linha de
    Administração com o selo "Equipe", linhas `my-1 h-px bg-line` entre o bloco da equipe e "Seu espaço" e antes do último
    bloco; Sair no fim. Itens `h-10 max-lg:h-11`. Animação `ap-pop` no painel aberto. Mantém `role="menu"`/`menuitem`, o foco
    no primeiro item e as teclas.
16. `UserMenuDrawer`: vira o `<details>` recolhível descrito acima (itens com 44 px), mesmo conteúdo de `Itens`.
17. `Header.tsx` (`MobileMenu`): mover `<UserMenuDrawer />` para logo depois do cabeçalho escuro da gaveta, antes do `Form`
    de busca. Nada mais muda no topo.
18. `tests/nav.test.ts`: o teste do menu do usuário passa a usar `USER_MENU_ITENS` e a ordem nova: `["Administração", "Meu
    perfil", "Meu avatar", "Meu blog", "Salvos", "Editar perfil", "Privacidade e dados", "App e notificações", "Loja",
    "Premium", "Pagamentos", "Indicações", "Reportar um problema"]`; título do `it` sem "na ordem do antigo". Novo teste:
    todo bloco com mais de um item tem `titulo`, exceto o primeiro (equipe) e o último.
    **Verificar:** logado como admin, a 1440 px o menu tem Administração + selo no alto, 3 títulos, cabe sem rolar numa tela
    de 900 px de altura; a 390 px, gaveta com o cartão da conta fechado no alto, abre e fecha, itens de 44 px; visitante não
    vê o cartão; `curl -s https://animeprofile.com.br/ | grep -c "Seu espaço"` dá 0 depois do deploy (nada no HTML público).

### Fatia 5: docs

19. `docs/design.md`: seção nova "Menus" com os tokens, estados e a ordem dos grupos deste plano (o resumo, não a cópia);
    corrigir a linha "Estrutura" que ainda fala de menu na linha do topo.
20. `docs/README.md`: status deste plano; tirar o item dos Próximos passos; em Pendências suas, "conferir os menus".
21. `docs/decisoes.md`: registrar o que o dono responder às perguntas.

## Riscos e cuidados

- **Cache da CDN:** nada de estado de login no servidor das páginas públicas. O menu do usuário e o cartão da gaveta já
  nascem no navegador (`useViewer`); a lateral continua com itens de logado sem `href` e escondidos por CSS. Os contadores
  são só do `/admin` (que já é `no-store` e exige sessão).
- **Tailwind:** classes só por strings completas no `nav-estilo.ts`; conferir no build que `xl:mini:sr-only`,
  `group-open/obra:rotate-180` e `focus-visible:outline-offset-[-2px]` existem no CSS gerado.
- **Hidratação:** o `open` do `<details>` depende só do `pathname` (igual no servidor e no navegador). Não ler
  `localStorage` no render.
- **Loader do layout do painel roda em toda navegação**: o cache de 30 s e o `.catch` por consulta evitam travar ou
  derrubar o painel. Contador pode ficar até 30 s atrasado depois de resolver uma denúncia (aceitável).
- **Moderador** não pode receber contagem de telas de admin (a função decide por papel, no servidor).
- **Não mudar** `href`, `papeis`, `pronto`, `exact`, `ADMIN_BOTTOM_CANDIDATOS`, `ROTAS_SEM_BARRA`, `requireAdmin`.
- Rodar o Vitest a partir de `C:\` maiúsculo. `npm run build` antes de cada push (loaders com `routePath`).
- Sem migration.

## Como verificar

- `npm run typecheck`, `npm test` (testes que mudam: `tests/admin-nav.test.ts` na fatia 1 e 3, `tests/nav.test.ts` na
  fatia 4; `tests/menu-lateral.test.tsx` tem que continuar verde sem mudança), `npm run build`.
- Painel, logado como admin: 1440 px (lateral aberta), 1100 px (só ícones), 390 px (gaveta e barra de baixo), tema claro e
  escuro. Conferir: item ativo é o único colorido; hover cinza; Tab percorre os itens com contorno azul inteiro (não
  cortado); "Em construção" fechado salvo quando está numa tela dele; pill e pontos só com valor.
- Site: 1440, 1100 e 390 px, visitante e logado. Visitante: lateral só com Descobrir e Blog, nenhum texto "em breve" no
  HTML. Logado: Coleção antes de Recompensas; menu do usuário com títulos; gaveta com o cartão da conta no alto.
- Contraste: contador `#fff` sobre `#c2352b` (~5,5:1, AA); rótulo `#6e5f5f` sobre `#fff` (~6:1) e `#ab9d9f` sobre
  `#1b171a` (~6,8:1).
- Nenhuma rolagem lateral a 360 e 390 px.

## Perguntas em aberto (sem resposta, valem as recomendadas)

1. **Ordem do menu do usuário:** **recomendado:** a nova (Administração no alto para a equipe, blocos Seu espaço / Conta /
   Loja). Alternativa: manter a ordem do antigo e só pôr os títulos.
2. **Selo "em breve" nos itens de logado que ainda levam à "volta em breve"** (Feed, Missões, Ranking, Loja, Premium,
   Pagamentos, Indicações, App e notificações, Salvos): **recomendado: continuar sem selo** (decisão de 2026-11-19). Com os
   usuários entrando em ondas, a alternativa é um selo cinza discreto "em breve", só no navegador de quem está logado (não
   entra no HTML público).
3. **Contadores do painel:** **recomendado:** Denúncias (número vermelho), Notícias IA (rascunhos em cinza ou alerta de
   fonte), Agendamentos e E-mails (só ponto de alerta). Se quiser mais (ex.: posts agendados para hoje, conflitos da
   importação), diga quais.
