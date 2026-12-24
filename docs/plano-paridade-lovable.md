# Plano: paridade visual com o site antigo (Lovable)

**Concluído em 2026-12-24** (fatias 0 a 11 e 13 a 16; a 12, do Blog, fica para quando ele abrir). O visual que vale está em
[design.md](design.md); este arquivo fica só para consulta.

Criado em 2026-12-06. Pedido do dono: o layout atual ficou bem pior que o do site antigo (https://animeprofile.lovable.app,
código em `../animeprofile-old/src`). Ele quer o layout novo **no padrão e na semelhança do antigo**, com o critério único:
**o mais parecido possível com o antigo, salvo risco técnico real.** Todas as decisões abaixo já foram tomadas com esse
critério (o dono delegou em 2026-12-06); não há perguntas em aberto, só ressalvas técnicas no fim.

## Objetivo

Trocar a identidade "Top 10 claro" (paleta quente, Sora, faixas `night`) pela do antigo (escuro neutro, vermelho, ouro, Outfit +
Inter, cartões `rounded-2xl` com sombra e brilho vermelho), com a casca (lateral, topo, rodapé) e a home iguais às do antigo,
**sem perder** o que o novo tem de melhor: SSR, cache da CDN com HTML igual para todos, acessibilidade e desempenho.

## Contexto

- **Antigo** (`animeprofile-old/src/styles.css`, `components/Sidebar.tsx`, `TopBar.tsx`, `Footer.tsx`, `MobileBottomNav.tsx`,
  `routes/index.tsx`, `routes/check-in.tsx`): fundo preto neutro, cartões cinza-escuros, lateral esquerda de altura total com o logo
  no alto ("Anime **Profile**" com "Profile" em gradiente + "SUA COMUNIDADE OTAKU!"), topo **sem faixa escura** (mesma cor do fundo,
  borda embaixo) com busca redonda, chips de AP Coins e Rubis, avatar com "Nv." e barra de XP. Títulos de página **dentro do fundo**
  (eyebrow vermelho em caixa alta + `h1` com parte em gradiente), não numa faixa. Item ativo do menu = pílula com gradiente + brilho.
- **Novo** (`app/app.css`, `app/components/layout/*`, `app/components/PageHeader.tsx`): tokens semânticos (`paper`, `surface`,
  `sunken`, `ink`, `ink-soft`, `line`, `brand`, `brand-soft`, `link`, `night`, `glow`) com valores quentes; tema segue o sistema
  (`themeBootstrap` em `ThemeToggle.tsx`); fonte Sora pelo Google Fonts (`root.tsx`, `links`); topo `bg-night` de largura total por
  cima da lateral (`Header.tsx`); lateral `bg-surface` de 256/72 px abaixo do topo (`SideNav.tsx`); `PageHeader` = faixa escura com
  cantos arredondados (20 arquivos usam); item ativo `brand-soft` + barrinha (`nav-estilo.ts`).
- **Vantagem que ajuda:** o novo já usa nomes semânticos em quase tudo. Trocar os **valores** dos tokens muda o site inteiro de uma
  vez; as fatias por tela só acertam formas (raios, sombras, gradientes, títulos) e as cores fixas que escaparam dos tokens.
- **Testes:** nenhum teste em `tests/` depende de classe CSS (conferido: zero `className` em `tests/`). Testes de UI usam texto e
  papéis (`menu-lateral.test.tsx`, `login-ui.test.tsx` etc.): **não mudar rótulos, `aria-label` nem a ordem dos itens do menu.**

## Decisões (critério: o mais parecido com o antigo)

| # | Decisão | Motivo (1 linha) |
|---|---|---|
| D1 | **Tema escuro é o padrão** para quem não tem escolha salva em `ap-theme` (deixa de seguir `prefers-color-scheme`) | A cara do antigo que o dono conhece e mostrou nos prints é a escura |
| D2 | **Tema claro continua como opção** (botão de tema na lateral e no topo), com os tokens claros do antigo | O antigo também tinha claro; quem já escolheu "light" mantém a escolha |
| D3 | **Paleta neutra do antigo** no escuro (pretos e cinzas sem matiz), vermelho, ouro e rubi; o claro do antigo (branco com leve rosado) | Pedido explícito: cores do antigo |
| D4 | **Outfit (títulos) + Inter (texto), hospedadas no próprio site** (`public/fonts`), sem Google Fonts | Iguais ao antigo; local evita uma conexão extra e cookie de terceiro e permite `preload` |
| D5 | **Casca igual à do antigo**: lateral de altura total com logo, topo da cor do fundo, rodapé `bg-sidebar` em colunas | É a parte que mais muda a sensação do site |
| D6 | **Mantém do novo** a lateral recolhível (72 px), a barra de baixo do celular com "Menu", a busca com sugestões e atalho, "Agora", instalar app, pílulas da equipe | São recursos a mais que não mudam a aparência do antigo |
| D7 | **Home na estrutura do antigo** (ordem e desenho das seções de `routes/index.tsx`), com os dados que o novo já tem | Pedido: home igual à do antigo |
| D8 | **`PageHeader` deixa de ser faixa escura** e vira o cabeçalho do antigo (eyebrow + título no fundo da página) | No antigo nenhuma página tem faixa escura |
| D9 | **Painéis `night` somem** das páginas; ficam só onde o antigo também era escuro nos dois temas: palco da Otaku TV e revelação de pacote | Fidelidade; no escuro eles se confundiriam com o fundo |
| D10 | **O `/admin` acompanha** (tokens, `AdminShell`, `AdminNav`, `AdminBottomNav`, `admin/ui.tsx`) | Decisão do dono em 2026-12-06 |
| D11 | **Vermelho dos botões um pouco mais escuro que o do antigo** (`#c94a40` no lugar de `#d5584f` no escuro) | Risco técnico real: texto branco sobre `#d5584f` dá 3,9:1 (reprova AA); `#c94a40` dá 4,6:1 e é visualmente igual |
| D12 | **Ouro e rubi em versão mais escura no claro** (`#946200`, `#b4232c`) quando são texto | O ouro do antigo no claro dá ~2,4:1 sobre branco; reprova AA |
| D13 | **Escala de raios do antigo** (`--radius: 0.875rem`): `rounded-md` 12 px, `rounded-lg` 14 px, `rounded-xl` 18 px, `rounded-2xl` 22 px | No antigo o `rounded-2xl` é 22 px, não os 16 px do Tailwind; é parte do "jeito" dos cartões |
| D14 | **Top 10 da semana sai da home** (continua em `/animes`); a home não ganha seções de recursos que não existem (Feed, VIP) | O antigo não tinha Top 10 na home; recurso inexistente não vira link no HTML público |

## Arquivos afetados

- Tokens e fontes: `app/app.css`, `app/root.tsx`, `app/components/layout/ThemeToggle.tsx`, `public/fonts/*` (novos), `package.json`
  (só se usar `@fontsource-variable/*` como fonte dos arquivos; ver passo 1.2).
- Componentes base (novo): `app/components/base.tsx`.
- Casca: `app/root.tsx`, `app/components/layout/{Header,SideNav,Logo,Footer,BottomNav,BuscaTopo,AgoraTopo,AtalhosVisitante,PainelEquipeTopo,InstalarApp,EconomiaTopo,AcoesLogado,UserMenu,AvisoContas,CookieConsent,VoltarTopo,nav-estilo}.tsx|ts`,
  `app/components/PageHeader.tsx`.
- Telas: `app/routes/*.tsx` (lista por fatia abaixo), `app/components/{posts,sidebar,anime,AnimeTabs,otaku-tv,quiz,stickers,blog,MobileRow,post-extras,form,AuthMoldura,ContasEmBreveConteudo,BotaoSalvar}.tsx`,
  `app/components/{perfil,pacotes,blog}/**`.
- Painel: `app/components/admin/{AdminShell,AdminNav,AdminBottomNav,ui,usuario-ui,CartaoAbertura,CartaoAcesso,CartaoMundo,FaixaPrevia}.tsx`,
  `app/visitas/ui/visitas.css`, `app/routes/admin/*.tsx` (só cores fixas).
- **Não tocar:** `app/lib/mundo/**` e `app/components/mundo/3d/**` (as cores ali são dos móveis e roupas 3D, não do tema).
- Docs: `docs/design.md` (reescrever na última fatia), `docs/decisoes.md`, `docs/README.md`.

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
| `--brand` | `#c2352b` | `#c94a40` | fundo de botão com texto branco (D11) |
| `--brand-ink` | `#ffffff` | `#ffffff` | texto sobre `brand` |
| `--brand-soft` | `#fbedec` | `#2c1917` | fundo de chip/aviso vermelho |
| `--link` | `#c2352b` | `#ef7d73` | links e texto vermelho |
| `--glow` | `#ff9a90` | `#ef7d73` | eyebrow/ícone vermelho no escuro (`dark:text-glow` já espalhado) |
| `--night` | `#111111` | `#070707` | só palco da Otaku TV e revelação de pacote (D9) |
| `--night-ink` | `#f5f5f5` | `#f5f5f5` | texto sobre `night` |
| `--sidebar` (novo) | `#faf8f8` | `#070707` | lateral, gaveta, rodapé (`--sidebar` 0.985/0.13) |
| `--sidebar-line` (novo) | `#e5dede` | `rgb(34 34 34 / 0.5)` | borda da lateral |
| `--coin` (novo) | `#946200` | `#ffb330` | AP Coins (texto) (D12) |
| `--coin-soft` (novo) | `#fdf3dc` | `rgb(255 179 48 / 0.10)` | fundo do chip de AP Coins |
| `--ruby` (novo) | `#b4232c` | `#ea5a62` | Rubis (texto) |
| `--ruby-soft` (novo) | `#fbe9ea` | `rgb(234 90 98 / 0.10)` | fundo do chip de Rubis |
| `--gradient-brand` (novo) | `linear-gradient(135deg, #c2352b, #a32b22)` | `linear-gradient(135deg, #c94a40, #a8362d)` | botões, item ativo, "Nv.", barras |
| `--shadow-card` (novo) | `0 4px 20px rgba(28,20,20,.08)` | `0 8px 32px rgba(5,5,12,.5)` | cartões |
| `--shadow-glow` (novo) | `0 0 32px rgba(194,53,43,.25)` | `0 0 40px rgba(213,88,79,.4)` | destaques, item ativo, logo |
| `ok/warn/info` | mantêm | mantêm | já passam AA |

- `@theme inline`: `--font-sans: "Inter", "Inter Fallback", system-ui, sans-serif;` `--font-display: "Outfit", "Outfit Fallback", system-ui, sans-serif;`
  `--color-sidebar`, `--color-sidebar-line`, `--color-coin`, `--color-coin-soft`, `--color-ruby`, `--color-ruby-soft`;
  raios (D13): `--radius-md: 0.75rem; --radius-lg: 0.875rem; --radius-xl: 1.125rem; --radius-2xl: 1.375rem;` (`sm` e `3xl` ficam os do Tailwind).
- `@layer base`: `h1, h2, h3, h4 { font-family: var(--font-display); letter-spacing: -0.02em; }` (como o antigo).
- Utilitários (Tailwind v4, `@utility`): `bg-gradient-brand` (`background-image: var(--gradient-brand); color: var(--brand-ink)`),
  `text-gradient-brand` (gradiente com `background-clip: text; color: transparent`), `shadow-card`, `shadow-glow`,
  `hover-soft` (`:hover { background-color: color-mix(in oklab, var(--ink) 6%, transparent) }`).
- Foco: continua o anel azul `#2b5bd7` do novo (piso de acessibilidade; o antigo não tinha). No escuro troca para `#6f9cf0`
  (`[data-theme="dark"] :focus-visible { outline-color: #6f9cf0 }`) para dar 3:1 sobre `#0d0d0d`.
- `::selection`: `color-mix(in oklab, var(--brand) 30%, transparent)`.
- `<meta name="theme-color">` em `root.tsx`: `#0d0d0d`.

## Componentes base (fatia 2): `app/components/base.tsx`

Classes literais (o Tailwind precisa enxergá-las por extenso). Cada um exporta também a string de classe (`CARTAO`, `BOTAO_MARCA`...)
para usar em `Link`/`NavLink` sem embrulhar.

| Componente | Classes | Estados / detalhes |
|---|---|---|
| `Cartao` (`CARTAO`) | `rounded-2xl border border-line bg-surface shadow-card` + `p-5 sm:p-6` | Clicável: `transition-colors hover:border-brand/40`; foco pelo anel global |
| `CartaoDestaque` | `relative overflow-hidden rounded-2xl border-2 border-brand/40 bg-gradient-to-br from-brand/15 via-surface to-surface p-6 shadow-glow` | Ícone decorativo grande no canto: `absolute -right-8 -bottom-8 size-48 text-brand/5` (como o cartão do check-in antigo) |
| `Eyebrow` | `inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] uppercase text-brand dark:text-glow` | Ícone opcional `size-3.5` |
| `TituloSecao` | wrapper `mb-6 flex flex-wrap items-end justify-between gap-4`; `Eyebrow` + `h2` `mt-1 font-display text-2xl leading-tight font-bold md:text-3xl`; ação `inline-flex items-center gap-1 text-sm font-semibold text-brand transition-all hover:gap-2 dark:text-glow` com `ChevronRight size-4` | Prop `destaque` = trecho do título com `text-gradient-brand`; `compact` usa `text-xl md:text-2xl` e `mb-1`; mantém o `id` para `aria-labelledby` |
| `TituloComIcone` (h2 de cartão) | `flex items-center gap-2 font-display text-xl font-bold` + ícone `size-5 text-brand dark:text-glow` | Igual aos "Top sequências", "Seu progresso" do antigo |
| `BotaoMarca` (`BOTAO_MARCA`) | `inline-flex items-center justify-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold shadow-glow transition hover:opacity-90 disabled:opacity-50 min-h-11` | Carregando: `Loader2 animate-spin motion-reduce:animate-none` e `aria-busy`; variante `quadrado` usa `rounded-xl` (botões de ação em cartão, como "Resgatar agora") |
| `BotaoSecundario` | `inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 py-3 text-sm font-semibold shadow-card transition hover:bg-sunken min-h-11` | — |
| `Pilula` | `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold` + tom: `marca` (`bg-gradient-brand`), `coin` (`bg-coin-soft text-coin`), `ruby` (`bg-ruby-soft text-ruby`), `neutro` (`border border-line bg-sunken text-ink-soft`) | Números com `tabular-nums` |
| `Barra` (progresso) | trilho `relative h-3 overflow-hidden rounded-full bg-sunken`; preenchimento `h-full bg-gradient-brand transition-all motion-reduce:transition-none` | `role="progressbar"` com `aria-valuenow/min/max` e `aria-label`; variante `fina` = `h-1.5` (XP do topo) |
| `Abas` | lista `flex gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 [scrollbar-width:none]`; aba `rounded-full px-4 py-2 text-sm font-semibold text-ink-soft hover:text-ink`; ativa `bg-gradient-brand text-white shadow-glow` | Links reais (`aria-current="page"`), alvo ≥ 40 px, rolagem lateral no celular sem barra |
| `Selo` (categoria/raridade) | `inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase` + `bg-gradient-brand` (categoria) ou tom | Substitui as etiquetas de categoria dos cartões de matéria (`CategoryBadges` do antigo) |
| `Vazio` | `rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-ink-soft` + ícone `size-10 text-brand/40` | — |
| `Esqueleto` | `animate-pulse rounded-2xl bg-sunken motion-reduce:animate-none` | Só onde há carregamento no navegador (o HTML do servidor já vem pronto) |

`nav-estilo.ts` (mesma fatia): item vira o do antigo
- `BASE`: `group relative flex items-center gap-3 rounded-lg px-3 text-sm font-medium motion-safe:transition-colors motion-safe:duration-150`
- `ATIVO`: `bg-gradient-brand text-white shadow-glow` (sem a barrinha `before:`)
- `NORMAL`: `text-ink hover-soft` (no escuro o texto da lateral fica `text-[#cecece]`: usar `text-ink/85`)
- ícone `size-[18px]`; ativo herda branco; normal `text-ink-soft group-hover:text-ink`
- `ROTULO_GRUPO`: `px-3 pb-2 text-[11px] font-semibold tracking-[0.18em] text-ink-soft/70 uppercase`
- altura: `h-10` (gaveta `h-11`), sem mudança de API (`classeItem`, `classeIcone` continuam).
Isto vale também para o `AdminNav` (usa o mesmo arquivo).

## Casca (fatias 3 e 4): antes x depois

| Parte | Hoje (novo) | Depois (como o antigo) |
|---|---|---|
| Estrutura | Topo `night` de largura total; abaixo, lateral + conteúdo | **Lateral de altura total à esquerda**; à direita, coluna com topo, aviso, conteúdo e rodapé |
| Lateral ≥1280 px | 256 px `bg-surface`, começa abaixo do topo, sem logo | **260 px `bg-sidebar` `border-r border-sidebar-line`**, `sticky top-0 h-dvh`, logo no alto, itens do antigo, pé com tema e recolher; recolhida 72 px (D6) |
| Lateral 1024–1279 px | 72 px | 72 px, com o ícone do logo no alto (bloco de 72 px de altura, alinhado ao topo) |
| Logo | No topo escuro | **No alto da lateral**: `px-6 py-5`, imagem `size-10 rounded-xl shadow-glow`, "Anime" + `<span class="text-gradient-brand">Profile</span>` em `font-display text-lg font-bold`, abaixo `text-[10px] tracking-[0.2em] uppercase text-ink-soft` "Sua comunidade otaku!"; recolhida: só a imagem centralizada |
| Topo | `bg-night/95` com texto branco | **`bg-paper/95 backdrop-blur-md border-b border-line`**, texto `ink`; altura 60 px (<1024) e 72 px (≥1024), `--altura-topo` igual a hoje |
| Busca | Campo no topo escuro | **Pílula** `h-11 w-full max-w-xl rounded-full border border-line bg-sunken pl-11 pr-4 text-sm placeholder:text-ink-soft focus:bg-surface`, lupa `size-4` à esquerda, dica `kbd` "/" à direita (`rounded-md border border-line px-1.5 text-[11px] text-ink-soft`); ocupa o espaço livre (`flex-1`) a partir de 640 px; no celular, ícone de lupa abre o diálogo que já existe |
| Logado (direita) | Ícones e chips claros sobre escuro | Ícones Check-in, Mensagens, Sino: `relative rounded-full p-2 hover-soft`, ícone `size-5 text-ink-soft`; ponto `absolute right-1 top-1 size-2 rounded-full bg-brand shadow-glow`; contador `min-w-[1.1rem] h-[1.1rem] rounded-full bg-brand text-[10px] font-bold text-white border-2 border-paper`. **Chips** (≥640 px): sequência (`Flame` laranja, `Pilula neutro`), AP Coins (`Pilula coin` com `Coins`), Rubis (`Pilula ruby` com `Gem`). Depois `border-l border-line pl-3`: avatar `size-10 rounded-full ring-2 ring-brand/40`, nome `text-sm font-semibold` + `ChevronDown`, linha de baixo `w-40`: selo "Nv. N" `rounded bg-gradient-brand px-1.5 py-0.5 text-[10px] font-bold`, `Barra fina`, "x/y" `text-[10px] tabular-nums text-ink-soft` |
| Visitante (direita) | "Entrar" + "Contas em breve" vermelho | `border-l border-line pl-3`: "Entrar" `px-3 py-2 text-sm font-medium text-ink-soft hover:text-ink` + "Contas em breve" como `BotaoMarca` compacto (`px-4 py-2`) |
| Extras do novo | Agora, atalhos, pílulas da equipe, instalar | Ficam, trocando `text-white*`, `bg-white/*`, `text-night-ink*`, `border-white/*` por `text-ink-soft hover:text-ink`, `hover-soft`, `border-line` |
| Celular, topo | Logo, busca, tema, "Em breve" | Como o antigo: logo `size-8 rounded-lg shadow-glow` + nome com gradiente (≥430 px), lupa, ícones do logado, avatar; visitante: "Entrar" + "Cadastrar"→"Em breve" (`BotaoMarca` `px-3 py-2 text-xs`) |
| Gaveta | Cabeçalho `night`, fundo `surface` | Fundo `bg-sidebar`; cabeçalho = o bloco do logo da lateral + botão fechar; resto igual (cartão da conta, busca, atalhos 2×2 com ícone `text-brand`, grupos, tema) |
| Barra de baixo | `bg-surface/95`, ativo com barrinha `brand` | `bg-paper/95 border-t border-line backdrop-blur-md`; item `text-[10px] font-medium`; ativo `text-ink` com ícone `text-brand dark:text-glow` e linha `absolute inset-x-4 top-0 h-[2px] rounded-full bg-gradient-brand`; mantém o 5º item "Menu" (D6) |
| Rodapé | `bg-surface`, colunas, redes em texto | **`relative mt-20 border-t border-line bg-sidebar`**; grade `grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-8 px-6 py-12 lg:px-10`; bloco da marca `col-span-2`: logo `size-10 rounded-xl shadow-glow` + "Anime **Profile**" `font-display text-xl font-bold`, descrição `text-sm text-ink-soft max-w-sm`, redes como **botões redondos** `size-9 grid place-items-center rounded-full border border-line bg-surface hover:border-brand/50 hover:text-brand` (ícones lucide; TikTok em SVG como no antigo); títulos de coluna `mb-3 text-xs font-bold tracking-[0.18em] uppercase`; links `text-sm text-ink-soft hover:text-brand`; barra de baixo `border-t border-line py-5 text-xs text-ink-soft` com © à esquerda e Termos, Privacidade, Cookies, Sobre, Preferências de cookies (com ícone `Cookie`) à direita |
| `PageHeader` | Faixa `night` com cantos arredondados | `header` sem fundo: `px-3 sm:px-4 lg:px-8 pt-8 mb-6` (mesma largura do conteúdo da tela), `Eyebrow` (prop `label`, ícone opcional nova prop `icon`), `h1` `mt-1 font-display text-3xl font-bold md:text-4xl`, prop nova `destaque` (trecho final em `text-gradient-brand`), `intro` `mt-2 max-w-2xl text-ink-soft`; `children` abaixo |

Layout do `root.tsx` depois (só a parte do site; `/admin` e `/login` continuam à parte):

```
<a href="#conteudo">Pular para o conteúdo</a>
<div class="flex min-h-dvh">
  <SideNav />                                  (hidden lg:block; sticky top-0 h-dvh)
  <div class="flex min-w-0 flex-1 flex-col overflow-x-clip pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
    <Header />                                 (sticky top-0 z-30)
    <AvisoContas /> <main id="conteudo" class="flex-1">…</main> <Footer />
  </div>
</div>
<BottomNav /> <VoltarTopo />
```

O que depende de sessão continua nascendo **no navegador** (`useViewer`, `useMarcador`, variantes `logado:`/`equipe:`): o HTML
do servidor é o mesmo para todos e a CDN continua cacheando.

## Home (fatia 5): ordem do antigo (`animeprofile-old/src/routes/index.tsx`)

Contêiner: `px-3 sm:px-4 lg:px-10 py-6 sm:py-8 space-y-8 sm:space-y-12` (largura total da coluna, como o antigo; sem `max-w-[1328px]`).
Para cada seção, abrir a função equivalente no antigo e copiar o desenho (classes), trocando a busca de dados pelo `loader` do novo.

1. **Destaque** (`HeroSection`): grade `grid-cols-1 lg:grid-cols-3 gap-5`; cartão grande `lg:col-span-2 h-[360px] sm:h-[460px] rounded-3xl border border-line shadow-card` com imagem, `bg-gradient-to-t from-paper via-paper/70 to-transparent`, `Eyebrow` "Destaque do dia" com `Flame`, título `text-2xl sm:text-3xl md:text-4xl font-display font-bold`, resumo 2 linhas, pílula "Ler matéria/Ler artigo" `BotaoMarca`, tempo de leitura e comentários; à direita 2 cartões empilhados `min-h-[160px] sm:min-h-[220px] rounded-3xl` com `Selo` de categoria, título e data. Regra de escolha: a do antigo (`heroPicks`: o mais recente + 2, um deles o artigo em alta entre os 30 últimos). **Substitui o carrossel `Hero`.** Imagem do cartão grande com `fetchpriority="high"`, `width/height` e `srcset` (é o LCP); as outras `loading="lazy"`. Mantém a regra de capa ≥1280 px do `design.md` para o cartão grande.
2. **Top 3 do mês | Animes no ar hoje** (`TopRankingStrip` + `HomepageAnimeStrip`): `grid-cols-1 lg:grid-cols-2 gap-5 items-stretch`. Pódio (2º, 1º, 3º) por XP do mês, **só de contas com perfil público** (`users.released_at` preenchido, mesma regra de `/u/:username`), lido no `loader` com cache; com menos de 3, o cartão some e "No ar hoje" ocupa as 2 colunas.
3. **Temporada** (`SeasonalAnimeStrip`).
4. **Artigos** (`ArticlesSection`), sem repetir os do destaque.
5. **Notícias** (`NewsSection`), sem repetir os do destaque.
6. **Otaku TV** (`OtakuTvStrip`).
7. **Quiz** (`QuizStrip`).
8. **Anúncio** `AdSlot slot="list"` (um só, como no antigo).
9. **Figurinhas** (`StickersSection`), com a coleção real do novo.
10. **Blog** (`BlogHomeSection`).
11. **Últimos comentários** (metade "Últimos comentários" do `CommunityPulseSection`; a metade "No feed agora" fica fora, D14).
12. **O diferencial** (`GamificationStrip` + `FeatureCard`).
13. **Em alta + Mais lidos** (`TrendingSection`).
14. **Chamada final** (`CTAFinal`): `rounded-3xl bg-gradient-brand p-8 md:p-12 shadow-glow` com o pontilhado; botão "Contas em breve" (sem `/cadastro` enquanto o cadastro não abrir); escondida para logado por CSS (`logado:hidden`), não por sessão no servidor.
Fora: `SeasonShelf`, `VipHomeCard`, banners de boas-vindas e Top 10 da semana (D14). `meta`, JSON-LD e `loader` continuam os de hoje
(acrescentando só o que o pódio precisar).

## Passos

Cada fatia = **um commit**, com `npm run typecheck`, `npm test` (a partir de `C:\` maiúsculo) e `npm run build` antes do push.
Depois do push, conferir o deploy no Coolify e a tela no ar.

**Fatia 0. Fotos "antes" (sem commit de código)**
1. Tirar prints de home, `/noticias`, uma matéria, `/animes`, uma ficha, `/quiz`, `/figurinhas`, `/u/<alguém>`, `/check-in`, `/blog`,
   `/sobre` e `/admin` em 390, 1100 e 1440 px, claro e escuro, e os mesmos endereços do antigo nos prints do dono, para comparar.
   Guardar no scratchpad (não no repositório).

**Fatia 1. Tokens, fontes e tema padrão** — ✅ feita em 2026-12-06 (métricas do Outfit Fallback aproximadas; `/fonts` com cache de 1 ano em `server-app.js`)
1.1. Em `app/app.css`, trocar os valores de `:root` e `[data-theme="dark"]` pela tabela "Tokens"; acrescentar os tokens novos, o
     `@theme inline` (fontes, cores novas, raios D13), as regras de base e os utilitários.
1.2. Baixar Inter (variável, eixo `wght` 400–700) e Outfit (variável, `wght` 500–800), **só o subconjunto latin** (inclui acentos do
     português), em `woff2`, para `public/fonts/inter-latin-var.woff2` e `public/fonts/outfit-latin-var.woff2` (fonte dos arquivos:
     pacotes `@fontsource-variable/inter` e `@fontsource-variable/outfit`, copiando o `*-latin-wght-normal.woff2`; não importar o CSS
     do pacote). Licença OFL: incluir `public/fonts/OFL.txt`.
1.3. `@font-face` no `app.css` para as duas, com `font-display: swap` e `unicode-range` do latin; e as fontes de reserva com métricas
     ajustadas para não pular a página ao trocar: `"Inter Fallback"` = `local("Arial")` com `size-adjust: 107.06%; ascent-override: 90.49%;
     descent-override: 22.56%; line-gap-override: 0%`, e `"Outfit Fallback"` = `local("Arial")` com valores medidos por
     `npx @capsizecss/unpack` (ou `fontaine`) sobre o arquivo do Outfit (rodar uma vez e colar os números; não vira dependência).
1.4. `app/root.tsx`: tirar os 3 `links` do Google Fonts; pôr 2 `preload` (`as: "font"`, `type: "font/woff2"`, `crossOrigin: "anonymous"`)
     para os dois arquivos; `theme-color` `#0d0d0d`. Conferir que o servidor manda `Cache-Control` longo para `/fonts/*` (mesma regra
     dos outros arquivos de `public/`; se não houver, acrescentar em `server-app.js` com `max-age=31536000, immutable` e nomes com versão).
1.5. `ThemeToggle.tsx`: no `themeBootstrap`, sem `ap-theme` salvo → `"dark"` (D1). O botão continua igual; o ícone `Sun` fica `text-coin`
     (como o antigo).
1.6. Varredura de cores fixas fora dos tokens (lista no `Grep` por `#c2352b|#a92c23|194,\s?53,\s?43|#ff9a90|#0d0d10`), **fora de
     `app/lib/mundo` e `app/components/mundo/3d`**: trocar por `var(--brand)`, `bg-brand`, `shadow-glow` etc. Arquivos: `PageHeader.tsx`,
     `Header.tsx`, `CookieConsent.tsx`, `AuthMoldura.tsx`, `anime.tsx`, `blog.tsx`, `blog/BarraAcoes.tsx`, `blog/autor/MeuBlog.tsx`, `otaku-tv.tsx`,
     `pacotes/RevelacaoPacote.tsx`, `perfil/VitrineFigurinhas.tsx`, `posts.tsx`, `quiz.tsx`, `sidebar.tsx`, `stickers.tsx`, `routes/home.tsx`,
     `routes/blog-list.tsx`, `routes/login.tsx`, `admin/ui.tsx`, `visitas/ui/visitas.css`. **Não mexer** em `server/auth/emails.server.ts` (e-mail tem cor própria).
1.7. Conferência: site no escuro por padrão, fontes certas (DevTools > Rede: só `/fonts/*`, nenhuma chamada a `fonts.googleapis.com`),
     nada ilegível nos dois temas. Commit: "Visual do antigo: tokens, Outfit + Inter locais e escuro padrão".

**Fatia 2. Componentes base e estilo do menu** — ✅ feita em 2026-12-06 (`base.tsx`, `nav-estilo.ts` do antigo, `PageHeader` sem faixa escura; cores `white/*` das telas trocadas por tokens)
2.1. Criar `app/components/base.tsx` com os componentes da tabela, cada um com comentário de 1 linha.
2.2. Trocar `nav-estilo.ts` pelo estilo do antigo (lateral do site e `AdminNav` mudam juntos).
2.3. `PageHeader.tsx` no formato novo (props `icon` e `destaque` opcionais; `label`, `title`, `intro`, `children` continuam). As 20 telas
     que usam mudam sozinhas; conferir que nenhuma depende do fundo escuro (ex.: texto `text-white` dentro de `children` em
     `animes.tsx`, `figurinhas.tsx`, `figurinha-album.tsx`, `busca.tsx`, `posts-list.tsx`, `taxonomia.tsx`: trocar por tokens).
2.4. Commit: "Visual do antigo: componentes base, menu e cabeçalho de página".

**Fatia 3. Casca no computador** — ✅ feita em 2026-12-07 (lateral de altura total com logo, topo da cor do fundo, chips/busca em tokens; falta ver no navegador e ajustar detalhes)
3.1. `root.tsx`: nova estrutura (bloco acima).
3.2. `SideNav.tsx`: `sticky top-0 h-dvh`, `bg-sidebar border-r border-sidebar-line`, larguras `lg:w-[72px] xl:w-[260px] xl:mini:w-[72px]`;
     bloco do logo no alto (novo `Logo variant="lateral"` em `Logo.tsx`); pé com a caixa de tema do antigo
     (`flex items-center justify-between rounded-lg border border-line px-3 py-1.5 text-xs text-ink-soft`) e o botão recolher.
3.3. `Header.tsx`: fundo `bg-paper/95 border-b border-line`; `Logo` só abaixo de 1024 px (`lg:hidden`); busca em pílula `flex-1`;
     classes claras-sobre-escuro trocadas por tokens em `Header`, `BuscaTopo`, `AgoraTopo`, `AtalhosVisitante`, `PainelEquipeTopo`,
     `InstalarApp`, `AcoesLogado`, `EconomiaTopo` (chips `Pilula`, a partir de `sm:` como no antigo), `UserMenu` (gatilho com avatar, nome, "Nv." e `Barra fina`).
3.4. Conferir os `sticky` que contam com o topo (`StickyGroup` de `sidebar.tsx`, barras dos editores com `--altura-topo`): devem
     continuar grudando logo abaixo do topo.
3.5. Commit: "Visual do antigo: lateral com logo e topo da cor do fundo".

**Fatia 4. Casca no celular e rodapé** ✅
4.1. Topo do celular, gaveta (`bg-sidebar`, cabeçalho = logo da lateral), `BottomNav.tsx` e `VoltarTopo` nos tokens novos.
4.2. `Footer.tsx` no desenho do antigo (tabela). Os links continuam vindo de `~/lib/nav` (`FOOTER_LINKS`, `INSTITUTIONAL`, `LEGAL_LINKS`,
     `SOCIAL`; acrescentar o nome do ícone em `SOCIAL`). Rodapé continua igual para todos (sem itens de logado).
4.3. `CookieConsent.tsx` e `AvisoContas.tsx`: cartão `rounded-2xl border border-line bg-surface shadow-card`, botão aceitar `BotaoMarca`.
4.4. Commit: "Visual do antigo: celular, gaveta e rodapé".

**Fatia 5. Home** ✅ (seção "Home" acima): `routes/home.tsx` e os componentes que ela usa (`posts.tsx`, `anime.tsx`, `stickers.tsx`,
`quiz.tsx`, `otaku-tv.tsx`, `blog.tsx`, `MobileRow.tsx`), mais a consulta do pódio em `app/server/` com teste de banco
(`tests/home-podio-db.test.ts`: só contas liberadas, ordem por XP do mês, no máximo 3). Commit: "Home no formato do antigo".

**Fatias 6 a 13. Telas** (em cada uma: abrir a rota do antigo indicada, copiar estrutura e classes, trocar dados pelos do novo,
`PageHeader`/`TituloSecao`/`Cartao`/`BotaoMarca`/`Abas`/`Pilula` no lugar das versões soltas, raios arbitrários `rounded-[9px|14px|18px|28px]`
viram `rounded-xl`/`rounded-2xl`/`rounded-3xl`):
6. ✅ **Notícias e artigos**: `posts-list.tsx`, `post.tsx`, `taxonomia.tsx`, `busca.tsx`, `components/sidebar.tsx`, `posts.tsx`, `post-extras.tsx`
   ← antigo `news.tsx`, `noticias.$slug.tsx`, `artigos.$slug.tsx`, `categoria.$slug.tsx`, `tag.$slug.tsx`, `busca.tsx`, `components/posts/PostSidebar.tsx`, `NewsHubSidebar.tsx`.
   Atenção: `.prose-ap` (texto da matéria) troca só cores e fonte; medida de linha e espaçamentos ficam (são melhores para leitura).
7. ✅ **Animes**: `animes.tsx`, `anime.tsx`, `personagem.tsx`, `animes-calendario.tsx`, `AnimeTabs.tsx`, `components/anime.tsx` ← antigo `animes.tsx`, `animes.index.tsx`, `animes.$id.tsx`. O Top 10 com números gigantes fica aqui.
8. ✅ **Otaku TV e Quiz**: `otaku-tv.tsx` (rota e componente; palco continua `night`), `quiz-list.tsx`, `quiz.tsx` ← antigo `otaku-tv.tsx`, `quiz.index.tsx`, `quiz.$slug.tsx`.
9. **Figurinhas e coleção**: `figurinhas.tsx`, `figurinha-album.tsx`, `stickers.tsx`, `components/pacotes/**` ← antigo `figurinhas.index.tsx`, `figurinhas.$slug.tsx`. Trazer as molduras de raridade e o brilho (foil) do `styles.css` antigo (`.sticker-frame--*`, `.sticker-foil--*`, com o bloco de `prefers-reduced-motion` e sem `will-change`) se o novo ainda não tiver equivalente.
10. **Perfil e conta**: `perfil-publico.tsx`, `components/perfil/**`, `configuracoes.tsx`, `salvos.tsx`, `notificacoes.tsx` ← antigo `u.$username.tsx`, `perfil.tsx`, `components/account/*`.
11. **Check-in**: `check-in.tsx` ← antigo `check-in.tsx` (o mais fiel de todos: cabeçalho com `CalendarCheck`, cartão "Seu progresso" + cartão do dia `CartaoDestaque` em `lg:grid-cols-[1fr_360px]`, `Barra` do ciclo com marcas, grade de 30 dias `grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-10`). "Top sequências" só se já existir dado público; senão fica fora.
12. **Blog**: `blog-list.tsx`, `blog-post.tsx`, `blog-author.tsx`, `blog-taxonomia.tsx`, `blog-dashboard.tsx`, `blog-editor.tsx`, `components/blog/**` ← antigo `blog.*.tsx`.
13. **Institucionais, legais e contas**: `pagina.tsx`, `contato.tsx`, `unsubscribe.tsx`, `login.tsx`, `esqueci-senha.tsx`, `redefinir-senha.tsx`, `aceite.tsx`, `contas-em-breve.tsx`, `AuthMoldura.tsx`, `ContasEmBreveConteudo.tsx`, `quarto.tsx`/`quarto-avatar.tsx` (só a moldura da página, não o 3D) e o `ErrorBoundary` de `root.tsx` (404 no formato do antigo: círculo `bg-sunken` com `Ghost text-brand`, selo "404", título "Página perdida no multiverso", `BotaoMarca` "Voltar para o início" + `BotaoSecundario` "Voltar atrás"; manter o status 404 do servidor) ← antigo `components/legal/LegalLayout.tsx`, `components/AuthLayout.tsx`, `__root.tsx` (`NotFoundComponent`).

**Fatia 14. Painel: casca e kit** (D10)
14.1. `AdminShell.tsx`: topo `bg-paper/95 border-b border-line backdrop-blur-md` (sai o `bg-night`); logo pequeno + selo "Painel" `rounded-full bg-gradient-brand px-2 py-0.5 text-[0.7rem] font-bold tracking-[0.08em] uppercase`; "Ver o site" e "Sair" em `text-ink-soft hover:text-ink`; gaveta `bg-sidebar` com o mesmo cabeçalho.
14.2. `AdminNav.tsx`: lateral `bg-sidebar border-r border-sidebar-line` (o item já vem da fatia 2); contadores: número vermelho = `bg-gradient-brand text-white`, cinza = `bg-sunken text-ink-soft`.
14.3. `AdminBottomNav.tsx`: igual à `BottomNav` do site.
14.4. `admin/ui.tsx`: `Cartao` → `rounded-2xl border border-line bg-surface shadow-card p-5 sm:p-6`, título com ícone `text-brand dark:text-glow` sem caixinha; `Numero` → `rounded-2xl` + `shadow-card`, e o `escuro` vira `CartaoDestaque` (borda `brand/40`, gradiente sutil, `shadow-glow`, número `text-gradient-brand`); `Botao primario` → `bg-gradient-brand shadow-glow hover:opacity-90`, `secundario` → `rounded-full border border-line bg-surface hover:bg-sunken`; `Abas` → as `Abas` do `base.tsx` (mesma API do painel); `Selo`, `Aviso`, `Tabela` (cabeçalho `bg-sunken`, `rounded-2xl`), `Progresso` (`Barra`), `BarraAcoes` e `Confirmar` nos tokens novos. `Cabecalho` com `font-display`.
14.5. Commit: "Painel no visual do antigo: casca e kit".

**Fatia 15. Painel: telas com cores fixas**
15.1. `app/visitas/ui/visitas.css`, `admin/{usuario-ui,CartaoAbertura,CartaoAcesso,CartaoMundo,FaixaPrevia}.tsx`, `routes/admin/{ai-news,configuracoes,quarto,quarto-editar}.tsx` (só cores da interface; o palco 3D fica).
15.2. Passar em todas as telas prontas do painel em 1440 e 390 px, claro e escuro. Commit: "Painel no visual do antigo: telas".

**Fatia 16. Docs**
16.1. Reescrever `docs/design.md` (identidade "Antigo escuro": tokens, fontes, casca, componentes base, home; o "Top 10 claro" vai para "Histórico").
16.2. Atualizar `docs/README.md` (status, Próximos passos, Pendências suas) e `docs/decisoes.md`; apagar este plano ou marcá-lo como concluído.

Esforço: **17 fatias** (0 a 16). As fatias 1 a 4 mudam tudo de uma vez (P, M, M, M); home G; telas 6 a 13 de P a M cada;
painel 2 × M; docs P.

## Riscos e cuidados

- **Cache da CDN / HTML igual para todos:** nada de ler sessão no `loader` para escolher visual. Chips, avatar, "Nv.", contadores e a
  chamada final para visitante seguem pelo navegador (`useViewer`, `useMarcador`) e por variantes CSS (`logado:`, `equipe:`). O pódio da
  home é público e igual para todos (cache no servidor).
- **Tema sem piscar:** o `themeBootstrap` continua no `<head>` antes do CSS pintar; o padrão escuro é decidido ali, não no React.
- **Contraste AA nos dois temas:** os valores da tabela já foram escolhidos para isso (D11, D12). Conferir com o DevTools (painel de
  contraste) em: eyebrow vermelho sobre `surface`, texto do botão gradiente no ponto mais claro, `ink-soft` sobre `sunken`, chips de ouro e
  rubi no claro, rótulo de grupo da lateral (`ink-soft/70`: se ficar abaixo de 4,5:1, subir para `ink-soft`). Texto sobre imagem (destaque
  da home) depende do degradê `from-paper`: no claro, conferir que o título continua legível (se não, usar `from-black/80` no cartão nos dois temas).
- **Foco visível:** manter o anel (o antigo não tinha). O item ativo em gradiente não pode esconder o anel: `focus-visible:outline-offset-2`.
- **CLS e LCP das fontes:** só 2 arquivos, com `preload`, `swap` e reservas com métricas (passo 1.3). Medir com Lighthouse (celular) na
  home e numa matéria antes e depois: CLS não pode subir de 0,1 e o LCP não pode piorar mais que 200 ms. Não carregar pesos itálicos.
- **Tamanho do CSS:** utilitários novos são poucos; o `styles.css` antigo **não** deve ser copiado inteiro (temas sazonais, molduras de
  perfil, escritório etc. ficam fora). Comparar o tamanho do CSS do build antes/depois (meta: até +10 KB sem compressão).
- **Raios globais (D13):** `rounded-xl` e `rounded-2xl` ficam maiores em todo o site, inclusive campos e botões do painel. Conferir os
  editores (posts, quiz, quarto) para nada cortar ou desalinhar.
- **Anúncios (AdSense):** os espaços (`AdSlot`) mantêm tamanho reservado; o rótulo "Publicidade" fica `text-ink-soft`. Não pôr anúncio
  dentro de cartão com `overflow-hidden` + raio sem conferir que o anúncio não é cortado. Na home, um só, como no antigo.
- **Painéis escuros:** com o tema escuro padrão, `night` quase some no fundo; por isso D9. Onde ficar, dar borda `border-line`.
- **Testes:** não mudar textos, `aria-label`, `aria-current`, papéis nem a ordem dos itens; `npm test` em cada fatia (de `C:\` maiúsculo).
- **React Router:** loaders usam `routePath` (sufixo `.data` ao navegar); o pódio novo vai no `loader` da home já existente. `npm run build` antes de cada push.
- **Sem migration:** nenhuma fatia cria tabela. Se o pódio precisar de índice novo, ele vira migration aplicada pelo Claude (regra da memória).
- **3D do quarto:** não mexer nas cores de `app/lib/mundo` nem no palco; só a moldura das páginas.

## Como verificar

1. `npm run typecheck`, `npm test` (de `C:\`), `npm run build`, em toda fatia.
2. Navegador em **390, 1100 e 1440 px**, **escuro e claro**, visitante e logado (conta do dono), comparando lado a lado com os prints
   do antigo (fatia 0):
   - Escuro sem escolha salva (janela anônima): fundo `#0d0d0d`, cartões `#181818`, lateral `#070707`.
   - 1440: lateral de 260 px com logo e "SUA COMUNIDADE OTAKU!", item ativo em pílula vermelha com brilho; topo da cor do fundo com
     busca redonda; logado: chips dourado e vermelho, avatar com "Nv." e barra.
   - 1100: lateral de 72 px com o ícone do logo; nada se sobrepõe no topo.
   - 390: topo com logo + nome, barra de baixo com "Menu", gaveta escura; **nenhuma rolagem lateral**; alvos ≥ 44 px.
   - Títulos em Outfit, texto em Inter (DevTools > Computado > fonte renderizada).
3. Ver o código-fonte (Ctrl+U) logado e deslogado: o HTML do servidor tem que ser igual (sem nome, saldo ou avatar).
4. Lighthouse celular (home e uma matéria): acessibilidade ≥ a de hoje, CLS ≤ 0,1, LCP sem piorar mais que 200 ms.
5. Rede: nenhuma chamada a `fonts.googleapis.com`/`fonts.gstatic.com`; `/fonts/*.woff2` com cache longo.
6. **Aprovação do dono, por fatia:** depois de cada push, o Claude manda no chat os endereços para olhar e as larguras (1440 e 390,
   escuro). O dono responde "ok" ou o que ajustar; ajuste pequeno entra na fatia seguinte; a fatia só conta como feita no README depois do "ok".

## O que NÃO trazer do antigo

- Recursos que não existem no novo: Feed ("No feed agora"), Comunidades, Clãs, Eventos, Games/Fig Battle/Jogo da memória, VIP/Premium
  promocional, Explorar, ranking completo, indicações, chat flutuante, onboarding e banners de boas-vindas. Nada de link para eles no HTML público.
- Temas sazonais (`data-season`, enfeites, `SeasonBanner`), splash de abertura, troca de idioma (`/en` saiu), molduras animadas de perfil,
  emblemas e cor de nome (dependem da etapa 3).
- Estatísticas do rodapé ("N de AP Coins distribuídas", "N usuários registrados"): ficam fora por agora, porque exigiriam consulta ao banco
  em toda página pelo `root`; podem voltar depois como número cacheado.
- Detalhes técnicos do antigo que o novo já resolve melhor: `h-screen overflow-y-auto` na coluna (o novo rola a página inteira, melhor para
  SSR e restauração de rolagem), `hover:bg-white/5` fixo (vira `hover-soft`), ausência de anel de foco, `twitter:site @Lovable`.

## Ressalvas técnicas (dependem do dono só se ele discordar)

- **Vermelho dos botões** (D11) e **ouro/rubi no claro** (D12) ficam levemente diferentes do antigo para passar no contraste AA. Se o dono
  quiser o tom exato do antigo, o custo é reprovar AA no texto dos botões; a recomendação é manter como está no plano.
- **Quem já escolheu "claro"** no site novo continua no claro (a escolha salva em `ap-theme` vale mais que o padrão). Se o dono quiser
  forçar todo mundo para o escuro uma vez, basta trocar a chave para `ap-theme-v2` (zera as escolhas); a recomendação é não forçar.
