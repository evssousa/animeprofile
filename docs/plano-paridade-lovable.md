# Plano (temporÃ¡rio): paridade visual com o site antigo (Lovable)

Criado em 2026-12-06. Pedido do dono: o layout atual ficou bem pior que o do site antigo (https://animeprofile.lovable.app,
cÃ³digo em `../animeprofile-old/src`). Ele quer o layout novo **no padrÃ£o e na semelhanÃ§a do antigo**, com o critÃ©rio Ãºnico:
**o mais parecido possÃ­vel com o antigo, salvo risco tÃ©cnico real.** Todas as decisÃµes abaixo jÃ¡ foram tomadas com esse
critÃ©rio (o dono delegou em 2026-12-06); nÃ£o hÃ¡ perguntas em aberto, sÃ³ ressalvas tÃ©cnicas no fim.

## Objetivo

Trocar a identidade "Top 10 claro" (paleta quente, Sora, faixas `night`) pela do antigo (escuro neutro, vermelho, ouro, Outfit +
Inter, cartÃµes `rounded-2xl` com sombra e brilho vermelho), com a casca (lateral, topo, rodapÃ©) e a home iguais Ã s do antigo,
**sem perder** o que o novo tem de melhor: SSR, cache da CDN com HTML igual para todos, acessibilidade e desempenho.

## Contexto

- **Antigo** (`animeprofile-old/src/styles.css`, `components/Sidebar.tsx`, `TopBar.tsx`, `Footer.tsx`, `MobileBottomNav.tsx`,
  `routes/index.tsx`, `routes/check-in.tsx`): fundo preto neutro, cartÃµes cinza-escuros, lateral esquerda de altura total com o logo
  no alto ("Anime **Profile**" com "Profile" em gradiente + "SUA COMUNIDADE OTAKU!"), topo **sem faixa escura** (mesma cor do fundo,
  borda embaixo) com busca redonda, chips de AP Coins e Rubis, avatar com "Nv." e barra de XP. TÃ­tulos de pÃ¡gina **dentro do fundo**
  (eyebrow vermelho em caixa alta + `h1` com parte em gradiente), nÃ£o numa faixa. Item ativo do menu = pÃ­lula com gradiente + brilho.
- **Novo** (`app/app.css`, `app/components/layout/*`, `app/components/PageHeader.tsx`): tokens semÃ¢nticos (`paper`, `surface`,
  `sunken`, `ink`, `ink-soft`, `line`, `brand`, `brand-soft`, `link`, `night`, `glow`) com valores quentes; tema segue o sistema
  (`themeBootstrap` em `ThemeToggle.tsx`); fonte Sora pelo Google Fonts (`root.tsx`, `links`); topo `bg-night` de largura total por
  cima da lateral (`Header.tsx`); lateral `bg-surface` de 256/72 px abaixo do topo (`SideNav.tsx`); `PageHeader` = faixa escura com
  cantos arredondados (20 arquivos usam); item ativo `brand-soft` + barrinha (`nav-estilo.ts`).
- **Vantagem que ajuda:** o novo jÃ¡ usa nomes semÃ¢nticos em quase tudo. Trocar os **valores** dos tokens muda o site inteiro de uma
  vez; as fatias por tela sÃ³ acertam formas (raios, sombras, gradientes, tÃ­tulos) e as cores fixas que escaparam dos tokens.
- **Testes:** nenhum teste em `tests/` depende de classe CSS (conferido: zero `className` em `tests/`). Testes de UI usam texto e
  papÃ©is (`menu-lateral.test.tsx`, `login-ui.test.tsx` etc.): **nÃ£o mudar rÃ³tulos, `aria-label` nem a ordem dos itens do menu.**

## DecisÃµes (critÃ©rio: o mais parecido com o antigo)

| # | DecisÃ£o | Motivo (1 linha) |
|---|---|---|
| D1 | **Tema escuro Ã© o padrÃ£o** para quem nÃ£o tem escolha salva em `ap-theme` (deixa de seguir `prefers-color-scheme`) | A cara do antigo que o dono conhece e mostrou nos prints Ã© a escura |
| D2 | **Tema claro continua como opÃ§Ã£o** (botÃ£o de tema na lateral e no topo), com os tokens claros do antigo | O antigo tambÃ©m tinha claro; quem jÃ¡ escolheu "light" mantÃ©m a escolha |
| D3 | **Paleta neutra do antigo** no escuro (pretos e cinzas sem matiz), vermelho, ouro e rubi; o claro do antigo (branco com leve rosado) | Pedido explÃ­cito: cores do antigo |
| D4 | **Outfit (tÃ­tulos) + Inter (texto), hospedadas no prÃ³prio site** (`public/fonts`), sem Google Fonts | Iguais ao antigo; local evita uma conexÃ£o extra e cookie de terceiro e permite `preload` |
| D5 | **Casca igual Ã  do antigo**: lateral de altura total com logo, topo da cor do fundo, rodapÃ© `bg-sidebar` em colunas | Ã‰ a parte que mais muda a sensaÃ§Ã£o do site |
| D6 | **MantÃ©m do novo** a lateral recolhÃ­vel (72 px), a barra de baixo do celular com "Menu", a busca com sugestÃµes e atalho, "Agora", instalar app, pÃ­lulas da equipe | SÃ£o recursos a mais que nÃ£o mudam a aparÃªncia do antigo |
| D7 | **Home na estrutura do antigo** (ordem e desenho das seÃ§Ãµes de `routes/index.tsx`), com os dados que o novo jÃ¡ tem | Pedido: home igual Ã  do antigo |
| D8 | **`PageHeader` deixa de ser faixa escura** e vira o cabeÃ§alho do antigo (eyebrow + tÃ­tulo no fundo da pÃ¡gina) | No antigo nenhuma pÃ¡gina tem faixa escura |
| D9 | **PainÃ©is `night` somem** das pÃ¡ginas; ficam sÃ³ onde o antigo tambÃ©m era escuro nos dois temas: palco da Otaku TV e revelaÃ§Ã£o de pacote | Fidelidade; no escuro eles se confundiriam com o fundo |
| D10 | **O `/admin` acompanha** (tokens, `AdminShell`, `AdminNav`, `AdminBottomNav`, `admin/ui.tsx`) | DecisÃ£o do dono em 2026-12-06 |
| D11 | **Vermelho dos botÃµes um pouco mais escuro que o do antigo** (`#c94a40` no lugar de `#d5584f` no escuro) | Risco tÃ©cnico real: texto branco sobre `#d5584f` dÃ¡ 3,9:1 (reprova AA); `#c94a40` dÃ¡ 4,6:1 e Ã© visualmente igual |
| D12 | **Ouro e rubi em versÃ£o mais escura no claro** (`#946200`, `#b4232c`) quando sÃ£o texto | O ouro do antigo no claro dÃ¡ ~2,4:1 sobre branco; reprova AA |
| D13 | **Escala de raios do antigo** (`--radius: 0.875rem`): `rounded-md` 12 px, `rounded-lg` 14 px, `rounded-xl` 18 px, `rounded-2xl` 22 px | No antigo o `rounded-2xl` Ã© 22 px, nÃ£o os 16 px do Tailwind; Ã© parte do "jeito" dos cartÃµes |
| D14 | **Top 10 da semana sai da home** (continua em `/animes`); a home nÃ£o ganha seÃ§Ãµes de recursos que nÃ£o existem (Feed, VIP) | O antigo nÃ£o tinha Top 10 na home; recurso inexistente nÃ£o vira link no HTML pÃºblico |

## Arquivos afetados

- Tokens e fontes: `app/app.css`, `app/root.tsx`, `app/components/layout/ThemeToggle.tsx`, `public/fonts/*` (novos), `package.json`
  (sÃ³ se usar `@fontsource-variable/*` como fonte dos arquivos; ver passo 1.2).
- Componentes base (novo): `app/components/base.tsx`.
- Casca: `app/root.tsx`, `app/components/layout/{Header,SideNav,Logo,Footer,BottomNav,BuscaTopo,AgoraTopo,AtalhosVisitante,PainelEquipeTopo,InstalarApp,EconomiaTopo,AcoesLogado,UserMenu,AvisoContas,CookieConsent,VoltarTopo,nav-estilo}.tsx|ts`,
  `app/components/PageHeader.tsx`.
- Telas: `app/routes/*.tsx` (lista por fatia abaixo), `app/components/{posts,sidebar,anime,AnimeTabs,otaku-tv,quiz,stickers,blog,MobileRow,post-extras,form,AuthMoldura,ContasEmBreveConteudo,BotaoSalvar}.tsx`,
  `app/components/{perfil,pacotes,blog}/**`.
- Painel: `app/components/admin/{AdminShell,AdminNav,AdminBottomNav,ui,usuario-ui,CartaoAbertura,CartaoAcesso,CartaoMundo,FaixaPrevia}.tsx`,
  `app/visitas/ui/visitas.css`, `app/routes/admin/*.tsx` (sÃ³ cores fixas).
- **NÃ£o tocar:** `app/lib/mundo/**` e `app/components/mundo/3d/**` (as cores ali sÃ£o dos mÃ³veis e roupas 3D, nÃ£o do tema).
- Docs: `docs/design.md` (reescrever na Ãºltima fatia), `docs/decisoes.md`, `docs/README.md`.

## Tokens (fatia 1)

Os **nomes** continuam (assim o site todo muda sem editar cada tela). Mudam os valores e entram tokens novos.
Valores convertidos dos `oklch` do `styles.css` antigo.

| Token | Claro | Escuro | Uso / origem no antigo |
|---|---|---|---|
| `--paper` | `#fcfafa` | `#0d0d0d` | `--background` (0.99/0.16) |
| `--surface` | `#ffffff` | `#181818` | `--card` (1/0.21) |
| `--sunken` | `#f3f0f0` | `#262626` | `--muted` (0.96/0.27) |
| `--ink` | `#1a1314` | `#f5f5f5` | `--foreground` |
| `--ink-soft` | `#5f5354` | `#a4a4a4` | `--muted-foreground` (0.45/0.72) |
| `--line` | `#e5dede` | `rgb(46 46 46 / 0.6)` | `--border` |
| `--brand` | `#c2352b` | `#c94a40` | fundo de botÃ£o com texto branco (D11) |
| `--brand-ink` | `#ffffff` | `#ffffff` | texto sobre `brand` |
| `--brand-soft` | `#fbedec` | `#2c1917` | fundo de chip/aviso vermelho |
| `--link` | `#c2352b` | `#ef7d73` | links e texto vermelho |
| `--glow` | `#ff9a90` | `#ef7d73` | eyebrow/Ã­cone vermelho no escuro (`dark:text-glow` jÃ¡ espalhado) |
| `--night` | `#111111` | `#070707` | sÃ³ palco da Otaku TV e revelaÃ§Ã£o de pacote (D9) |
| `--night-ink` | `#f5f5f5` | `#f5f5f5` | texto sobre `night` |
| `--sidebar` (novo) | `#faf8f8` | `#070707` | lateral, gaveta, rodapÃ© (`--sidebar` 0.985/0.13) |
| `--sidebar-line` (novo) | `#e5dede` | `rgb(34 34 34 / 0.5)` | borda da lateral |
| `--coin` (novo) | `#946200` | `#ffb330` | AP Coins (texto) (D12) |
| `--coin-soft` (novo) | `#fdf3dc` | `rgb(255 179 48 / 0.10)` | fundo do chip de AP Coins |
| `--ruby` (novo) | `#b4232c` | `#ea5a62` | Rubis (texto) |
| `--ruby-soft` (novo) | `#fbe9ea` | `rgb(234 90 98 / 0.10)` | fundo do chip de Rubis |
| `--gradient-brand` (novo) | `linear-gradient(135deg, #c2352b, #a32b22)` | `linear-gradient(135deg, #c94a40, #a8362d)` | botÃµes, item ativo, "Nv.", barras |
| `--shadow-card` (novo) | `0 4px 20px rgba(28,20,20,.08)` | `0 8px 32px rgba(5,5,12,.5)` | cartÃµes |
| `--shadow-glow` (novo) | `0 0 32px rgba(194,53,43,.25)` | `0 0 40px rgba(213,88,79,.4)` | destaques, item ativo, logo |
| `ok/warn/info` | mantÃªm | mantÃªm | jÃ¡ passam AA |

- `@theme inline`: `--font-sans: "Inter", "Inter Fallback", system-ui, sans-serif;` `--font-display: "Outfit", "Outfit Fallback", system-ui, sans-serif;`
  `--color-sidebar`, `--color-sidebar-line`, `--color-coin`, `--color-coin-soft`, `--color-ruby`, `--color-ruby-soft`;
  raios (D13): `--radius-md: 0.75rem; --radius-lg: 0.875rem; --radius-xl: 1.125rem; --radius-2xl: 1.375rem;` (`sm` e `3xl` ficam os do Tailwind).
- `@layer base`: `h1, h2, h3, h4 { font-family: var(--font-display); letter-spacing: -0.02em; }` (como o antigo).
- UtilitÃ¡rios (Tailwind v4, `@utility`): `bg-gradient-brand` (`background-image: var(--gradient-brand); color: var(--brand-ink)`),
  `text-gradient-brand` (gradiente com `background-clip: text; color: transparent`), `shadow-card`, `shadow-glow`,
  `hover-soft` (`:hover { background-color: color-mix(in oklab, var(--ink) 6%, transparent) }`).
- Foco: continua o anel azul `#2b5bd7` do novo (piso de acessibilidade; o antigo nÃ£o tinha). No escuro troca para `#6f9cf0`
  (`[data-theme="dark"] :focus-visible { outline-color: #6f9cf0 }`) para dar 3:1 sobre `#0d0d0d`.
- `::selection`: `color-mix(in oklab, var(--brand) 30%, transparent)`.
- `<meta name="theme-color">` em `root.tsx`: `#0d0d0d`.

## Componentes base (fatia 2): `app/components/base.tsx`

Classes literais (o Tailwind precisa enxergÃ¡-las por extenso). Cada um exporta tambÃ©m a string de classe (`CARTAO`, `BOTAO_MARCA`...)
para usar em `Link`/`NavLink` sem embrulhar.

| Componente | Classes | Estados / detalhes |
|---|---|---|
| `Cartao` (`CARTAO`) | `rounded-2xl border border-line bg-surface shadow-card` + `p-5 sm:p-6` | ClicÃ¡vel: `transition-colors hover:border-brand/40`; foco pelo anel global |
| `CartaoDestaque` | `relative overflow-hidden rounded-2xl border-2 border-brand/40 bg-gradient-to-br from-brand/15 via-surface to-surface p-6 shadow-glow` | Ãcone decorativo grande no canto: `absolute -right-8 -bottom-8 size-48 text-brand/5` (como o cartÃ£o do check-in antigo) |
| `Eyebrow` | `inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] uppercase text-brand dark:text-glow` | Ãcone opcional `size-3.5` |
| `TituloSecao` | wrapper `mb-6 flex flex-wrap items-end justify-between gap-4`; `Eyebrow` + `h2` `mt-1 font-display text-2xl leading-tight font-bold md:text-3xl`; aÃ§Ã£o `inline-flex items-center gap-1 text-sm font-semibold text-brand transition-all hover:gap-2 dark:text-glow` com `ChevronRight size-4` | Prop `destaque` = trecho do tÃ­tulo com `text-gradient-brand`; `compact` usa `text-xl md:text-2xl` e `mb-1`; mantÃ©m o `id` para `aria-labelledby` |
| `TituloComIcone` (h2 de cartÃ£o) | `flex items-center gap-2 font-display text-xl font-bold` + Ã­cone `size-5 text-brand dark:text-glow` | Igual aos "Top sequÃªncias", "Seu progresso" do antigo |
| `BotaoMarca` (`BOTAO_MARCA`) | `inline-flex items-center justify-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold shadow-glow transition hover:opacity-90 disabled:opacity-50 min-h-11` | Carregando: `Loader2 animate-spin motion-reduce:animate-none` e `aria-busy`; variante `quadrado` usa `rounded-xl` (botÃµes de aÃ§Ã£o em cartÃ£o, como "Resgatar agora") |
| `BotaoSecundario` | `inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 py-3 text-sm font-semibold shadow-card transition hover:bg-sunken min-h-11` | â€” |
| `Pilula` | `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold` + tom: `marca` (`bg-gradient-brand`), `coin` (`bg-coin-soft text-coin`), `ruby` (`bg-ruby-soft text-ruby`), `neutro` (`border border-line bg-sunken text-ink-soft`) | NÃºmeros com `tabular-nums` |
| `Barra` (progresso) | trilho `relative h-3 overflow-hidden rounded-full bg-sunken`; preenchimento `h-full bg-gradient-brand transition-all motion-reduce:transition-none` | `role="progressbar"` com `aria-valuenow/min/max` e `aria-label`; variante `fina` = `h-1.5` (XP do topo) |
| `Abas` | lista `flex gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 [scrollbar-width:none]`; aba `rounded-full px-4 py-2 text-sm font-semibold text-ink-soft hover:text-ink`; ativa `bg-gradient-brand text-white shadow-glow` | Links reais (`aria-current="page"`), alvo â‰¥ 40 px, rolagem lateral no celular sem barra |
| `Selo` (categoria/raridade) | `inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase` + `bg-gradient-brand` (categoria) ou tom | Substitui as etiquetas de categoria dos cartÃµes de matÃ©ria (`CategoryBadges` do antigo) |
| `Vazio` | `rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-ink-soft` + Ã­cone `size-10 text-brand/40` | â€” |
| `Esqueleto` | `animate-pulse rounded-2xl bg-sunken motion-reduce:animate-none` | SÃ³ onde hÃ¡ carregamento no navegador (o HTML do servidor jÃ¡ vem pronto) |

`nav-estilo.ts` (mesma fatia): item vira o do antigo
- `BASE`: `group relative flex items-center gap-3 rounded-lg px-3 text-sm font-medium motion-safe:transition-colors motion-safe:duration-150`
- `ATIVO`: `bg-gradient-brand text-white shadow-glow` (sem a barrinha `before:`)
- `NORMAL`: `text-ink hover-soft` (no escuro o texto da lateral fica `text-[#cecece]`: usar `text-ink/85`)
- Ã­cone `size-[18px]`; ativo herda branco; normal `text-ink-soft group-hover:text-ink`
- `ROTULO_GRUPO`: `px-3 pb-2 text-[11px] font-semibold tracking-[0.18em] text-ink-soft/70 uppercase`
- altura: `h-10` (gaveta `h-11`), sem mudanÃ§a de API (`classeItem`, `classeIcone` continuam).
Isto vale tambÃ©m para o `AdminNav` (usa o mesmo arquivo).

## Casca (fatias 3 e 4): antes x depois

| Parte | Hoje (novo) | Depois (como o antigo) |
|---|---|---|
| Estrutura | Topo `night` de largura total; abaixo, lateral + conteÃºdo | **Lateral de altura total Ã  esquerda**; Ã  direita, coluna com topo, aviso, conteÃºdo e rodapÃ© |
| Lateral â‰¥1280 px | 256 px `bg-surface`, comeÃ§a abaixo do topo, sem logo | **260 px `bg-sidebar` `border-r border-sidebar-line`**, `sticky top-0 h-dvh`, logo no alto, itens do antigo, pÃ© com tema e recolher; recolhida 72 px (D6) |
| Lateral 1024â€“1279 px | 72 px | 72 px, com o Ã­cone do logo no alto (bloco de 72 px de altura, alinhado ao topo) |
| Logo | No topo escuro | **No alto da lateral**: `px-6 py-5`, imagem `size-10 rounded-xl shadow-glow`, "Anime" + `<span class="text-gradient-brand">Profile</span>` em `font-display text-lg font-bold`, abaixo `text-[10px] tracking-[0.2em] uppercase text-ink-soft` "Sua comunidade otaku!"; recolhida: sÃ³ a imagem centralizada |
| Topo | `bg-night/95` com texto branco | **`bg-paper/95 backdrop-blur-md border-b border-line`**, texto `ink`; altura 60 px (<1024) e 72 px (â‰¥1024), `--altura-topo` igual a hoje |
| Busca | Campo no topo escuro | **PÃ­lula** `h-11 w-full max-w-xl rounded-full border border-line bg-sunken pl-11 pr-4 text-sm placeholder:text-ink-soft focus:bg-surface`, lupa `size-4` Ã  esquerda, dica `kbd` "/" Ã  direita (`rounded-md border border-line px-1.5 text-[11px] text-ink-soft`); ocupa o espaÃ§o livre (`flex-1`) a partir de 640 px; no celular, Ã­cone de lupa abre o diÃ¡logo que jÃ¡ existe |
| Logado (direita) | Ãcones e chips claros sobre escuro | Ãcones Check-in, Mensagens, Sino: `relative rounded-full p-2 hover-soft`, Ã­cone `size-5 text-ink-soft`; ponto `absolute right-1 top-1 size-2 rounded-full bg-brand shadow-glow`; contador `min-w-[1.1rem] h-[1.1rem] rounded-full bg-brand text-[10px] font-bold text-white border-2 border-paper`. **Chips** (â‰¥640 px): sequÃªncia (`Flame` laranja, `Pilula neutro`), AP Coins (`Pilula coin` com `Coins`), Rubis (`Pilula ruby` com `Gem`). Depois `border-l border-line pl-3`: avatar `size-10 rounded-full ring-2 ring-brand/40`, nome `text-sm font-semibold` + `ChevronDown`, linha de baixo `w-40`: selo "Nv. N" `rounded bg-gradient-brand px-1.5 py-0.5 text-[10px] font-bold`, `Barra fina`, "x/y" `text-[10px] tabular-nums text-ink-soft` |
| Visitante (direita) | "Entrar" + "Contas em breve" vermelho | `border-l border-line pl-3`: "Entrar" `px-3 py-2 text-sm font-medium text-ink-soft hover:text-ink` + "Contas em breve" como `BotaoMarca` compacto (`px-4 py-2`) |
| Extras do novo | Agora, atalhos, pÃ­lulas da equipe, instalar | Ficam, trocando `text-white*`, `bg-white/*`, `text-night-ink*`, `border-white/*` por `text-ink-soft hover:text-ink`, `hover-soft`, `border-line` |
| Celular, topo | Logo, busca, tema, "Em breve" | Como o antigo: logo `size-8 rounded-lg shadow-glow` + nome com gradiente (â‰¥430 px), lupa, Ã­cones do logado, avatar; visitante: "Entrar" + "Cadastrar"â†’"Em breve" (`BotaoMarca` `px-3 py-2 text-xs`) |
| Gaveta | CabeÃ§alho `night`, fundo `surface` | Fundo `bg-sidebar`; cabeÃ§alho = o bloco do logo da lateral + botÃ£o fechar; resto igual (cartÃ£o da conta, busca, atalhos 2Ã—2 com Ã­cone `text-brand`, grupos, tema) |
| Barra de baixo | `bg-surface/95`, ativo com barrinha `brand` | `bg-paper/95 border-t border-line backdrop-blur-md`; item `text-[10px] font-medium`; ativo `text-ink` com Ã­cone `text-brand dark:text-glow` e linha `absolute inset-x-4 top-0 h-[2px] rounded-full bg-gradient-brand`; mantÃ©m o 5Âº item "Menu" (D6) |
| RodapÃ© | `bg-surface`, colunas, redes em texto | **`relative mt-20 border-t border-line bg-sidebar`**; grade `grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-8 px-6 py-12 lg:px-10`; bloco da marca `col-span-2`: logo `size-10 rounded-xl shadow-glow` + "Anime **Profile**" `font-display text-xl font-bold`, descriÃ§Ã£o `text-sm text-ink-soft max-w-sm`, redes como **botÃµes redondos** `size-9 grid place-items-center rounded-full border border-line bg-surface hover:border-brand/50 hover:text-brand` (Ã­cones lucide; TikTok em SVG como no antigo); tÃ­tulos de coluna `mb-3 text-xs font-bold tracking-[0.18em] uppercase`; links `text-sm text-ink-soft hover:text-brand`; barra de baixo `border-t border-line py-5 text-xs text-ink-soft` com Â© Ã  esquerda e Termos, Privacidade, Cookies, Sobre, PreferÃªncias de cookies (com Ã­cone `Cookie`) Ã  direita |
| `PageHeader` | Faixa `night` com cantos arredondados | `header` sem fundo: `px-3 sm:px-4 lg:px-8 pt-8 mb-6` (mesma largura do conteÃºdo da tela), `Eyebrow` (prop `label`, Ã­cone opcional nova prop `icon`), `h1` `mt-1 font-display text-3xl font-bold md:text-4xl`, prop nova `destaque` (trecho final em `text-gradient-brand`), `intro` `mt-2 max-w-2xl text-ink-soft`; `children` abaixo |

Layout do `root.tsx` depois (sÃ³ a parte do site; `/admin` e `/login` continuam Ã  parte):

```
<a href="#conteudo">Pular para o conteÃºdo</a>
<div class="flex min-h-dvh">
  <SideNav />                                  (hidden lg:block; sticky top-0 h-dvh)
  <div class="flex min-w-0 flex-1 flex-col overflow-x-clip pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
    <Header />                                 (sticky top-0 z-30)
    <AvisoContas /> <main id="conteudo" class="flex-1">â€¦</main> <Footer />
  </div>
</div>
<BottomNav /> <VoltarTopo />
```

O que depende de sessÃ£o continua nascendo **no navegador** (`useViewer`, `useMarcador`, variantes `logado:`/`equipe:`): o HTML
do servidor Ã© o mesmo para todos e a CDN continua cacheando.

## Home (fatia 5): ordem do antigo (`animeprofile-old/src/routes/index.tsx`)

ContÃªiner: `px-3 sm:px-4 lg:px-10 py-6 sm:py-8 space-y-8 sm:space-y-12` (largura total da coluna, como o antigo; sem `max-w-[1328px]`).
Para cada seÃ§Ã£o, abrir a funÃ§Ã£o equivalente no antigo e copiar o desenho (classes), trocando a busca de dados pelo `loader` do novo.

1. **Destaque** (`HeroSection`): grade `grid-cols-1 lg:grid-cols-3 gap-5`; cartÃ£o grande `lg:col-span-2 h-[360px] sm:h-[460px] rounded-3xl border border-line shadow-card` com imagem, `bg-gradient-to-t from-paper via-paper/70 to-transparent`, `Eyebrow` "Destaque do dia" com `Flame`, tÃ­tulo `text-2xl sm:text-3xl md:text-4xl font-display font-bold`, resumo 2 linhas, pÃ­lula "Ler matÃ©ria/Ler artigo" `BotaoMarca`, tempo de leitura e comentÃ¡rios; Ã  direita 2 cartÃµes empilhados `min-h-[160px] sm:min-h-[220px] rounded-3xl` com `Selo` de categoria, tÃ­tulo e data. Regra de escolha: a do antigo (`heroPicks`: o mais recente + 2, um deles o artigo em alta entre os 30 Ãºltimos). **Substitui o carrossel `Hero`.** Imagem do cartÃ£o grande com `fetchpriority="high"`, `width/height` e `srcset` (Ã© o LCP); as outras `loading="lazy"`. MantÃ©m a regra de capa â‰¥1280 px do `design.md` para o cartÃ£o grande.
2. **Top 3 do mÃªs | Animes no ar hoje** (`TopRankingStrip` + `HomepageAnimeStrip`): `grid-cols-1 lg:grid-cols-2 gap-5 items-stretch`. PÃ³dio (2Âº, 1Âº, 3Âº) por XP do mÃªs, **sÃ³ de contas com perfil pÃºblico** (`users.released_at` preenchido, mesma regra de `/u/:username`), lido no `loader` com cache; com menos de 3, o cartÃ£o some e "No ar hoje" ocupa as 2 colunas.
3. **Temporada** (`SeasonalAnimeStrip`).
4. **Artigos** (`ArticlesSection`), sem repetir os do destaque.
5. **NotÃ­cias** (`NewsSection`), sem repetir os do destaque.
6. **Otaku TV** (`OtakuTvStrip`).
7. **Quiz** (`QuizStrip`).
8. **AnÃºncio** `AdSlot slot="list"` (um sÃ³, como no antigo).
9. **Figurinhas** (`StickersSection`), com a coleÃ§Ã£o real do novo.
10. **Blog** (`BlogHomeSection`).
11. **Ãšltimos comentÃ¡rios** (metade "Ãšltimos comentÃ¡rios" do `CommunityPulseSection`; a metade "No feed agora" fica fora, D14).
12. **O diferencial** (`GamificationStrip` + `FeatureCard`).
13. **Em alta + Mais lidos** (`TrendingSection`).
14. **Chamada final** (`CTAFinal`): `rounded-3xl bg-gradient-brand p-8 md:p-12 shadow-glow` com o pontilhado; botÃ£o "Contas em breve" (sem `/cadastro` enquanto o cadastro nÃ£o abrir); escondida para logado por CSS (`logado:hidden`), nÃ£o por sessÃ£o no servidor.
Fora: `SeasonShelf`, `VipHomeCard`, banners de boas-vindas e Top 10 da semana (D14). `meta`, JSON-LD e `loader` continuam os de hoje
(acrescentando sÃ³ o que o pÃ³dio precisar).

## Passos

Cada fatia = **um commit**, com `npm run typecheck`, `npm test` (a partir de `C:\` maiÃºsculo) e `npm run build` antes do push.
Depois do push, conferir o deploy no Coolify e a tela no ar.

**Fatia 0. Fotos "antes" (sem commit de cÃ³digo)**
1. Tirar prints de home, `/noticias`, uma matÃ©ria, `/animes`, uma ficha, `/quiz`, `/figurinhas`, `/u/<alguÃ©m>`, `/check-in`, `/blog`,
   `/sobre` e `/admin` em 390, 1100 e 1440 px, claro e escuro, e os mesmos endereÃ§os do antigo nos prints do dono, para comparar.
   Guardar no scratchpad (nÃ£o no repositÃ³rio).

**Fatia 1. Tokens, fontes e tema padrÃ£o** â€” âœ… feita em 2026-12-06 (mÃ©tricas do Outfit Fallback aproximadas; `/fonts` com cache de 1 ano em `server-app.js`)
1.1. Em `app/app.css`, trocar os valores de `:root` e `[data-theme="dark"]` pela tabela "Tokens"; acrescentar os tokens novos, o
     `@theme inline` (fontes, cores novas, raios D13), as regras de base e os utilitÃ¡rios.
1.2. Baixar Inter (variÃ¡vel, eixo `wght` 400â€“700) e Outfit (variÃ¡vel, `wght` 500â€“800), **sÃ³ o subconjunto latin** (inclui acentos do
     portuguÃªs), em `woff2`, para `public/fonts/inter-latin-var.woff2` e `public/fonts/outfit-latin-var.woff2` (fonte dos arquivos:
     pacotes `@fontsource-variable/inter` e `@fontsource-variable/outfit`, copiando o `*-latin-wght-normal.woff2`; nÃ£o importar o CSS
     do pacote). LicenÃ§a OFL: incluir `public/fonts/OFL.txt`.
1.3. `@font-face` no `app.css` para as duas, com `font-display: swap` e `unicode-range` do latin; e as fontes de reserva com mÃ©tricas
     ajustadas para nÃ£o pular a pÃ¡gina ao trocar: `"Inter Fallback"` = `local("Arial")` com `size-adjust: 107.06%; ascent-override: 90.49%;
     descent-override: 22.56%; line-gap-override: 0%`, e `"Outfit Fallback"` = `local("Arial")` com valores medidos por
     `npx @capsizecss/unpack` (ou `fontaine`) sobre o arquivo do Outfit (rodar uma vez e colar os nÃºmeros; nÃ£o vira dependÃªncia).
1.4. `app/root.tsx`: tirar os 3 `links` do Google Fonts; pÃ´r 2 `preload` (`as: "font"`, `type: "font/woff2"`, `crossOrigin: "anonymous"`)
     para os dois arquivos; `theme-color` `#0d0d0d`. Conferir que o servidor manda `Cache-Control` longo para `/fonts/*` (mesma regra
     dos outros arquivos de `public/`; se nÃ£o houver, acrescentar em `server-app.js` com `max-age=31536000, immutable` e nomes com versÃ£o).
1.5. `ThemeToggle.tsx`: no `themeBootstrap`, sem `ap-theme` salvo â†’ `"dark"` (D1). O botÃ£o continua igual; o Ã­cone `Sun` fica `text-coin`
     (como o antigo).
1.6. Varredura de cores fixas fora dos tokens (lista no `Grep` por `#c2352b|#a92c23|194,\s?53,\s?43|#ff9a90|#0d0d10`), **fora de
     `app/lib/mundo` e `app/components/mundo/3d`**: trocar por `var(--brand)`, `bg-brand`, `shadow-glow` etc. Arquivos: `PageHeader.tsx`,
     `Header.tsx`, `CookieConsent.tsx`, `AuthMoldura.tsx`, `anime.tsx`, `blog.tsx`, `blog/BarraAcoes.tsx`, `blog/autor/MeuBlog.tsx`, `otaku-tv.tsx`,
     `pacotes/RevelacaoPacote.tsx`, `perfil/VitrineFigurinhas.tsx`, `posts.tsx`, `quiz.tsx`, `sidebar.tsx`, `stickers.tsx`, `routes/home.tsx`,
     `routes/blog-list.tsx`, `routes/login.tsx`, `admin/ui.tsx`, `visitas/ui/visitas.css`. **NÃ£o mexer** em `server/auth/emails.server.ts` (e-mail tem cor prÃ³pria).
1.7. ConferÃªncia: site no escuro por padrÃ£o, fontes certas (DevTools > Rede: sÃ³ `/fonts/*`, nenhuma chamada a `fonts.googleapis.com`),
     nada ilegÃ­vel nos dois temas. Commit: "Visual do antigo: tokens, Outfit + Inter locais e escuro padrÃ£o".

**Fatia 2. Componentes base e estilo do menu** â€” âœ… feita em 2026-12-06 (`base.tsx`, `nav-estilo.ts` do antigo, `PageHeader` sem faixa escura; cores `white/*` das telas trocadas por tokens)
2.1. Criar `app/components/base.tsx` com os componentes da tabela, cada um com comentÃ¡rio de 1 linha.
2.2. Trocar `nav-estilo.ts` pelo estilo do antigo (lateral do site e `AdminNav` mudam juntos).
2.3. `PageHeader.tsx` no formato novo (props `icon` e `destaque` opcionais; `label`, `title`, `intro`, `children` continuam). As 20 telas
     que usam mudam sozinhas; conferir que nenhuma depende do fundo escuro (ex.: texto `text-white` dentro de `children` em
     `animes.tsx`, `figurinhas.tsx`, `figurinha-album.tsx`, `busca.tsx`, `posts-list.tsx`, `taxonomia.tsx`: trocar por tokens).
2.4. Commit: "Visual do antigo: componentes base, menu e cabeÃ§alho de pÃ¡gina".

**Fatia 3. Casca no computador** â€” âœ… feita em 2026-12-07 (lateral de altura total com logo, topo da cor do fundo, chips/busca em tokens; falta ver no navegador e ajustar detalhes)
3.1. `root.tsx`: nova estrutura (bloco acima).
3.2. `SideNav.tsx`: `sticky top-0 h-dvh`, `bg-sidebar border-r border-sidebar-line`, larguras `lg:w-[72px] xl:w-[260px] xl:mini:w-[72px]`;
     bloco do logo no alto (novo `Logo variant="lateral"` em `Logo.tsx`); pÃ© com a caixa de tema do antigo
     (`flex items-center justify-between rounded-lg border border-line px-3 py-1.5 text-xs text-ink-soft`) e o botÃ£o recolher.
3.3. `Header.tsx`: fundo `bg-paper/95 border-b border-line`; `Logo` sÃ³ abaixo de 1024 px (`lg:hidden`); busca em pÃ­lula `flex-1`;
     classes claras-sobre-escuro trocadas por tokens em `Header`, `BuscaTopo`, `AgoraTopo`, `AtalhosVisitante`, `PainelEquipeTopo`,
     `InstalarApp`, `AcoesLogado`, `EconomiaTopo` (chips `Pilula`, a partir de `sm:` como no antigo), `UserMenu` (gatilho com avatar, nome, "Nv." e `Barra fina`).
3.4. Conferir os `sticky` que contam com o topo (`StickyGroup` de `sidebar.tsx`, barras dos editores com `--altura-topo`): devem
     continuar grudando logo abaixo do topo.
3.5. Commit: "Visual do antigo: lateral com logo e topo da cor do fundo".

**Fatia 4. Casca no celular e rodapÃ©** âœ…
4.1. Topo do celular, gaveta (`bg-sidebar`, cabeÃ§alho = logo da lateral), `BottomNav.tsx` e `VoltarTopo` nos tokens novos.
4.2. `Footer.tsx` no desenho do antigo (tabela). Os links continuam vindo de `~/lib/nav` (`FOOTER_LINKS`, `INSTITUTIONAL`, `LEGAL_LINKS`,
     `SOCIAL`; acrescentar o nome do Ã­cone em `SOCIAL`). RodapÃ© continua igual para todos (sem itens de logado).
4.3. `CookieConsent.tsx` e `AvisoContas.tsx`: cartÃ£o `rounded-2xl border border-line bg-surface shadow-card`, botÃ£o aceitar `BotaoMarca`.
4.4. Commit: "Visual do antigo: celular, gaveta e rodapÃ©".

**Fatia 5. Home** âœ… (seÃ§Ã£o "Home" acima): `routes/home.tsx` e os componentes que ela usa (`posts.tsx`, `anime.tsx`, `stickers.tsx`,
`quiz.tsx`, `otaku-tv.tsx`, `blog.tsx`, `MobileRow.tsx`), mais a consulta do pÃ³dio em `app/server/` com teste de banco
(`tests/home-podio-db.test.ts`: sÃ³ contas liberadas, ordem por XP do mÃªs, no mÃ¡ximo 3). Commit: "Home no formato do antigo".

**Fatias 6 a 13. Telas** (em cada uma: abrir a rota do antigo indicada, copiar estrutura e classes, trocar dados pelos do novo,
`PageHeader`/`TituloSecao`/`Cartao`/`BotaoMarca`/`Abas`/`Pilula` no lugar das versÃµes soltas, raios arbitrÃ¡rios `rounded-[9px|14px|18px|28px]`
viram `rounded-xl`/`rounded-2xl`/`rounded-3xl`):
6. âœ… **NotÃ­cias e artigos**: `posts-list.tsx`, `post.tsx`, `taxonomia.tsx`, `busca.tsx`, `components/sidebar.tsx`, `posts.tsx`, `post-extras.tsx`
   â† antigo `news.tsx`, `noticias.$slug.tsx`, `artigos.$slug.tsx`, `categoria.$slug.tsx`, `tag.$slug.tsx`, `busca.tsx`, `components/posts/PostSidebar.tsx`, `NewsHubSidebar.tsx`.
   AtenÃ§Ã£o: `.prose-ap` (texto da matÃ©ria) troca sÃ³ cores e fonte; medida de linha e espaÃ§amentos ficam (sÃ£o melhores para leitura).
7. ✅ **Animes**: `animes.tsx`, `anime.tsx`, `personagem.tsx`, `animes-calendario.tsx`, `AnimeTabs.tsx`, `components/anime.tsx` â† antigo `animes.tsx`, `animes.index.tsx`, `animes.$id.tsx`. O Top 10 com nÃºmeros gigantes fica aqui.
8. ✅ **Otaku TV e Quiz**: `otaku-tv.tsx` (rota e componente; palco continua `night`), `quiz-list.tsx`, `quiz.tsx` â† antigo `otaku-tv.tsx`, `quiz.index.tsx`, `quiz.$slug.tsx`.
9. **Figurinhas e coleÃ§Ã£o**: `figurinhas.tsx`, `figurinha-album.tsx`, `stickers.tsx`, `components/pacotes/**` â† antigo `figurinhas.index.tsx`, `figurinhas.$slug.tsx`. Trazer as molduras de raridade e o brilho (foil) do `styles.css` antigo (`.sticker-frame--*`, `.sticker-foil--*`, com o bloco de `prefers-reduced-motion` e sem `will-change`) se o novo ainda nÃ£o tiver equivalente.
10. **Perfil e conta**: `perfil-publico.tsx`, `components/perfil/**`, `configuracoes.tsx`, `salvos.tsx`, `notificacoes.tsx` â† antigo `u.$username.tsx`, `perfil.tsx`, `components/account/*`.
11. **Check-in**: `check-in.tsx` â† antigo `check-in.tsx` (o mais fiel de todos: cabeÃ§alho com `CalendarCheck`, cartÃ£o "Seu progresso" + cartÃ£o do dia `CartaoDestaque` em `lg:grid-cols-[1fr_360px]`, `Barra` do ciclo com marcas, grade de 30 dias `grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-10`). "Top sequÃªncias" sÃ³ se jÃ¡ existir dado pÃºblico; senÃ£o fica fora.
12. **Blog**: `blog-list.tsx`, `blog-post.tsx`, `blog-author.tsx`, `blog-taxonomia.tsx`, `blog-dashboard.tsx`, `blog-editor.tsx`, `components/blog/**` â† antigo `blog.*.tsx`.
13. **Institucionais, legais e contas**: `pagina.tsx`, `contato.tsx`, `unsubscribe.tsx`, `login.tsx`, `esqueci-senha.tsx`, `redefinir-senha.tsx`, `aceite.tsx`, `contas-em-breve.tsx`, `AuthMoldura.tsx`, `ContasEmBreveConteudo.tsx`, `quarto.tsx`/`quarto-avatar.tsx` (sÃ³ a moldura da pÃ¡gina, nÃ£o o 3D) e o `ErrorBoundary` de `root.tsx` (404 no formato do antigo: cÃ­rculo `bg-sunken` com `Ghost text-brand`, selo "404", tÃ­tulo "PÃ¡gina perdida no multiverso", `BotaoMarca` "Voltar para o inÃ­cio" + `BotaoSecundario` "Voltar atrÃ¡s"; manter o status 404 do servidor) â† antigo `components/legal/LegalLayout.tsx`, `components/AuthLayout.tsx`, `__root.tsx` (`NotFoundComponent`).

**Fatia 14. Painel: casca e kit** (D10)
14.1. `AdminShell.tsx`: topo `bg-paper/95 border-b border-line backdrop-blur-md` (sai o `bg-night`); logo pequeno + selo "Painel" `rounded-full bg-gradient-brand px-2 py-0.5 text-[0.7rem] font-bold tracking-[0.08em] uppercase`; "Ver o site" e "Sair" em `text-ink-soft hover:text-ink`; gaveta `bg-sidebar` com o mesmo cabeÃ§alho.
14.2. `AdminNav.tsx`: lateral `bg-sidebar border-r border-sidebar-line` (o item jÃ¡ vem da fatia 2); contadores: nÃºmero vermelho = `bg-gradient-brand text-white`, cinza = `bg-sunken text-ink-soft`.
14.3. `AdminBottomNav.tsx`: igual Ã  `BottomNav` do site.
14.4. `admin/ui.tsx`: `Cartao` â†’ `rounded-2xl border border-line bg-surface shadow-card p-5 sm:p-6`, tÃ­tulo com Ã­cone `text-brand dark:text-glow` sem caixinha; `Numero` â†’ `rounded-2xl` + `shadow-card`, e o `escuro` vira `CartaoDestaque` (borda `brand/40`, gradiente sutil, `shadow-glow`, nÃºmero `text-gradient-brand`); `Botao primario` â†’ `bg-gradient-brand shadow-glow hover:opacity-90`, `secundario` â†’ `rounded-full border border-line bg-surface hover:bg-sunken`; `Abas` â†’ as `Abas` do `base.tsx` (mesma API do painel); `Selo`, `Aviso`, `Tabela` (cabeÃ§alho `bg-sunken`, `rounded-2xl`), `Progresso` (`Barra`), `BarraAcoes` e `Confirmar` nos tokens novos. `Cabecalho` com `font-display`.
14.5. Commit: "Painel no visual do antigo: casca e kit".

**Fatia 15. Painel: telas com cores fixas**
15.1. `app/visitas/ui/visitas.css`, `admin/{usuario-ui,CartaoAbertura,CartaoAcesso,CartaoMundo,FaixaPrevia}.tsx`, `routes/admin/{ai-news,configuracoes,quarto,quarto-editar}.tsx` (sÃ³ cores da interface; o palco 3D fica).
15.2. Passar em todas as telas prontas do painel em 1440 e 390 px, claro e escuro. Commit: "Painel no visual do antigo: telas".

**Fatia 16. Docs**
16.1. Reescrever `docs/design.md` (identidade "Antigo escuro": tokens, fontes, casca, componentes base, home; o "Top 10 claro" vai para "HistÃ³rico").
16.2. Atualizar `docs/README.md` (status, PrÃ³ximos passos, PendÃªncias suas) e `docs/decisoes.md`; apagar este plano ou marcÃ¡-lo como concluÃ­do.

EsforÃ§o: **17 fatias** (0 a 16). As fatias 1 a 4 mudam tudo de uma vez (P, M, M, M); home G; telas 6 a 13 de P a M cada;
painel 2 Ã— M; docs P.

## Riscos e cuidados

- **Cache da CDN / HTML igual para todos:** nada de ler sessÃ£o no `loader` para escolher visual. Chips, avatar, "Nv.", contadores e a
  chamada final para visitante seguem pelo navegador (`useViewer`, `useMarcador`) e por variantes CSS (`logado:`, `equipe:`). O pÃ³dio da
  home Ã© pÃºblico e igual para todos (cache no servidor).
- **Tema sem piscar:** o `themeBootstrap` continua no `<head>` antes do CSS pintar; o padrÃ£o escuro Ã© decidido ali, nÃ£o no React.
- **Contraste AA nos dois temas:** os valores da tabela jÃ¡ foram escolhidos para isso (D11, D12). Conferir com o DevTools (painel de
  contraste) em: eyebrow vermelho sobre `surface`, texto do botÃ£o gradiente no ponto mais claro, `ink-soft` sobre `sunken`, chips de ouro e
  rubi no claro, rÃ³tulo de grupo da lateral (`ink-soft/70`: se ficar abaixo de 4,5:1, subir para `ink-soft`). Texto sobre imagem (destaque
  da home) depende do degradÃª `from-paper`: no claro, conferir que o tÃ­tulo continua legÃ­vel (se nÃ£o, usar `from-black/80` no cartÃ£o nos dois temas).
- **Foco visÃ­vel:** manter o anel (o antigo nÃ£o tinha). O item ativo em gradiente nÃ£o pode esconder o anel: `focus-visible:outline-offset-2`.
- **CLS e LCP das fontes:** sÃ³ 2 arquivos, com `preload`, `swap` e reservas com mÃ©tricas (passo 1.3). Medir com Lighthouse (celular) na
  home e numa matÃ©ria antes e depois: CLS nÃ£o pode subir de 0,1 e o LCP nÃ£o pode piorar mais que 200 ms. NÃ£o carregar pesos itÃ¡licos.
- **Tamanho do CSS:** utilitÃ¡rios novos sÃ£o poucos; o `styles.css` antigo **nÃ£o** deve ser copiado inteiro (temas sazonais, molduras de
  perfil, escritÃ³rio etc. ficam fora). Comparar o tamanho do CSS do build antes/depois (meta: atÃ© +10 KB sem compressÃ£o).
- **Raios globais (D13):** `rounded-xl` e `rounded-2xl` ficam maiores em todo o site, inclusive campos e botÃµes do painel. Conferir os
  editores (posts, quiz, quarto) para nada cortar ou desalinhar.
- **AnÃºncios (AdSense):** os espaÃ§os (`AdSlot`) mantÃªm tamanho reservado; o rÃ³tulo "Publicidade" fica `text-ink-soft`. NÃ£o pÃ´r anÃºncio
  dentro de cartÃ£o com `overflow-hidden` + raio sem conferir que o anÃºncio nÃ£o Ã© cortado. Na home, um sÃ³, como no antigo.
- **PainÃ©is escuros:** com o tema escuro padrÃ£o, `night` quase some no fundo; por isso D9. Onde ficar, dar borda `border-line`.
- **Testes:** nÃ£o mudar textos, `aria-label`, `aria-current`, papÃ©is nem a ordem dos itens; `npm test` em cada fatia (de `C:\` maiÃºsculo).
- **React Router:** loaders usam `routePath` (sufixo `.data` ao navegar); o pÃ³dio novo vai no `loader` da home jÃ¡ existente. `npm run build` antes de cada push.
- **Sem migration:** nenhuma fatia cria tabela. Se o pÃ³dio precisar de Ã­ndice novo, ele vira migration aplicada pelo Claude (regra da memÃ³ria).
- **3D do quarto:** nÃ£o mexer nas cores de `app/lib/mundo` nem no palco; sÃ³ a moldura das pÃ¡ginas.

## Como verificar

1. `npm run typecheck`, `npm test` (de `C:\`), `npm run build`, em toda fatia.
2. Navegador em **390, 1100 e 1440 px**, **escuro e claro**, visitante e logado (conta do dono), comparando lado a lado com os prints
   do antigo (fatia 0):
   - Escuro sem escolha salva (janela anÃ´nima): fundo `#0d0d0d`, cartÃµes `#181818`, lateral `#070707`.
   - 1440: lateral de 260 px com logo e "SUA COMUNIDADE OTAKU!", item ativo em pÃ­lula vermelha com brilho; topo da cor do fundo com
     busca redonda; logado: chips dourado e vermelho, avatar com "Nv." e barra.
   - 1100: lateral de 72 px com o Ã­cone do logo; nada se sobrepÃµe no topo.
   - 390: topo com logo + nome, barra de baixo com "Menu", gaveta escura; **nenhuma rolagem lateral**; alvos â‰¥ 44 px.
   - TÃ­tulos em Outfit, texto em Inter (DevTools > Computado > fonte renderizada).
3. Ver o cÃ³digo-fonte (Ctrl+U) logado e deslogado: o HTML do servidor tem que ser igual (sem nome, saldo ou avatar).
4. Lighthouse celular (home e uma matÃ©ria): acessibilidade â‰¥ a de hoje, CLS â‰¤ 0,1, LCP sem piorar mais que 200 ms.
5. Rede: nenhuma chamada a `fonts.googleapis.com`/`fonts.gstatic.com`; `/fonts/*.woff2` com cache longo.
6. **AprovaÃ§Ã£o do dono, por fatia:** depois de cada push, o Claude manda no chat os endereÃ§os para olhar e as larguras (1440 e 390,
   escuro). O dono responde "ok" ou o que ajustar; ajuste pequeno entra na fatia seguinte; a fatia sÃ³ conta como feita no README depois do "ok".

## O que NÃƒO trazer do antigo

- Recursos que nÃ£o existem no novo: Feed ("No feed agora"), Comunidades, ClÃ£s, Eventos, Games/Fig Battle/Jogo da memÃ³ria, VIP/Premium
  promocional, Explorar, ranking completo, indicaÃ§Ãµes, chat flutuante, onboarding e banners de boas-vindas. Nada de link para eles no HTML pÃºblico.
- Temas sazonais (`data-season`, enfeites, `SeasonBanner`), splash de abertura, troca de idioma (`/en` saiu), molduras animadas de perfil,
  emblemas e cor de nome (dependem da etapa 3).
- EstatÃ­sticas do rodapÃ© ("N de AP Coins distribuÃ­das", "N usuÃ¡rios registrados"): ficam fora por agora, porque exigiriam consulta ao banco
  em toda pÃ¡gina pelo `root`; podem voltar depois como nÃºmero cacheado.
- Detalhes tÃ©cnicos do antigo que o novo jÃ¡ resolve melhor: `h-screen overflow-y-auto` na coluna (o novo rola a pÃ¡gina inteira, melhor para
  SSR e restauraÃ§Ã£o de rolagem), `hover:bg-white/5` fixo (vira `hover-soft`), ausÃªncia de anel de foco, `twitter:site @Lovable`.

## Ressalvas tÃ©cnicas (dependem do dono sÃ³ se ele discordar)

- **Vermelho dos botÃµes** (D11) e **ouro/rubi no claro** (D12) ficam levemente diferentes do antigo para passar no contraste AA. Se o dono
  quiser o tom exato do antigo, o custo Ã© reprovar AA no texto dos botÃµes; a recomendaÃ§Ã£o Ã© manter como estÃ¡ no plano.
- **Quem jÃ¡ escolheu "claro"** no site novo continua no claro (a escolha salva em `ap-theme` vale mais que o padrÃ£o). Se o dono quiser
  forÃ§ar todo mundo para o escuro uma vez, basta trocar a chave para `ap-theme-v2` (zera as escolhas); a recomendaÃ§Ã£o Ã© nÃ£o forÃ§ar.
