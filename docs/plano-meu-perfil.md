# Plano: tela "Meu perfil" (`/u/:username` com a faixa do dono)

Plano temporário, escrito em 2026-12-06 pelo planejador. Primeiro item do redesenho do menu do usuário (o dono revisa
item por item). Vem depois do [plano-fechar-menus-e-abrir-usuarios.md](plano-fechar-menus-e-abrir-usuarios.md)
(fatia 7 criou `/u/:username`, `/perfil` e `/configuracoes`) e do [plano-economia-etapa2.md](plano-economia-etapa2.md)
(nível, XP, saldos, check-in e pacotes no ar). **Sem migration.**

## Objetivo

Transformar `/u/:username` numa página de perfil de verdade, bonita para quem visita (identidade, números públicos,
vitrine de figurinhas, coleção, blog, animes favoritos) e útil para o dono, que vê **por cima da mesma página** uma faixa
só dele com saldos, check-in do dia, progresso de nível e atalhos, sem mudar o HTML que o visitante recebe.

## Contexto

- **Hoje:** `/perfil` (`app/routes/perfil.ts`) só redireciona para `/u/:username` (ou para `/configuracoes` se a conta
  não tem @). `/u/:username` (`app/routes/perfil-publico.tsx`) não lê a sessão (cacheável) e mostra capa, foto, nome, @,
  "Membro desde", selo de nível e Premium, "Sobre", "Coleção" (3 álbuns), "Blog" (3 títulos) e um cartão com seguidores e
  seguindo. O botão "Editar perfil" aparece só no navegador do dono (`useViewer`).
- **Falta:** nada da economia aparece para o dono (ele precisa ir ao topo ou ao `/check-in`), a coleção é uma lista seca,
  não há vitrine de figurinhas (a coluna `user_stickers.favorite` veio do antigo e nunca é lida), os animes favoritos
  importados (`anime_favorites`, 348 linhas, com título e capa) não aparecem, o quarto não aparece e os estados vazios
  são iguais para o dono e para o visitante.
- **Dados que já existem e bastam:** `/api/eu` já devolve `economia` (`sequencia`, `apCoins`, `rubis`, `nivel`, `xp`,
  `xpProximo`, `checkinDisponivel`, `naoLidas`) para o logado (`app/server/economia-topo.server.ts`). A faixa do dono usa
  só isso: **nenhum endpoint novo para a faixa**.
- O site antigo (`../animeprofile-old/src/routes/perfil.tsx`) tinha abas (Visão geral, Publicações, Blog, Álbuns, Quarto,
  Conquistas, Progresso) e uma lista "complete seu perfil" (foto, capa, sobre mim, 3 animes favoritos, aniversário ou
  local). Ficamos com uma página só, sem abas (pouco conteúdo por aba hoje), e com a lista "complete seu perfil" na faixa
  do dono.

## Decisões deste plano (propostas; o dono pode mudar pelas perguntas)

1. **Uma página só (`/u/:username`) + faixa do dono no navegador.** `/perfil` continua sendo só o redirecionamento.
   **Por quê:** o dono vê exatamente o que os outros veem (com a faixa por cima e um botão "Ver como visitante"), não há
   duas telas para manter, o link que ele compartilha é o mesmo que ele abre, e o HTML público continua cacheável.
2. **Público x privado:**

   | Dado | Visitante | Dono (faixa, só no navegador) |
   |---|---|---|
   | Nome, @, foto, capa, "Sobre", "Membro desde" | sim | sim |
   | Nível (número) e selo Premium | sim | sim |
   | Seguidores, seguindo, figurinhas diferentes, posts publicados | sim | sim |
   | Vitrine (6 figurinhas), coleção por álbum, posts, animes favoritos | sim | sim |
   | Quarto (foto), se `VISITAS_ABERTAS` e o quarto for público | sim | sim |
   | XP exato e barra para o próximo nível | **não** | sim |
   | AP Coins, Rubis | **não** | sim |
   | Sequência de check-in e se o check-in de hoje foi feito | **não** | sim |
   | E-mail, saves, recorde de sequência, extrato | não | não (ficam em `/check-in` e `/configuracoes`) |

3. **Nada de sessão no loader de `/u/:username`.** Tudo que depende de quem está olhando nasce no cliente, depois da
   hidratação, via `useViewer()` (que no servidor sempre é `{ fase: "carregando" }`). `/u/` continua **fora** da regex
   `no-store` de `server-app.js` (linha 54).
4. **Vitrine de figurinhas:** até 6. Primeiro as marcadas como favoritas (`favorite = 1`); se faltar, completa com as
   mais raras do dono (lendário > épico > raro > comum, depois mais estrelas, depois a mais antiga). Assim nunca fica
   vazia para quem tem figurinha. O dono fixa/desafixa no diálogo da figurinha (fatia 4).
5. **Animes favoritos:** mostrar os importados (somente leitura, até 8, `pinned_position` primeiro). Editar volta com a aba
   "Favoritos" de `/animes` (hoje "em breve"). Pergunta 2.

## Arquivos afetados

**Novos**
- `app/lib/perfil/vitrine.ts`: `ordenarVitrine(linhas, limite = 6)` (puro) e `LIMITE_VITRINE = 6`.
- `app/components/perfil/CabecalhoPerfil.tsx`: capa, foto, nome, selos, números e ações.
- `app/components/perfil/FaixaDono.tsx`: faixa do dono (cliente) + lista "complete seu perfil".
- `app/components/perfil/VitrineFigurinhas.tsx`: grade de 6 cartões estáticos (não usa `useColecao`).
- `app/components/perfil/SecoesPerfil.tsx`: `Sobre`, `Colecao`, `BlogRecente`, `AnimesFavoritos`, `QuartoCartao` e o
  invólucro `Cartao` (título + "Ver tudo").
- `app/components/perfil/BotaoCompartilhar.tsx`.
- `tests/perfil-vitrine.test.ts` (puro), `tests/perfil-db.test.ts` (banco de verdade, no molde de
  `tests/auth-db.test.ts`), `tests/perfil-sem-sessao.test.ts` (guarda contra sessão no loader público).

**Alterados**
- `app/server/perfil/perfil.server.ts`: `PerfilPublico` ganha `vitrine`, `posts` (total), `animes`, `quarto`; `albuns`
  passa a trazer até 6 com capa; nova `fixarFigurinha(userId, stickerId, fixar)`.
- `app/routes/perfil-publico.tsx`: novo layout (usa os componentes acima); `meta` com `og:description`.
- `app/routes/api.eu-colecao.ts`: ganha `action` (POST `intent=fixar`) e devolve `favoritas: string[]` no GET.
- `app/lib/use-colecao.ts` (expor `favoritas` e `recarregar`), `app/components/stickers.tsx` (`StickerDialog`: botão
  "Fixar no perfil" para quem tem a figurinha).
- `app/routes/perfil.ts`: só o comentário (continua redirecionando). Nada muda no `USER_MENU` (`app/lib/nav.ts`).
- Docs: `docs/README.md`, `docs/decisoes.md`, `docs/design.md` (seção "Perfil").

**Não mexer:** `server-app.js` (a regex `no-store` fica como está), `app/routes.ts`, migrations.

## Design

### Direção visual

O mesmo "Top 10 claro": capa larga com cantos de 18 px, cartões brancos `rounded-[20px]` com borda `line`, vermelho só no
que é ação principal e no selo de nível. O perfil tem **um** momento escuro: a vitrine de figurinhas, num painel `night`
como a Coleção da home (as figurinhas brilham pela raridade). Nada de degradê novo, confete ou fundo colorido por seção.
A faixa do dono é discreta (cartão `sunken`, sem sombra) para não competir com o perfil: é ferramenta, não vitrine.

**Hierarquia:** (1) foto + nome + selos; (2) números públicos e ações; (3) para o dono, a faixa (check-in do dia é o único
botão vermelho dela); (4) vitrine de figurinhas; (5) coleção, blog; (6) sobre, animes, quarto.

### Tokens (os de `app/app.css`; nada novo)

| Uso | Claro | Escuro |
|---|---|---|
| Página / cartão / afundado | `paper #faf7f7` / `surface #ffffff` / `sunken #f4eded` | `#121014` / `#1b171a` / `#231e21` |
| Texto / fraco / borda | `ink #1c1414` / `ink-soft #6e5f5f` / `line #efe6e6` | `#f4eff0` / `#ab9d9f` / `#2f282b` |
| Marca | `brand #c2352b` / `brand-soft #fbedec` | `#c2352b` / `#3a1b19` |
| Painel escuro (vitrine) | `night #0d0d10`, texto `night-ink` | `#0b0b0e` |
| AP Coins | `text-warn` sobre `bg-warn-soft` | idem (tema escuro já mapeado) |
| Rubis | `text-brand dark:text-glow` | idem |
| XP / nível | `text-info`, barra `bg-info` sobre `bg-info-soft` | idem |
| Sequência | `Flame` `text-orange-500` (claro) / `dark:text-orange-400` | — |
| Check-in feito | `text-ok` sobre `bg-ok-soft` | idem |
| Raridade | `RARITY_STYLE` de `app/lib/stickers.ts` (só sobre o fundo escuro) | igual |

Tipografia (Sora global): nome `text-[1.75rem] sm:text-[2.25rem] font-extrabold leading-tight tracking-[-0.02em]`;
títulos de seção `text-[1.05rem] font-bold`; rótulo pequeno `text-[0.72rem] font-bold uppercase tracking-[0.12em]
text-ink-soft`; números `font-extrabold tabular-nums`. Raios: capa 18 px, cartões 20 px, peças internas 14 px, botões
pílula. Espaço entre seções `gap-6` (celular) / `gap-8` (≥ 1024 px). Animação: só `animate-subir` (já existe da etapa 2)
na entrada da faixa do dono, com `motion-reduce:animate-none`. Foco: o contorno global azul.

### Estrutura (ordem no HTML = ordem no celular)

Contêiner da página: `mx-auto max-w-[1100px] px-4 pt-4 pb-12 sm:pt-6` (igual ao de hoje).

**1. Cabeçalho (`CabecalhoPerfil`)**
- **Capa:** `h-[132px] sm:h-[200px] lg:h-[240px] rounded-[18px] overflow-hidden`. Com imagem: `<img alt="">`
  `object-cover`. Sem imagem: o fundo de hoje (`bg-night` + radial com a marca). Dono sem capa (só no cliente): botão
  pílula no canto inferior direito da capa `absolute right-3 bottom-3 h-9 rounded-full bg-black/55 px-3 text-[0.8rem]
  font-bold text-white backdrop-blur hover:bg-black/70` com `ImagePlus` 16 px "Adicionar capa" → `/configuracoes`.
- **Linha de identidade:** `relative -mt-11 sm:-mt-14 flex flex-col gap-3 px-1 sm:flex-row sm:items-end sm:gap-5 sm:px-4`.
  - Foto `size-[92px] sm:size-[120px] rounded-full ring-4 ring-paper bg-brand` (inicial em `text-[2.4rem]` sem foto),
    dentro de um invólucro `AvatarPerfil` (componente local) que recebe `moldura?: null` para a etapa 3 (não desenha
    nada agora).
  - Bloco de texto: `h1` com o nome (`[overflow-wrap:anywhere]`); abaixo `@username · Membro desde nov. de 2025`
    `text-[0.9rem] text-ink-soft`; selos `mt-2 flex flex-wrap gap-2 text-[0.78rem] font-bold`: "Nível 12"
    (`rounded-full bg-brand-soft px-2.5 py-1 text-brand dark:text-glow`, com `Sparkles` 14 px) e, se Premium,
    "Premium" (`bg-warn-soft text-warn` com `Crown` 14 px).
  - Ações (`sm:ml-auto sm:self-end flex gap-2`): **Compartilhar** (todos; pílula `h-11 border border-line bg-surface
    px-4 font-bold hover:bg-sunken` com `Share2` 16 px; no celular só o ícone `size-11` com `aria-label`) e, só para o
    dono no cliente, **Editar perfil** (`Pencil`, o link de hoje para `/configuracoes`).
- **Números públicos:** `<dl>` logo abaixo, `mt-4 grid grid-cols-4 gap-2 sm:flex sm:gap-8 px-1 sm:px-4`. Cada item:
  `<dt>` `text-[0.75rem] text-ink-soft` e `<dd>` `text-[1.15rem] sm:text-[1.3rem] font-extrabold tabular-nums` (ordem
  visual com `flex-col-reverse`: número em cima). Itens: Seguidores, Seguindo, Figurinhas, Posts. "Figurinhas" é link
  âncora para `#colecao`; "Posts" leva a `/blog/u/<username>` quando > 0. O cartão "Seguidores/Seguindo" da lateral de
  hoje **sai** (os números sobem para cá).

**2. Faixa do dono (`FaixaDono`, só no cliente)** — ver "Componentes".

**3. Corpo:** `mt-6 grid gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8`.
- **Coluna principal (esquerda):**
  1. **Vitrine** (`VitrineFigurinhas`), só se o dono tem ≥ 1 figurinha.
  2. **Coleção** (`id="colecao"`).
  3. **Blog** (posts recentes).
- **Lateral (direita; no celular, depois da principal):**
  1. **Sobre** (só se tem bio; dono sem bio vê o vazio dele).
  2. **Animes favoritos** (só se tem).
  3. **Quarto** (só se `quarto` não é nulo).

**Larguras:**
- **390 px:** uma coluna. Capa 132 px, foto 92 px; ações em linha abaixo do nome (Compartilhar só ícone + Editar perfil
  com texto); números em 4 colunas iguais; faixa do dono com saldos em linha que quebra e atalhos numa faixa que rola na
  horizontal (`overflow-x-auto` com `[scrollbar-width:none]`, sem rolar a página); vitrine em 3 colunas (2 linhas);
  álbuns da coleção em lista; animes em faixa que rola (pôsteres de 96 px). Nenhuma rolagem horizontal da página.
- **1100 px** (lateral do site recolhida em 72 px, conteúdo ≈ 996 px): duas colunas (`lg`), principal ≈ 650 px.
  Vitrine em 6 colunas numa linha só; coleção em 2 colunas de álbuns com capa; faixa do dono numa linha só (check-in |
  saldos | nível | atalhos) quebrando os atalhos para uma segunda linha se preciso.
- **1440 px** (lateral de 256 px, conteúdo limitado a 1100 px): mesmo desenho do 1100, com principal ≈ 750 px; capa
  240 px; nada estica além de 1100 px.

### Componentes e estados

**`FaixaDono`** (componente comum, sem diretiva de cliente: renderiza `null` até `useViewer()` ficar `pronto` e o @
bater, o que nunca acontece no servidor). Renderiza dentro de `<section aria-labelledby="faixa-dono-titulo" className="mt-5 rounded-[20px]
border border-line bg-sunken/70 p-4 sm:p-5 animate-subir motion-reduce:animate-none">`.
- Linha de título: `h2#faixa-dono-titulo` `text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-soft` com
  `EyeOff` 14 px: "Só você vê esta parte". À direita, botão de texto `text-[0.8rem] font-semibold text-link`
  "Ver como visitante" (`aria-pressed`).
- Conteúdo `mt-3 grid gap-3 sm:grid-cols-[auto_1fr] lg:grid-cols-[auto_auto_1fr] lg:items-center`:
  - **Check-in** (peça `rounded-[14px] bg-surface border border-line p-3 flex items-center gap-3`):
    - disponível: `Flame` 20 px laranja + "12 dias" (`font-extrabold tabular-nums`) + "Seu check-in de hoje está
      esperando" `text-[0.8rem] text-ink-soft`; botão `h-10 rounded-full bg-brand px-4 text-[0.85rem] font-bold
      text-brand-ink` com `Gift` 16 px "Fazer check-in" → `/check-in`;
    - feito: mesma peça com `CalendarCheck` `text-ok` + "Check-in feito · 12 dias" e link de texto "Ver" → `/check-in`;
    - sequência 0: "Comece sua sequência hoje" + botão.
  - **Saldos** (`flex flex-wrap gap-2`): pílulas `h-9 rounded-full border border-line bg-surface px-3 text-[0.85rem]
    font-bold tabular-nums` — `Coins` `text-warn` "12.450 AP" e `Gem` `text-brand dark:text-glow` "3 Rubis"; cada pílula
    é link para `/figurinhas` (AP) e `/loja` (Rubis) como no topo.
  - **Nível** (`min-w-0`): "Nível 12" `font-bold` + "1.240 / 2.000 XP" `text-[0.8rem] text-ink-soft tabular-nums`; barra
    `mt-1.5 h-2 rounded-full bg-info-soft` com preenchimento `bg-info`, `role="progressbar"` com `aria-valuenow/max` e
    `aria-label="Progresso para o nível 13"`.
- **Atalhos** (`mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:overflow-visible`): pílulas
  `h-11 shrink-0 rounded-full border border-line bg-surface px-4 text-[0.85rem] font-semibold hover:border-brand/40
  hover:bg-surface` com ícone 16 px: Editar perfil (`Settings2`, `/configuracoes`), Meu avatar (`Shirt`,
  `/quarto/avatar`), Meu quarto (`Sofa`, `/quarto`), Meu blog (`PenSquare`, `/blog/dashboard`), Abrir pacotes
  (`Sparkles`, `/figurinhas`).
- **Complete seu perfil** (só se faltar algo; `mt-3 border-t border-line pt-3`): "Complete seu perfil · 2 de 4"
  `text-[0.85rem] font-bold` + barra fina `h-1.5 bg-line` com `bg-ok`; lista `flex flex-wrap gap-2` de itens que faltam,
  cada um link pílula `h-9 border border-dashed border-line px-3 text-[0.8rem]` com `Plus` 14 px: "Foto de perfil"
  (`/configuracoes`), "Capa" (`/configuracoes`), "Sobre você" (`/configuracoes`), "Fixe uma figurinha" (`/figurinhas`,
  conta como feito se `vitrine.some(f => f.fixada)`). Calculado no cliente a partir do `loaderData` (dados públicos).
- **Estados:** carregando/visitante/logado em outro perfil/erro do `/api/eu` → `null` (nada aparece, sem esqueleto);
  `economia` ausente (admin das variáveis) → mostra só os atalhos e a lista "complete".
- **"Ver como visitante":** estado local (`useState`, não salvo). Ligado: a faixa vira uma linha `rounded-full bg-sunken
  px-4 h-11 flex items-center justify-between text-[0.85rem]` "Você está vendo seu perfil como um visitante" + botão
  "Voltar"; somem também "Editar perfil", "Adicionar capa" e os vazios do dono (vale o texto do visitante). O estado
  passa por um contexto simples (`PerfilDonoContext`, `{ dono: boolean }`) criado em `perfil-publico.tsx`.

**`VitrineFigurinhas`** (painel escuro): `section rounded-[20px] bg-night p-4 sm:p-5 text-night-ink`.
- Cabeçalho: rótulo `text-glow` "Vitrine" + título "Figurinhas em destaque" `text-white`; à direita link de texto
  `text-white/70 hover:text-white` "Coleção completa" → `#colecao`.
- Grade `mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6`. Cartão estático (não usar `StickerCard`, que depende da coleção de
  quem olha): `Link` para `/figurinhas/<albumSlug>`, `relative overflow-hidden rounded-[14px] border-2 bg-[#0d0d10]`
  + `RARITY_STYLE[r].border` e `.glow`; imagem `aspect-[3/4] object-cover` (`thumbUrl`, `loading="lazy"`, `alt` = nome);
  rodapé `p-2` com nome `line-clamp-1 text-[0.78rem] font-bold text-white` e raridade `text-[0.7rem]` na cor da raridade;
  estrelas (se > 0) `absolute top-1.5 left-1.5` em `rounded-full bg-black/60 px-1.5` com `Star` 11 px `fill-[#f2c14e]`;
  fixada: `Pin` 12 px `absolute top-1.5 right-1.5 text-white/80` com `title="Fixada pelo dono"`.
  Hover `brightness-110`, foco com o contorno global. Imagem com erro: a mesma letra inicial em degradê do `Img` de
  `stickers.tsx` (extrair `Img` para exportação em vez de copiar).
- Vazio: não renderiza (a coleção mostra o vazio).

**`Colecao`** (cartão branco `rounded-[20px] border border-line bg-surface p-5`, `id="colecao"`, `scroll-mt-24`):
- Título "Coleção" + à direita `text-[0.85rem] text-ink-soft tabular-nums` "312 figurinhas diferentes".
- Até 6 álbuns com mais figurinhas do dono, em `grid gap-3 sm:grid-cols-2`: linha `flex items-center gap-3 rounded-[14px]
  p-2 hover:bg-sunken` com capa `w-10 aspect-[3/4] rounded-md object-cover` (sem capa: bloco `bg-night`), nome
  `truncate font-semibold`, "27/40" `tabular-nums text-ink-soft`, barra `h-1.5 bg-sunken` com `bg-brand` (álbum completo:
  `bg-ok` e `Check` 14 px `text-ok` ao lado do número).
- Vazio visitante: `Album` 28 px `text-ink-soft/60` + "Ainda sem figurinhas por aqui." Vazio dono: o mesmo + botão pílula
  `bg-brand` "Abrir meu primeiro pacote" → `/figurinhas`.

**`BlogRecente`**: título "Blog" + "Ver todos" → `/blog/u/<username>` (só se `posts > 3`). Até 3 posts: linha com capa
`w-24 aspect-video rounded-lg object-cover` (sem capa: `bg-sunken`), título `line-clamp-2 font-semibold hover:underline`,
data `text-[0.78rem] text-ink-soft`. Usa os campos que `listBlogPosts` já devolve (`url`, `title`, capa e data do
`BlogCardData`; o executor confere os nomes). Vazio visitante: "Nenhum post publicado." Vazio dono: "Escreva seu
primeiro post" pílula com borda → `/blog/editor`.

**`Sobre`**: título "Sobre" + bio `whitespace-pre-line [overflow-wrap:anywhere] text-[0.95rem] leading-relaxed`. Sem bio:
visitante não vê a seção; dono vê cartão `border-dashed` "Conte um pouco sobre você" + link "Escrever" → `/configuracoes`.

**`AnimesFavoritos`**: título "Animes favoritos"; faixa `flex gap-3 overflow-x-auto` no celular e grade `grid-cols-4`
na lateral do computador; pôster `w-24 lg:w-auto aspect-[3/4] rounded-[10px] object-cover` + título `line-clamp-2
text-[0.78rem] font-semibold`. Link para `/animes/<anime_id>` **só se** o id importado for o mesmo usado pela rota (passo
1.4 confere; se não for, sem link). Vazio: não renderiza.

**`QuartoCartao`**: só quando `VISITAS_ABERTAS` (`app/server/mundo/social.server.ts`) e o quarto do dono é público, não
escondido e tem foto. Foto `aspect-video rounded-[14px] object-cover`, título "Quarto otaku", botão "Visitar" →
`/u/<username>/quarto`. Hoje (`VISITAS_ABERTAS = false`) nunca aparece; o dono tem o atalho "Meu quarto" na faixa.

**`BotaoCompartilhar`**: `navigator.share({ title, url })` quando existe; senão copia `location.href` e mostra "Link
copiado" por 2 s num `<span role="status" aria-live="polite">` ao lado (o ícone vira `Check`). Erro de cópia: "Não deu
para copiar". Renderiza igual no servidor para todos (é só um botão).

### Acessibilidade

- Um `h1` (nome); cada seção com `h2` (a faixa do dono com `h2` visível pequeno); números em `<dl>`.
- Alvos de toque ≥ 44 px (botões e atalhos `h-11`; pílulas `h-9` só onde há folga em volta e não são o único caminho).
- Barra de nível com `role="progressbar"` e valores; selos com texto (não só cor); raridade escrita por extenso.
- Imagens decorativas (capa, foto ao lado do nome) com `alt=""`; figurinhas e pôsteres com `alt` = nome.
- "Ver como visitante" com `aria-pressed`; "Link copiado" com `role="status"`.
- Contraste AA nos dois temas (só tokens existentes); `motion-reduce` em toda animação; sem rolagem lateral em 390 px.

## Ajustes pelo site antigo (pedido do dono, 2026-12-06)

O dono aprovou as recomendadas e pediu que o perfil fique parecido com o do `animeprofile-old` (`src/components/profile/view/`).
O que vem de lá (vale sobre o desenho acima quando houver conflito):

- **Selo "Nv. N" no canto inferior direito da foto** (como no antigo), em vez do selo "Nível" ao lado do nome. O selo Premium continua ao lado do nome.
- **Bio logo abaixo de "@usuario · entrou em ..."** no cabeçalho (até 3 linhas). O cartão "Sobre" sai; o dono sem bio vê o item "Sobre você" na lista "Complete seu perfil".
- **Figurinha em destaque sobre a capa**, canto superior direito (a primeira da vitrine, ~120 px, com sombra), a partir de `md`; no celular fica ao lado da foto. A vitrine de 6 continua abaixo.
- **Animes favoritos como "Top 5"**: os 5 primeiros (por `pinned_position`) com número, e os demais como "Outros favoritos".
- **Barra de XP no cabeçalho só para o dono** (dentro da faixa), igual à do antigo mas privada, como decidido.
- **Fica de fora, como no plano:** abas, leitores, emblemas de eventos, conquistas, visitantes recentes, afinidade de gosto e comunidades em comum (dependem de outras etapas).

## Passos

### Fatia 1: dados do perfil (servidor, sem tela)

1.1. Criar `app/lib/perfil/vitrine.ts` com `LIMITE_VITRINE = 6` e `ordenarVitrine(linhas, limite)`, onde cada linha é
`{ id, rarity, stars, favorite, obtidaEm }`: fixadas primeiro (pela ordem de `obtidaEm`), depois as outras por raridade
(lendário, épico, raro, comum), estrelas desc e `obtidaEm` asc; corta em `limite`.
1.2. `tests/perfil-vitrine.test.ts`: só fixadas; fixadas + completar; 0 linhas; mais de 6 fixadas (corta em 6); empate
por estrelas e por data.
1.3. Em `perfilPublico`: buscar as candidatas da vitrine numa consulta (`user_stickers` com `count > 0` juntando
`sticker_catalog` e `sticker_albums`: id, nome, número, raridade, `thumb_url`, slug do álbum, `stars`, `favorite`,
`first_obtained_at`; `ORDER BY favorite DESC, FIELD(rarity,'lendario','epico','raro','comum'), stars DESC,
first_obtained_at LIMIT 24`) e passar por `ordenarVitrine`. Campo novo `vitrine: { id, nome, numero, raridade, thumb,
albumSlug, estrelas, fixada }[]`.
1.4. `albuns`: `LIMIT 6` e trazer a capa do álbum (`sticker_albums`, a coluna de capa que o catálogo já usa em
`AlbumCard.coverUrl`). Conferir em `app/routes/anime.tsx` qual id a rota `/animes/:id` usa e se bate com
`anime_favorites.anime_id`; anotar a conclusão no topo do plano (seção Contexto) e em `animes[].link` (string ou `null`).
1.5. `animes`: `SELECT anime_id, title, cover_image FROM anime_favorites WHERE user_id = ? ORDER BY pinned_position IS
NULL, pinned_position, created_at DESC LIMIT 8`.
1.6. `posts`: total de posts publicados do autor (usar o `total` de `listBlogPosts` no loader, que já é chamado; não
fazer consulta nova no servidor do perfil). No loader: `return { perfil, posts: blog.items, totalPosts: blog.total }`.
1.7. `quarto`: se `VISITAS_ABERTAS`, ler `places` (kind `quarto`, do id) com `visibility = 'publico'`, `hidden_at IS NULL`
e `thumb_url` não nulo → `{ foto }`; senão `null`. Importar a constante de `social.server.ts` (é servidor; ok aqui).
1.8. `tests/perfil-db.test.ts` (banco de verdade, mesmo preparo de `tests/auth-db.test.ts`): conta liberada com 8
figurinhas (2 fixadas) → vitrine com 6, as 2 fixadas primeiro; conta sem figurinhas → `vitrine: []`, `figurinhas.total
0`; animes na ordem do `pinned_position`; conta não liberada → `null` (regra de hoje continua).
1.9. `npm run typecheck`, testes (rodar de `C:\` maiúsculo), commit "perfil: dados da vitrine, animes e quarto".

### Fatia 2: layout público novo

2.1. Exportar `Img` de `app/components/stickers.tsx` (sem mudar o comportamento) para reuso na vitrine.
2.2. Criar `CabecalhoPerfil`, `VitrineFigurinhas`, `SecoesPerfil` e `BotaoCompartilhar` como descrito em "Design", só com
os estados de **visitante** (sem nada do dono ainda). Classes Tailwind literais (nada de montar nome de classe por
interpolação além das ternárias completas que o projeto já usa).
2.3. Reescrever o componente de `perfil-publico.tsx` com a estrutura (cabeçalho → corpo em 2 colunas). Remover o cartão
de seguidores da lateral. `meta`: acrescentar `og:description` (primeiros 150 caracteres da bio, ou "Perfil de <nome>
no Anime Profile") e manter `noindex, follow`.
2.4. `tests/perfil-sem-sessao.test.ts`: lê o texto de `app/routes/perfil-publico.tsx` e de
`app/server/perfil/perfil.server.ts` (função `perfilPublico`) e falha se aparecer `obterUsuarioLogado`, `getViewer`,
`request.headers` ou `Cookie` no loader; e lê `server-app.js` e falha se a regex `no-store` casar com `/u/fulano`.
2.5. Conferir em 390, 1100 e 1440 px, claro e escuro (ver "Como verificar"). Build, commit "perfil: layout novo".

### Fatia 3: faixa do dono e vazios do dono (só no cliente)

3.1. Em `perfil-publico.tsx`, calcular `souDono = v.fase === "pronto" && v.username?.toLowerCase() === p.username` e
criar `PerfilDonoContext` com `{ dono: souDono && !comoVisitante, souDono, comoVisitante, setComoVisitante }`.
3.2. Criar `FaixaDono` (check-in, saldos, nível, atalhos, "complete seu perfil", "Ver como visitante") lendo
`v.economia`. Inserir entre o cabeçalho e o corpo.
3.3. Ligar os vazios do dono (capa, sobre, coleção, blog) e o botão "Editar perfil" ao contexto.
3.4. Conferir: deslogado e logado em outro perfil, o HTML de `curl https://<site>/u/<alguém>` é o mesmo (sem
"Só você vê"), e a faixa só aparece depois de carregar no navegador do dono. Build, commit "perfil: faixa do dono".

### Fatia 4: fixar figurinha na vitrine

4.1. `fixarFigurinha(userId, stickerId, fixar)` em `perfil.server.ts`: só se a pessoa tem a figurinha (`count > 0`);
ao fixar, se já houver `LIMITE_VITRINE` fixadas, devolve `{ ok: false, erro: "Você já fixou 6. Desafixe uma antes." }`;
grava `favorite` (1/0). Em transação com `SELECT ... FOR UPDATE` nas linhas fixadas da conta (dois cliques simultâneos não
passam de 6).
4.2. `api.eu-colecao.ts`: GET devolve também `favoritas: string[]`; nova `action` POST (`exigirUsuario`, que confere a
origem; `zod`: `intent: "fixar"`, `sticker: string max 191`, `fixar: "1"|"0"`), resposta `no-store`. A rota já é `/api/...`
(já `no-store` no `server-app.js`).
4.3. `use-colecao.ts`: expor `favoritas` e uma função `recarregar()`.
4.4. `StickerDialog`: para quem tem a figurinha, botão pílula com borda `h-11` `Pin` 16 px "Fixar no perfil" /
"Fixada no perfil" (`aria-pressed`, `bg-white/10` quando fixada), com o erro do limite em `text-[0.8rem] text-amber-300`
abaixo; enviando: `Loader2 animate-spin` e desativado.
4.5. Testes em `tests/perfil-db.test.ts`: fixar sem ter (recusa), fixar a 7ª (recusa), desafixar, chamadas simultâneas
(no máximo 6). Build, commit "perfil: fixar figurinhas na vitrine".

### Fatia 5: docs

5.1. `docs/design.md`: seção "Perfil (2026-12-xx)" com a hierarquia, a faixa do dono e o painel escuro da vitrine.
5.2. `docs/README.md`: status deste plano, "Próximos passos" (próximo item do menu do usuário para revisar) e
"Pendências suas" (conferir o perfil). `docs/decisoes.md`: o que mudou em relação ao plano, se algo mudou.

## O que fica de fora (depende de outra etapa)

| Fora agora | Depende de | Como fica preparado |
|---|---|---|
| Moldura em volta da foto | Molduras (etapa 3, loja) | `AvatarPerfil` com prop `moldura` vazia; `user_equipped` já guarda o que cada um usava |
| Emblemas ao lado do nome, cor do nome, emblema de nick | Emblemas (etapa 3) | lugar à direita do nome, depois dos selos |
| Conquistas e missões | Missões e Conquistas (etapa 3) | uma seção nova na lateral, depois de "Sobre" |
| Botão "Seguir" e listas de seguidores | API de seguir usuários (não existe; o "seguir" do blog é outra tabela) | os números já aparecem; pergunta 3 |
| Mensagem direta, Feed/Publicações | Social (fase 4) | — |
| Ranking, posição na semana | Ranking (etapa 3) | — |
| Visitas ao perfil, privacidade por seção | decisão futura | pergunta 4 |
| Editar animes favoritos | aba Favoritos de `/animes` (em breve) | os importados aparecem só para ler |
| Quarto no perfil | `VISITAS_ABERTAS = true` (entrega 6 do quarto) | o cartão já está no código e liga sozinho |

## Riscos e cuidados

- **HTML idêntico para todos:** nada de `useViewer` decidindo o que o servidor desenha. Tudo do dono fica atrás de
  `fase === "pronto"`, que nunca é verdade no servidor. Não acrescentar `/u/` à regex `no-store` do `server-app.js`.
- **Não importar `*.server.ts` no cliente:** componentes de `app/components/perfil/` recebem dados por props; o tipo
  `PerfilPublico` pode ser importado com `import type` (some no build). `ordenarVitrine` e `LIMITE_VITRINE` ficam em
  `app/lib/perfil/vitrine.ts` (sem servidor).
- **Tailwind com classes literais:** cores de raridade só via `RARITY_STYLE` (já literal); nada de `` `bg-${x}` ``.
- **Privacidade:** o loader público não pode devolver saldo, XP exato, sequência nem e-mail (o tipo `PerfilPublico` não
  ganha esses campos; o teste da fatia 2 ajuda a lembrar).
- **Desempenho:** o perfil passa a fazer ~6 consultas; todas por `user_id` com índice. Rodar em paralelo com
  `Promise.all` depois de achar o perfil.
- **Flash da faixa:** a faixa entra depois da hidratação e empurra o corpo para baixo só no navegador do dono; aceito
  (com `animate-subir`). Não reservar espaço (visitante logado veria um buraco).
- **Figurinha fora do sorteio** (`active = 0`) continua aparecendo na vitrine de quem tem (é dele).
- **React Router:** a rota não muda; o clique em links internos pede `/u/<x>.data` (fora do `no-store`, igual hoje).
  `npm run build` antes de cada push; commit e push ao fim de cada fatia.
- **Testes no Windows:** rodar o Vitest de `C:\` maiúsculo.

## Como verificar

- `npm run typecheck`, `npx vitest run tests/perfil-vitrine.test.ts tests/perfil-db.test.ts tests/perfil-sem-sessao.test.ts`
  (de `C:\`), `npm run build`.
- `curl -s https://animeprofile.com.br/u/<seu-@> | findstr "Só você vê"` → nada; `curl -sI` → sem `no-store`.
- Navegador, **390 px** (claro e escuro): capa e foto sem cortar o nome, 4 números numa linha, vitrine 3×2, nada rola na
  horizontal, atalhos da faixa rolam dentro da faixa, botões com 44 px.
- **1100 px:** duas colunas, vitrine numa linha de 6, faixa do dono com check-in, saldos e nível na mesma linha.
- **1440 px:** igual ao 1100 com mais folga; conteúdo não passa de 1100 px.
- Com a conta do dono: a faixa mostra os mesmos números do topo; "Fazer check-in" some depois de resgatar (voltar ao
  perfil); "Ver como visitante" esconde a faixa, "Editar perfil" e os vazios do dono; fixar uma figurinha no diálogo
  e ver ela primeiro na vitrine com o alfinete.
- Com outra conta logada e deslogado: sem faixa, sem "Editar perfil".
- Teclado: Tab passa por Compartilhar, Editar, faixa, vitrine e seções com o contorno azul visível.

## Perguntas em aberto

1. **Página única com a faixa do dono** (recomendado) ou `/perfil` como tela própria do dono? Sem resposta: página única.
2. **Mostrar os animes favoritos importados** (somente leitura, até editar voltar com `/animes`)? Recomendado: sim.
3. **Botão "Seguir" agora** (precisa de API nova de seguir usuários, uma fatia a mais) ou depois, com o Social?
   Recomendado: depois; por ora só os números.
4. **Selo Premium e nível públicos** como no antigo (recomendado) ou só para o dono? E alguém pode esconder a coleção do
   perfil? Recomendado: tudo como está, sem opção de esconder por enquanto.
5. **Vitrine de 6** (recomendado) ou outro número? Completar com as mais raras quando não há fixadas (recomendado) ou
   mostrar só as fixadas?
