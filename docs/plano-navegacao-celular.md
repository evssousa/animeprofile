# Plano: navegação no celular (site público e painel `/admin`)

Plano de 2026-12-03 (temporário). Pedido do dono: "Tá muito ruim pelo celular. Precisamos melhorar a navegação pelo celular."
No mesmo dia ele ampliou: "o painel admin também está ruim no celular".
Regra do dono para mexer em menus: auditar **todas** as páginas e componentes ligados, separar correções de melhorias e mandar
as ideias de **implementar** e de **remover** para ele escolher **antes** de implementar.

> **Como executar:** a Fatia 1 só tem correções (bugs e alvos de toque) e pode ir ao ar sem esperar resposta. As Fatias 2 a 5
> só implementam as ideias que o dono aprovar na seção "Ideias" (sem resposta, valem as marcadas **Recomendo: sim**).
> Uma fatia por commit, sempre com `npm run typecheck`, `npm test` (a partir de `C:\` maiúsculo), `npm run build`, commit e push.
> Nenhuma migration, nenhuma API nova, nada no servidor além do que cada passo disser.

## Objetivo

Deixar o celular (375 a 430 px) rápido de navegar: achar o conteúdo em poucos toques, páginas bem mais curtas, nada fixo
ocupando a tela à toa, alvos de toque de 44 px e o painel `/admin` usável no celular (editar, publicar, filtrar, aprovar).

## Contexto

- O celular já tem o desenho do [plano-sidebar-esquerda.md](plano-sidebar-esquerda.md) (Parte B): topo de 60 px, barra de baixo
  (`BottomNav`), gaveta "Menu", faixas que rolam (`MobileRow`) e rodapé em 2 colunas. Funciona, mas ficou "remendado": muito
  conteúdo empilhado, alvos pequenos e coisas que só existem no computador.
- **Medido no ar** (iPhone 390×844, Chrome sem tela, feito pelo coordenador em 2026-12-03): nenhuma página rola para o lado; altura das
  páginas: home 10.900 px, `/noticias` 13.200, `/animes` 13.250, `/animes/calendario` 21.900, `/blog` 5.200, `/quiz` 6.900;
  10 a 15% dos links/botões com menos de 40 px; o banner de cookies da primeira visita ocupa mais da metade da tela.
- **Painel:** não dá para medir no ar (precisa de login). A auditoria do painel abaixo é pelo código. Para conferir, rodar local com
  as variáveis `ADMIN_*` do `.env` e entrar pelo `/login`.
- Cache: as páginas públicas saem iguais para todos (CDN 60 s). Tudo que depende do aparelho é CSS ou estado no navegador, nunca loader.

## Direção visual

Continua o "Top 10 claro" ([design.md](design.md)): papel claro, topo `night`, vermelho só no que é ação/ativo. No celular a regra
nova é **"uma coisa por vez"**: o olho vê primeiro o conteúdo (título, capa, lista), depois a barra de baixo, por último o topo.
Nada de botões flutuantes coloridos, nada de pílulas a mais no topo. Referência: app do YouTube/Crunchyroll no celular (topo que some
ao rolar, barra de baixo fixa, listas compactas). Evitar: cartões gigantes empilhados, textos de marketing, duas barras fixas
ocupando mais de 130 px da tela.

---

## 1. Auditoria

Gravidade: **A** (atrapalha muito ou quebra), **M** (incomoda sempre), **B** (detalhe). Tipo: **Bug** (errado hoje) ou **Melhoria**.

### 1.1 Site público: estrutura (todas as páginas)

| # | Onde | O que acontece | Grav. | Tipo |
|---|---|---|---|---|
| P1 | `CookieConsent.tsx:89-146` | No celular os 3 botões ficam um embaixo do outro (`flex-col`, 3×44 px + espaços) e o texto tem 3 a 4 linhas: o cartão passa de 400 px (mais da metade da tela). Ele fica em `bottom: 4.5rem` acima da barra de baixo pelo código; a medição viu cobrindo a barra (conferir no aparelho; de qualquer jeito, está alto demais) | A | Bug |
| P2 | `Header.tsx:62-65` | Botão vermelho "Em breve" no topo do celular: leva ao `/login` (que é só do administrador) e ocupa ~90 px do topo, o lugar mais caro da tela | M | Melhoria |
| P3 | `Header.tsx:58` | Botão de tema no topo do celular, repetido na gaveta (`MenuFooter`) | B | Melhoria |
| P4 | `root.tsx:87` + `BottomNav.tsx` | Topo de 60 px fixo + barra de baixo de 64 px + área do iPhone = ~158 px fixos de 844 (19% da tela) o tempo todo | M | Melhoria |
| P5 | `AvisoContas.tsx` | Faixa rosa "Login e AP Coins voltam em breve" em **todas** as páginas, logo abaixo do topo (~40 px a cada página nova) | M | Melhoria |
| P6 | `Header.tsx:94` (gaveta) | O `<dialog>` da gaveta tem `h-dvh` sem `padding-bottom` da área segura: no iPhone com barra de gestos, "Privacidade" fica colado no traço | B | Bug |
| P7 | `SideNav.tsx:93-103` | Links "Sobre · Contato · Privacidade" da gaveta com ~20 px de altura (texto 0,8 rem sem padding) | M | Bug (toque) |
| P8 | `Header.tsx:117` | "Entrar" na gaveta para visitante leva ao login do administrador (o login de todos está fechado) | B | Melhoria |
| P9 | Gaveta (`NavGroups variant="drawer"`) | A gaveta repete Início, News, Animes e Quiz (que já estão na barra de baixo); **Otaku TV e Blog só existem aqui**, no meio da lista; **Calendário** não existe na gaveta (só pelas abas de Animes ou por um link na home) | M | Melhoria |
| P10 | `BottomNav.tsx:16` | Tocar no item ativo (ex.: "News" estando em `/noticias`) não faz nada; o hábito no celular é voltar ao topo | B | Melhoria |
| P11 | Páginas longas | Não há "voltar ao topo"; em páginas de 13 a 22 mil px, voltar ao menu/filtros é rolar muito | M | Melhoria |
| P12 | `public/manifest.webmanifest` (`display: standalone`) | No app instalado no iPhone não há botão "voltar" do navegador e o gesto de voltar não funciona: numa matéria aberta, o único jeito de voltar é a barra de baixo ou o caminho "Início / Notícias" | M | Bug |
| P13 | `BuscaTopo.tsx:168` | Botão "remover busca recente" com 28 px (`size-7`) | B | Bug (toque) |
| P14 | `BuscaTopo.tsx:194` | "Limpar recentes" com ~18 px de altura | B | Bug (toque) |
| P15 | `Footer.tsx:14` e `:38` | Links do rodapé com ~24 px de altura (`py-0.5`), redes sociais sem padding | B | Bug (toque) |
| P16 | `posts.tsx:17` (`SectionHead`) | Link "Ver tudo/Todas as notícias" de cada seção com ~22 px de altura | M | Bug (toque) |
| P17 | `posts.tsx:151-166` (`Chips`) | Filtros em pílula com 36 px de altura e `flex-wrap`: em `/noticias` as categorias quebram em várias linhas antes da lista | M | Bug |
| P18 | `AnimeTabs.tsx:24` | Abas de Animes com 40 px; "Favoritos" e "Seguindo" levam ao "volta em breve" | B | Bug (toque) / Melhoria |
| P19 | `sidebar.tsx:234-250` + `lib/sidebar.ts` | No celular a lateral inteira desce para depois do conteúdo: na matéria são 5 blocos (anime, destaque, 6 últimas, 5 comentários, em alta); na Central, 5 listas; no blog, 5. É boa parte da altura das páginas | A | Melhoria |
| P20 | `AdSlot.tsx` | Anúncio nasce fechado e abre quando chega: empurra o conteúdo (sobe a página enquanto se lê). Não é bug do código, é o custo do "sem bloco vazio"; só vale lembrar ao medir altura | B | — |

### 1.2 Site público: páginas

| # | Onde | O que acontece | Grav. | Tipo |
|---|---|---|---|---|
| H1 | `home.tsx:185-203` | Seção "O diferencial" (4 cartões de marketing) no celular | M | Melhoria |
| H2 | `home.tsx:119-133` | "Mais lidos do mês" dentro de Artigos **e** "Os mais lidos do mês" mais abaixo (`:221-232`): no celular são duas listas parecidas | M | Melhoria |
| H3 | `home.tsx:236-250` | Chamada final vermelha "Faça parte da comunidade" (repete a faixa de contas) | B | Melhoria |
| H4 | `home.tsx:111` | Artigo grande com 320 px de altura mínima no celular | B | Melhoria |
| H5 | `home.tsx:213` | Tags "Em alta" com ~38 px | B | Bug (toque) |
| L1 | `posts-list.tsx:86` | Categorias em `Chips` com quebra de linha (ver P17) | M | Bug |
| L2 | `posts-list.tsx:94` | Destaque com `min-h-[420px]` também no celular | M | Melhoria |
| L3 | `posts-list.tsx:101` | Lateral da Central com 5 listas embaixo (ver P19) | A | Melhoria |
| M1 | `post.tsx:144-159` | Caminho "Início / Notícias / Categoria" com links de ~20 px (é o único "voltar" da matéria) | M | Bug (toque) |
| M2 | `post.tsx:234` | Lateral inteira depois dos comentários (ver P19) | A | Melhoria |
| M3 | `post.tsx:249` | "Leia também" com 4 cartões empilhados (~1.200 px) | M | Melhoria |
| M4 | `post-extras.tsx` (`Comments`) | Todos os comentários abertos de uma vez (só leitura) | B | Melhoria |
| A1 | `anime.tsx:112` (`PosterGrid`) | 2 colunas no celular: 48 pôsteres da temporada = 24 linhas (~8.000 px) | A | Melhoria |
| A2 | `animes.tsx:91` | "No ar hoje" em grade de 2 colunas (na home é faixa que rola) | M | Melhoria |
| A3 | `animes-calendario.tsx:37-55` | 7 dias, cada um com grade de pôsteres em 2 colunas: 21.900 px; para ver "sábado" é preciso rolar a semana inteira | A | Melhoria |
| T1 | `otaku-tv.tsx:103` | Botão "limpar busca" com 32 px | B | Bug (toque) |
| T2 | `otaku-tv.tsx:367` | Botão "play" do cartão só aparece no hover (no toque o cartão inteiro é o link, então funciona; só não há dica visual) | B | Melhoria |
| Q1 | `quiz.tsx` (componente) `:214` | "Próxima pergunta" não ocupa a largura toda no celular (o "Começar" ocupa) | B | Melhoria |
| B1 | `EditorBlog.tsx:250-276` | Barra do editor do blog: "Meu blog" + "Pré-visualizar" + "Publicar/Salvar alterações" numa linha de `h-14` com `whitespace-nowrap`: a 375–390 px não cabe (o último botão sai da tela, cortado pelo `overflow-x-clip`). O estado "Salvo/Erro ao salvar" fica escondido no celular (`hidden sm:block`) | A | Bug |
| B2 | `EditorBlog.tsx:250` | `sticky top-[60px]`: no público o topo tem 60 px (certo), mas a mesma tela roda na prévia do painel (`/admin/users/:id/blog/editor`), onde o topo tem 56 px: sobra uma fresta de 4 px por onde o texto aparece | B | Bug |
| G1 | `pagina.tsx` | Páginas legais: o "Nesta página" já vira `<details>` no celular. Ok | — | — |
| F1 | `figurinhas.tsx:92` | Campo "Buscar álbum" com largura fixa `w-56` | B | Melhoria |

### 1.3 Painel `/admin`

| # | Onde | O que acontece | Grav. | Tipo |
|---|---|---|---|---|
| D1 | `AdminShell.tsx:18` | A regra que evita o zoom do iPhone (`max-sm:[&_:is(input,select,textarea)]:text-base`) tem mais força que as classes de tamanho: **o título da matéria** (`posts-editar.tsx:314`, `text-[1.9rem]`), o título do quiz e o título do post do blog na prévia **ficam com 16 px no celular** | M | Bug |
| D2 | `AdminShell.tsx:18` | A mesma regra vale só abaixo de 640 px; o iPad (até 1023 px) também dá zoom em campo menor que 16 px (os campos do painel usam 0,85–0,9 rem) | B | Bug |
| D3 | `AdminShell.tsx:47` | Gaveta do painel sem área segura embaixo ("Ver o site" colado no traço do iPhone) | B | Bug |
| D4 | `AdminNav.tsx` + `admin-nav.ts` | A gaveta lista os 27 itens, dos quais ~16 abrem "Esta tela ainda está sendo construída": no celular é uma lista longa para achar Posts ou Notícias IA | M | Melhoria |
| D5 | `AdminShell` | Sem atalhos no celular: toda troca de tela = abrir a gaveta, rolar, tocar | M | Melhoria |
| D6 | `ui.tsx:231-247` (`Abas`) | Abas que rolam para o lado não levam a aba ativa para a vista (a aba "Rascunhos" ou "Conflitos" pode ficar fora da tela) e não há sinal de que há mais abas. Notícias IA já faz certo (`ai-news.tsx:178`, `scrollIntoView`) | M | Bug |
| D7 | `posts-editar.tsx:550`, `quizzes-editar.tsx:483`, `quarto-editar.tsx:487` | Barras de ações fixas embaixo sem `env(safe-area-inset-bottom)`: no iPhone os botões ficam sob o traço de gestos | M | Bug |
| D8 | `quarto-editar.tsx:253` + `:487-509` | Barra do montador com até 5 botões + estado: no celular quebra em 2–3 linhas (~150 px), mas a página reserva só `pb-24` (96 px): o fim do formulário fica escondido atrás da barra | M | Bug |
| D9 | `posts-editar.tsx:550-588` | Barra do editor de posts publicado: Prévia + Despublicar + Salvar alterações + estado quebram em 2 linhas (~110 px) com `pb-28` justo | B | Bug |
| D10 | `quizzes-editar.tsx:456` | "Para publicar" e "Resumo" ficam `hidden` abaixo de 1024 px. No celular o "Publicar" fica desativado e o motivo só aparece no `title` (dica de mouse): **no celular não há como saber o que falta** | A | Bug |
| D11 | `posts-editar.tsx:311-546` | No celular a coluna de opções (Publicação, Para publicar, Capa, Categorias, Tags, SEO, Versões) vem **depois do texto inteiro**: para trocar a capa de uma matéria longa é preciso rolar o texto todo | A | Melhoria |
| D12 | `EditorTexto.tsx:387-412` | Barra de ferramentas com ~22 botões de 44 px no celular quebra em 3–4 linhas e é `sticky`: com o topo (56) e o teclado aberto, sobra pouquíssimo para o texto | A | Bug |
| D13 | `EditorTexto.tsx:387` | `top-[116px]` no modo usuário (60 + 56 do público); dentro do painel o certo seria 56 + 56 = 112 | B | Bug |
| D14 | `EditorTexto.tsx:372-380` | Link e YouTube por `window.prompt`: no celular funciona, mas é feio e sem colar fácil | B | Melhoria |
| D15 | `posts.tsx` (admin) `:47-75` | Caixa de seleção de 16 px e botões Editar/Ver de 36 px | M | Bug (toque) |
| D16 | `posts.tsx` (admin) `:121-158`, idem `usuarios.tsx:132`, `quizzes.tsx`, `blog.tsx:176` | Filtros: busca + 4 seletores + "Filtrar" quebram em 3–4 linhas (~200 px) antes da lista | M | Melhoria |
| D17 | `ai-news.tsx:495-496` | Diálogo "Nova fonte/Editar fonte" centralizado sem rolagem própria: com o teclado aberto, o fim do formulário (botões) sai da tela | M | Bug |
| D18 | `FaixaPrevia.tsx:20-28` | Links "Quarto · Avatar · Blog · Voltar à ficha" com ~20 px de altura | M | Bug (toque) |
| D19 | `visitas/ui/Grafico.tsx:61-64` | O valor do dia aparece com `onMouseMove`; no toque só aparece num toque e não acompanha o dedo | B | Melhoria |
| D20 | `posts-editar.tsx:385`, `:455`, `:477`, `:531` | Botões de Tipo (36 px), categorias e tags (32 px), versões (32 px) | B | Bug (toque) |
| D21 | `Quarto3D.tsx:241-260` + `Cena.tsx:90` | Decorar usa o "fantasma" que segue o mouse (`onPointerMove`) e um dedo gira a câmera: no toque, o lugar onde a peça cai pode não ser onde se tocou. **Suspeita**, conferir no aparelho | M | Bug (a confirmar) |
| D22 | `quarto-editar.tsx`, `EditorLugar.tsx` (campos de 0,85 rem, 21 e 15 botões pequenos) | Montador e quarto de teste foram feitos para o computador; no celular dá para olhar, não para trabalhar | M | Melhoria |
| D23 | `metricas.tsx:139-190` | Tabelas próprias com rolagem lateral e 1ª coluna fixa: aceitável (é a exceção de propósito) | — | — |
| D24 | `BibliotecaMidias.tsx:66` e `EditorTexto.tsx:231` | Diálogos com `m-auto` e lista com `max-h-[60vh]`/`[50vh]`: com o teclado aberto ficam apertados, mas cabem | B | — |

---

## 2. Ideias para o dono escolher

Tamanho: **P** (até 1 h), **M** (meio dia), **G** (1 dia ou mais).

### 2.1 Implementar

| # | Ideia | Tam. | Recomendo | Por quê |
|---|---|---|---|---|
| I1 | **Banner de cookies compacto no celular** (texto de 1 frase, "Aceitar todos" e "Só os essenciais" lado a lado, "Personalizar" como link) | P | sim | Hoje cobre mais da metade da tela na primeira visita (a primeira impressão do site) |
| I2 | **Topo que some ao rolar para baixo** e volta ao rolar para cima (só abaixo de 1024 px) | M | sim (pergunta 1) | Devolve 60 px de tela durante a leitura; padrão de app |
| I3 | **"Voltar ao topo"** flutuante, acima da barra de baixo, depois de 2 telas de rolagem | P | sim | Páginas de 10 a 20 mil px |
| I4 | **Tocar no item ativo da barra de baixo rola ao topo** (e, se já estiver no topo, vai para a página raiz da seção) | P | sim | Hábito do celular, custo baixo |
| I5 | **Botão "voltar" no topo do app instalado** (só em `display-mode: standalone`, fora da home) | P | sim | No iPhone instalado não existe voltar |
| I6 | **Gaveta "Menu" como central**: no topo, grade de atalhos do que **não** está na barra (Otaku TV, Blog, Calendário, Busca); depois os grupos como hoje sem repetir os 4 da barra | M | sim | Otaku TV, Blog e Calendário viram 2 toques e ficam visíveis |
| I7 | **Lateral das páginas reduzida no celular**: só os 2 primeiros blocos de cada página (matéria: anime + destaque; Central: mais lidas + do blog; blog: destaques + mais lidos) | P | sim (pergunta 2) | É a maior fatia da altura das páginas de leitura |
| I8 | **Calendário com dias em abas no celular** (chips "Hoje · Amanhã · Sex 5…" fixos sob o topo; mostra um dia por vez; cada episódio em linha compacta) | M | sim | 21.900 px → ~2.000 px por dia; acha "sábado" em 1 toque |
| I9 | **Pôsteres em 3 colunas no celular** (`PosterGrid` e grades de animes) e "No ar hoje" de `/animes` como faixa que rola | P | sim | `/animes` cai ~1/3 |
| I10 | **"Leia também" em faixa que rola** (`MobileRow`) e destaques de lista com 300 px no celular | P | sim | -1.000 px por matéria |
| I11 | **Comentários da matéria: 3 primeiros + "Ver todos (N)"** | P | sim | Comentários são só leitura até as contas |
| I12 | **Filtros que rolam numa linha** (categorias, tags) em vez de quebrar | P | sim | Lista aparece logo |
| I13 | **Barra de baixo do painel** (Painel, Posts, Notícias IA, Usuários, Menu), abaixo de 1024 px | M | sim (pergunta 3) | Troca de tela em 1 toque, como no site |
| I14 | **Editor de posts no celular em 2 abas** ("Texto" e "Detalhes"), com o "Para publicar" no topo de Detalhes | M | sim | Capa, categorias e publicação sem rolar o texto inteiro |
| I15 | **Barra de ferramentas do editor compacta no celular** (uma linha com 8 ferramentas principais + "Mais", que abre o resto numa segunda linha) | M | sim | Hoje são 3–4 linhas fixas em cima do texto |
| I16 | **Filtros do painel em "Filtros (N)"** no celular: busca sempre visível + botão que abre os seletores num painel de baixo; filtros ativos viram chips com "×" | M | sim | Lista do painel aparece na primeira tela |
| I17 | **Barra de ações única do painel** (`BarraAcoes` no `ui.tsx`): área segura, botão principal sempre visível e os secundários em "Mais" no celular | M | sim | Corrige D7–D9 de uma vez e serve às telas futuras |
| I18 | **Aviso "Melhor no computador"** no montador (`/admin/quarto/:id`) e no quarto de teste/modelos abaixo de 1024 px, com o que dá para fazer no celular (olhar, salvar como está) | P | sim | Fazer o 3D por toque é G e o dono não pediu |
| I19 | **Decorar o quarto por toque** (tocar = mostrar o fantasma; botão "Colocar aqui"; câmera com 2 dedos durante a decoração) | G | não agora | Só quando o `/quarto` abrir para os usuários (login) |
| I20 | **Diálogo próprio para link/YouTube** no editor (no lugar do `window.prompt`) | P | depois | Funciona hoje; é acabamento |
| I21 | **Gráfico de visitas por toque** (`onPointerMove`/`onPointerDown`: o valor acompanha o dedo) | P | sim | O Painel é a tela mais aberta no celular |

### 2.2 Remover (ou esconder no celular)

| # | O quê | Tam. | Recomendo | Por quê |
|---|---|---|---|---|
| R1 | Botão "Em breve" do topo no celular (fica no computador) | P | sim | Leva ao login do admin; ocupa o lugar do "voltar" e da busca |
| R2 | Botão de tema do topo no celular (fica na gaveta) | P | sim | Espaço para o "voltar" (I5) |
| R3 | Faixa `AvisoContas` no celular fora da home | P | sim | 40 px em toda página nova; a home e o `/site-novo` já explicam |
| R4 | "Entrar" da gaveta para visitante | P | sim | Login de todos fechado; o admin entra por `/login` direto |
| R5 | "O diferencial" da home no celular | P | sim | Marketing de recursos que ainda não voltaram |
| R6 | "Mais lidos do mês" dentro de Artigos (home), só no celular | P | sim | Repete a lista "Os mais lidos do mês" mais abaixo |
| R7 | Chamada final vermelha da home no celular | P | sim | Repete a faixa de contas |
| R8 | Abas "Favoritos" e "Seguindo" de Animes enquanto as contas estão fechadas | P | sim | Levam ao "volta em breve" |
| R9 | Itens "em construção" soltos na gaveta do painel: viram um grupo recolhido "Em construção (N)" no fim | P | sim | A gaveta fica com as ~11 telas que existem |
| R10 | Blocos da lateral além dos 2 primeiros, no celular (é o I7 visto pelo outro lado) | P | sim | Idem I7 |

---

## 3. Design dos componentes novos (decisões concretas)

Tokens: os do [design.md](design.md) (`paper`, `surface`, `sunken`, `ink`, `ink-soft`, `line`, `brand #c2352b`, `brand-soft`, `night`,
`glow #ff9a90`), fonte Sora, foco azul `#2b5bd7` global (não remover). Nada de cor nova.

### 3.1 Banner de cookies no celular (I1, `CookieConsent.tsx`)
- Abaixo de `sm`: `p-4`, `gap-3`, texto `text-[0.85rem]` com **uma frase**: "Usamos cookies para o site funcionar e, se você deixar,
  para estatísticas e anúncios." + link "Saiba mais" (`/legal/cookies`). O texto completo atual continua a partir de `sm`
  (`<span class="sm:hidden">…</span><span class="hidden sm:inline">…</span>`).
- Botões abaixo de `sm`: `grid grid-cols-2 gap-2` com "Só os essenciais" (contorno) e "Aceitar todos" (vermelho), ambos `min-h-11`;
  "Personalizar" vira link de texto na linha de cima, à direita do título "Cookies" (`ml-auto text-[0.85rem] font-bold underline`,
  com `min-h-11 px-2` para o toque). Na camada "personalizar" fica como hoje.
- Altura alvo: **até 210 px** a 390 px. Posição: `bottom-[calc(4.5rem+env(safe-area-inset-bottom))]` como hoje; conferir que não
  cobre a barra (se cobrir, subir para `5rem`).

### 3.2 Topo que some (I2, `Header.tsx`)
- Abaixo de `lg`: rolando para baixo mais de 8 px depois de 120 px do topo, o `<header>` ganha `-translate-y-full`; rolando para
  cima 8 px, volta. `motion-safe:transition-transform duration-200`. Nunca some com a gaveta ou a busca abertas, nem com foco dentro dele.
- Implementar com um hook `useTopoEscondido()` (listener `scroll` passivo + `requestAnimationFrame`), estado aplicado como
  `data-topo="oculto"` no `<html>` (para outras peças fixas, como as abas do calendário, subirem junto: `top-[60px]` vira
  `top-0` com a variante nova `@custom-variant topo-oculto (&:where([data-topo="oculto"], [data-topo="oculto"] *));`).
- O `sticky top-0` continua; o topo do computador não muda.

### 3.3 Voltar ao topo (I3, `app/components/layout/VoltarTopo.tsx`, novo)
- Aparece depois de `2 × innerHeight` rolados e quando a pessoa está rolando para cima ou parada; some no topo.
- Posição: `fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 lg:bottom-6 lg:right-6`.
- Visual: círculo `size-11`, `bg-surface/95 backdrop-blur border border-line text-ink shadow-[0_8px_24px_rgba(28,20,20,.18)]`,
  ícone `ArrowUp size-5`; hover `bg-sunken`; `aria-label="Voltar ao topo"`. Entrada `motion-safe:animate-[ap-pop_120ms_ease-out]`.
- Clique: `window.scrollTo({ top: 0, behavior: "smooth" })` (o CSS já troca para `auto` com movimento reduzido) e foco no `#conteudo`.
- Não aparece com o banner de cookies aberto (escutar o mesmo estado ou checar `document.querySelector('[aria-labelledby="cookies-titulo"]')`).

### 3.4 Voltar no app instalado (I5, `Header.tsx`)
- Variante nova no `app.css`: `@custom-variant app (@media (display-mode: standalone));`.
- Botão `hidden app:grid size-11 place-items-center rounded-full hover:bg-white/10 -ml-2` antes do logo, ícone `ChevronLeft size-6`,
  `aria-label="Voltar"`, `onClick={() => history.length > 1 ? navigate(-1) : navigate("/")}`. Não renderizar em `/`.
- Com o botão visível, o nome "Anime Profile" do logo some (`app:hidden` no texto) para caber.

### 3.5 Gaveta como central (I6, `Header.tsx` + `SideNav.tsx`)
Ordem dentro da gaveta (abaixo de `lg`; de 1024 a 1279 px a gaveta continua como hoje):
1. Busca (como hoje).
2. **Atalhos** (novo, `grid grid-cols-2 gap-2 px-3`): Otaku TV (`MonitorPlay`), Blog (`PenSquare`), Calendário (`CalendarDays`),
   Figurinhas (`Sparkles`, só logado, mesma regra `auth` de hoje). Cartão: `flex h-16 flex-col justify-center gap-1 rounded-xl
   border border-line bg-surface px-3 text-[0.9rem] font-bold`, ícone `size-5 text-brand dark:text-glow`; ativo `border-brand
   bg-brand-soft`; hover `bg-sunken`. Lista em `nav.ts` como `MENU_ATALHOS`.
3. Grupos de `NAV` **sem** os itens que estão em `BOTTOM_NAV` (filtrar por `to`) e sem os que já estão nos atalhos; grupo que ficar
   vazio some. (Descobrir some inteiro no celular; Comunidade/Recompensas/Coleção/Equipe só aparecem para logado, como hoje.)
4. Instalar o app, menu do usuário (logado), rodapé da gaveta (tema + links pequenos com `inline-flex min-h-11 items-center`).
5. Gaveta com `pb-[env(safe-area-inset-bottom)]`.

### 3.6 Calendário no celular (I8, `animes-calendario.tsx`)
- Abaixo de `lg`: faixa de chips `sticky top-[60px] topo-oculto:top-0 z-20 bg-paper/95 backdrop-blur border-b border-line`,
  rolando para o lado (`flex gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none]`). Chip: `inline-flex h-11 shrink-0
  flex-col items-center justify-center rounded-xl px-3.5 leading-tight`; linha 1 o dia ("Hoje", "Amanhã", "Sex"), `text-[0.85rem]
  font-bold`; linha 2 o número de episódios, `text-[0.7rem] text-ink-soft`. Ativo: `bg-ink text-paper` (linha 2 `text-paper/70`).
- O HTML continua com os 7 dias (bom para o Google). No navegador, estado `diaAtivo` (padrão: hoje); os outros dias ganham
  `max-lg:hidden`. Sem JavaScript, aparecem todos (o estado só existe depois de montar: usar `const [dia, setDia] = useState<string|null>(null)` e só esconder quando `dia !== null`).
- Episódio em linha (abaixo de `lg`, em vez do pôster): `grid grid-cols-[3.25rem_2.75rem_1fr] items-center gap-3 py-2.5 border-b
  border-line`; hora `text-[0.95rem] font-extrabold tabular-nums`; capa `h-[3.9rem] w-11 rounded-md object-cover`; título
  `line-clamp-2 text-[0.92rem] font-semibold` + "Ep. 7" `text-[0.78rem] text-ink-soft`. Linha inteira é o link (`after:absolute after:inset-0`).
  Episódio que já passou hoje: `opacity-60`. Componente `AiringRow` em `components/anime.tsx`.
- A partir de `lg`: exatamente como hoje (seções com `PosterGrid`).

### 3.7 Barra de baixo do painel (I13, `app/components/admin/AdminBottomNav.tsx`, novo)
- Cópia visual do `BottomNav` do site: `fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md
  pb-[env(safe-area-inset-bottom)] lg:hidden`, `grid h-16 grid-cols-5`, rótulo `text-[0.7rem]`, ativo com traço vermelho no topo.
- Itens: Painel (`/admin`, exato), Posts, Notícias IA (com bolinha vermelha `size-2` se houver rascunhos para aprovar; o dado já
  existe no loader da aba, mas no layout não: **só entra a bolinha se for barato**, senão sem bolinha), Usuários, Menu (abre a gaveta
  do painel). Itens filtrados pelos papéis (`adminNavVisivel`); se o papel não vê um item, entra o próximo pronto da barra.
- Com ela, o ☰ do topo do painel some abaixo de `lg` e o `main` ganha `pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0`.
- Telas com barra de ações fixa (editores): a barra de baixo **some** nessas rotas (lista em `admin-nav.ts`: `/admin/posts/:id`,
  `/admin/posts/novo`, `/admin/quizzes/:id`, `/admin/quizzes/novo`, `/admin/quarto/:id`, `/admin/quarto/novo`, editores de prévia
  do blog). Motivo: duas barras fixas embaixo comem a tela; nos editores o "voltar" é o link do topo da tela.

### 3.8 Editor de posts no celular (I14 e I15)
- Abaixo de `lg`, no topo da tela (abaixo do link "← Posts"), controle segmentado `role="tablist"`: "Texto" e "Detalhes".
  Visual: `grid grid-cols-2 rounded-full border border-line bg-surface p-1`, aba `h-10 rounded-full text-[0.9rem] font-bold`,
  ativa `bg-ink text-paper`. Em "Detalhes" aparece um ponto âmbar `size-2 bg-warn` quando o "Para publicar" tem pendência.
- As duas colunas continuam montadas; a inativa ganha `max-lg:hidden` (o Tiptap não é desmontado, nada se perde).
- Na aba "Detalhes", a ordem muda no celular: **Para publicar** primeiro, depois Publicação, Capa, Categorias, Tags, SEO, Versões.
  (Usar `order-first` no cartão Para publicar abaixo de `lg`.)
- Erro do servidor "falta X para publicar": abre a aba Detalhes e rola até o cartão (hoje já rola até `checklistRef`).
- Barra de ferramentas (I15), abaixo de `sm`: uma linha só, sem quebra: Desfazer, Título (H2), Negrito, Itálico, Lista, Link, Imagem,
  Citação + botão "Mais" (`MoreHorizontal`, `aria-expanded`). "Mais" mostra uma segunda linha com o resto (H3, Sublinhado, Tachado,
  Lista numerada, Divisor, Biblioteca, YouTube, Spoiler, Anime, Refazer, HTML, alinhamentos). Botões continuam `size-11`. A partir de
  `sm`, como hoje (tudo, com quebra). O `sticky` usa `top-[var(--altura-topo)]` (ver Fatia 2, passo 2.1).

### 3.9 Filtros do painel no celular (I16, `FiltrosCelular` no `ui.tsx`)
- Abaixo de `sm`: linha com a busca (`flex-1`) + botão `Botao variante="secundario" icone={SlidersHorizontal}` "Filtros" com
  contador `(2)` quando houver filtros ativos.
- O botão abre um `<dialog>` preso embaixo: `m-0 mt-auto w-full max-w-none rounded-t-2xl bg-surface p-4
  pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop:bg-black/60`, alça `mx-auto mb-3 h-1 w-10 rounded-full bg-line`, título
  "Filtros", os seletores em coluna (`h-11 w-full`), e embaixo "Limpar" (fantasma) + "Ver resultados" (primário) lado a lado.
- Abaixo da busca, os filtros ativos como chips: `inline-flex h-9 items-center gap-1 rounded-full bg-brand-soft px-3 text-[0.8rem]
  font-semibold text-brand dark:text-glow` com "×" que leva ao endereço sem aquele filtro (são links, o filtro já é por `?`).
- A partir de `sm`: os seletores ficam como hoje.
- Usar em Posts, Usuários, Quizzes e Blog dos usuários (`/admin/blog`).

### 3.10 Barra de ações do painel (I17, `BarraAcoes` no `ui.tsx`)
- `fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur lg:left-[72px] xl:left-64 xl:mini:left-[72px]`,
  interno `flex items-center gap-2 px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]`.
- Props: `estado` (texto/selo à esquerda, `min-w-0 truncate`), `principal` (1 botão, sempre visível), `secundarios` (lista de
  `{ rotulo, icone, onClick|href, perigo? }`).
- Abaixo de `sm`: mostra `principal` e um botão "Mais" (`MoreHorizontal`, 44 px) que abre um menu para cima
  (`absolute bottom-[calc(100%+8px)] right-4 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-lg`, itens `h-11`).
  A partir de `sm`: todos os botões em linha, como hoje.
- Exporta também a constante `ESPACO_BARRA = "pb-[calc(5rem+env(safe-area-inset-bottom))]"` para a página reservar o espaço certo.

---

## 4. Fatias de implementação (em ordem)

### Fatia 1 — Correções seguras (público e painel), pode ir ao ar já

Só classes e pequenos ajustes, sem mudar o que aparece para o computador. **Não depende de resposta do dono.**

Público:
1.1 `CookieConsent.tsx`: aplicar 3.1 (I1 é correção do P1; o texto curto é parte da correção).
1.2 `Header.tsx` (gaveta, `:94`): `pb-[env(safe-area-inset-bottom)]` no `<dialog>`; no miolo (`:103`) trocar `h-[calc(100dvh-60px)]`
    por `h-[calc(100dvh-60px-env(safe-area-inset-bottom))]` (idem `lg:`).
1.3 `SideNav.tsx` `MenuFooter` (`:86-103`): na variante `drawer`, links com `inline-flex min-h-11 items-center px-1`.
1.4 `BuscaTopo.tsx`: `:168` `size-7` → `size-10`; `:194` "Limpar recentes" com `min-h-11 inline-flex items-center`.
1.5 `Footer.tsx`: `:14` `py-0.5` → `py-2` e `gap-2.5` → `gap-0.5` (mesma distância visual); `:38` redes com `inline-block py-2`.
1.6 `posts.tsx` `SectionHead` (`:17`): link com `inline-flex min-h-11 items-center`; `Chips` (`:151-166`): abaixo de `sm`,
    `flex-nowrap overflow-x-auto -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`, item `shrink-0 inline-flex h-11 items-center`;
    a partir de `sm` como hoje (`sm:flex-wrap sm:mx-0 sm:px-0`, item `sm:h-auto sm:py-2`).
1.7 `post.tsx` caminho (`:144-159`): links com `inline-flex min-h-11 items-center` (a linha cresce ~10 px; aceitável). Tags (`:198`) já têm 36 px: `py-2.5`.
1.8 `home.tsx:213` tags com `py-2.5`; `AnimeTabs.tsx:24` `h-10` → `h-11`; `otaku-tv.tsx:103` `size-8` → `size-10`.
1.9 `quiz.tsx:214` "Próxima pergunta" com `w-full sm:w-auto`.
1.10 `EditorBlog.tsx` (B1): abaixo de `sm`, "Pré-visualizar" vira botão só com ícone `Eye` (`aria-label="Pré-visualizar"`, texto
     `hidden sm:inline`); "Salvar alterações" vira "Salvar" abaixo de `sm`; o estado (`:255`) aparece no celular como linha fina
     **abaixo** da barra (`sm:hidden px-4 pb-2 text-[0.8rem]`), mantendo o `aria-live` num lugar só (mover o `aria-live` para um
     elemento que existe nas duas larguras).

Painel:
1.11 `AdminShell.tsx:18` (D1, D2): trocar por `max-lg:[&_:is(input,select,textarea):not([data-grande])]:text-base` e pôr
     `data-grande` nos títulos grandes: `posts-editar.tsx:314`, título do `quizzes-editar.tsx`, títulos/resumo do `EditorBlog.tsx`
     (`:348`, `:364`) e qualquer outro campo com `text-[1.` ou maior (procurar com `rg "<(textarea|input)[^>]*text-\[(1\.[2-9]|[2-9])"`).
     Campo grande já tem mais de 16 px, então não dá zoom.
1.12 `AdminShell.tsx:47`: gaveta com `pb-[env(safe-area-inset-bottom)]`; `AdminNav.tsx:109` altura descontando a área segura.
1.13 Barras fixas (D7–D9) **sem** criar o componente ainda: nas 3 barras, `pb-[calc(0.75rem+env(safe-area-inset-bottom))]` no miolo;
     `quarto-editar.tsx:253` `pb-24` → `pb-44 sm:pb-24`; `posts-editar.tsx:303` `pb-28` → `pb-36 sm:pb-28`.
1.14 `quizzes-editar.tsx:456` (D10): a lateral passa a aparecer no celular **acima** da lista de perguntas: `flex` em vez de
     `hidden … lg:flex`, com `order-first lg:order-none`. Na barra (`:490-510`), abaixo de `sm`, quando `falta.length > 0`, mostrar
     à esquerda `Falta {falta.length}` como botão de texto (`text-[0.85rem] font-semibold text-warn underline min-h-11`) que rola até o cartão.
1.15 `ui.tsx` `Abas` (D6): `useEffect` que faz `scrollIntoView({ inline: "center", block: "nearest" })` na aba ativa (copiar de
     `ai-news.tsx:178`), e máscara nas bordas quando houver mais abas (reusar a ideia do `FadeScroll`, na horizontal:
     `mask-image: linear-gradient(to right, transparent 0, #000 24px, #000 calc(100% - 24px), transparent 100%)` só quando rolável).
1.16 `ai-news.tsx:495` (D17): contêiner `overflow-y-auto` e `place-items-start sm:place-items-center`, formulário com `my-4`.
1.17 `FaixaPrevia.tsx:20-28` (D18): links com `inline-flex min-h-11 items-center px-1`.
1.18 `posts.tsx` do painel (D15): checkbox `size-5`, envolvida num `label` de 44 px (`-m-3 p-3`); botões `size-11 sm:size-9` (mesmo padrão do `iconeBtn` dos quizzes).
     `posts-editar.tsx` (D20): Tipo `h-11 sm:h-9`, categorias/tags `h-10 sm:h-8`, versões `size-11 sm:size-8`.
1.19 Docs: status no `README.md`. Build, commit ("celular: correções seguras do site e do painel"), push.

Teste: não há função nova; rodar os testes existentes. Conferência visual a 375 e 390 px (ver "Como verificar").

> **Fatia 1 feita em 2026-12-03** (o dono mandou seguir as recomendadas): cookies compacto, safe-area nas gavetas e barras fixas, alvos de toque de 44 px (rodapé, busca, chips,
> caminho, tags, abas, FaixaPrevia, listas do painel), `data-grande` nos títulos grandes do painel, barra do `EditorBlog` que cabe no celular (estado numa linha abaixo),
> "Para publicar" do quiz visível no celular com "Falta N", `Abas` do painel que centralizam a ativa. Itens 1.9 a 1.10 incluídos; `figurinhas.tsx` (5.3) fica para a fatia 5.

### Fatia 2 — Painel: maior efeito

2.1 **Altura do topo numa variável** (D13, B2): `--altura-topo` no `app.css` (`:root { --altura-topo: 60px }` e
    `@media (min-width: 64rem) { :root { --altura-topo: 72px } }`); o `AdminShell` põe `style={{ "--altura-topo": "56px" }}` no
    contêiner. `EditorBlog.tsx:250` → `top-[var(--altura-topo)]`; `EditorTexto.tsx:387` → `top-[var(--altura-topo)]` e, no modo
    usuário, `top-[calc(var(--altura-topo)+3.5rem)]`.
2.2 **`BarraAcoes`** (I17, 3.10) no `ui.tsx` e troca nas 3 telas (posts-editar, quizzes-editar, quarto-editar). Principal por tela:
    posts = Publicar/Agendar/Salvar alterações; quizzes = Publicar/Salvar; montador = Salvar.
2.3 **Editor de posts em abas** (I14, 3.8).
2.4 **Barra de ferramentas compacta** (I15, 3.8) no `EditorTexto.tsx` (vale para o painel e o blog dos usuários).
2.5 **Barra de baixo do painel** (I13, 3.7): `ADMIN_BOTTOM_NAV` e `ROTAS_SEM_BARRA` em `admin-nav.ts`; teste em
    `tests/admin-nav.test.ts` (os 4 itens existem na barra e são `pronto`; `semBarra("/admin/posts/123")` verdadeiro,
    `semBarra("/admin/posts")` falso).
2.6 **Gaveta do painel** (R9): itens sem `pronto` num grupo final `<details>` "Em construção (N)" (fechado). Teste: a contagem bate.
2.7 **Filtros do painel** (I16, 3.9) em Posts, Usuários, Quizzes e Blog.
2.8 **Gráfico de visitas por toque** (I21): `onPointerMove` + `onPointerDown` no lugar de `onMouseMove`, `touch-action: pan-y`
    (rolar a página continua). É o módulo copiável `app/visitas/`: anotar a mudança no `app/visitas/README.md`.
2.9 **Aviso "Melhor no computador"** (I18) no montador, quarto de teste e editor de quarto-modelo abaixo de `lg`: `Aviso tom="info"`
    "O montador foi feito para o computador. No celular dá para olhar e salvar, mas posicionar peças é difícil." Só texto, sem bloquear.
2.10 Docs + build + commit + push.

### Fatia 3 — Site: páginas mais curtas

3.1 **Lateral no celular** (I7/R10): em `lib/sidebar.ts`, `mobile: "hide"` em todos os blocos depois do 2º de cada página
    (matéria: `ultimas`, `comentarios`, `emAlta`; `indice` já é `hide`; central: do 3º em diante; taxonomia: do 3º; blog: do 3º).
    Teste novo em `tests/sidebar.test.ts` (ou no existente): cada preset tem no máximo 2 blocos sem `mobile: "hide"`.
3.2 **Pôsteres em 3 colunas** (I9): `PosterGrid` `grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4 sm:gap-y-6 …`; conferir que
    títulos de 2 linhas cabem (0,85 rem em ~110 px). `animes.tsx:91` "No ar hoje" com `MobileRow` (igual à home).
3.3 **Calendário** (I8, 3.6).
3.4 **Home** (R5, R6, R7, H4): Diferencial `hidden sm:flex`; aside "Mais lidos do mês" de Artigos `hidden lg:block`; chamada final
    `hidden sm:flex`; artigo grande `min-h-[280px]`.
3.5 **Listas** (L2, I10): destaque de `/noticias` `min-h-[300px] sm:min-h-[420px]`; "Leia também" da matéria com `MobileRow`
    (`sm:grid-cols-2 lg:grid-cols-4`).
3.6 **Comentários** (I11): `Comments` mostra 3 com `<details>` "Ver todos os N comentários" (sem JS funciona; respostas vão junto do pai).
3.7 **Remover** R3 (faixa só na home abaixo de `sm`: `AvisoContas` recebe `pathname` via `useLocation` e aplica `max-sm:hidden` fora de `/`)
    e R8 (abas "em breve" de Animes saem da lista `TABS`; deixar comentado o que volta com as contas).
3.8 Medir de novo as alturas (ver "Como verificar"), anotar no README. Build, commit, push.

### Fatia 4 — Site: navegação nova

4.1 **Topo e gaveta** (R1, R2, R4): "Em breve" com `hidden sm:inline-block`; tema do topo `max-lg:hidden` (fica na gaveta);
    "Entrar" da gaveta sai para visitante (a classe `logado:hidden!` some junto com o link; o admin usa `/login`).
4.2 **Gaveta como central** (I6, 3.5): `MENU_ATALHOS` em `nav.ts`; `NavGroups` ganha `ocultar?: string[]` (os `to` da barra e dos atalhos).
    Teste em `tests/nav.test.ts`: nenhum item aparece duas vezes entre `BOTTOM_NAV`, `MENU_ATALHOS` e os grupos filtrados; Otaku TV,
    Blog e Calendário estão em `MENU_ATALHOS`.
4.3 **Tocar no ativo rola ao topo** (I4) no `BottomNav`: se `isActive` e `scrollY > 0`, `preventDefault` e rolar ao topo; se já no topo
    e `pathname !== to`, navegar para `to`.
4.4 **Voltar ao topo** (I3, 3.3) montado no `root.tsx` (fora do painel).
4.5 **Voltar no app instalado** (I5, 3.4).
4.6 **Topo que some** (I2, 3.2) — se o dono disser sim na pergunta 1. Conferir que as abas fixas do calendário acompanham.
4.7 Docs: `design.md` (Estrutura > Celular: topo que some, gaveta central, voltar ao topo, voltar do app) + README. Build, commit, push.

> **Fatias 2 a 4 feitas em 2026-12-03 (parte):** painel: barra de baixo (`AdminBottomNav`, `adminBottomNav`/`semBarra` com teste), gaveta com "Em construção (N)", editor de posts em abas
> Texto/Detalhes, barra de ferramentas compacta com "Mais", gráfico de visitas por toque, aviso "montador é para o computador". Site: lateral com 2 blocos no celular (teste), pôsteres em 3 colunas,
> calendário por dia (chips), home mais curta, faixa de contas só na home, abas Favoritos/Seguindo escondidas, comentários recolhidos (3 + "Ver todos"), gaveta como central (atalhos), tocar no item
> ativo sobe ao topo, "Voltar ao topo", voltar no app instalado, topo que some. **Não feitos:** `BarraAcoes` única do painel (2.2), `FiltrosCelular` (2.7), `AiringRow` do calendário, `MobileRow` em
> /animes e "Leia também", destaque de /noticias menor (3.5), altura do topo em variável (2.1). Os dois primeiros são os de maior efeito que faltam.

### Fatia 5 — Acabamento (depois, se o dono quiser)

5.1 I20 (diálogo de link/YouTube no editor).
5.2 D21 conferido no aparelho; se confirmado, anotar para quando o `/quarto` abrir (I19), sem implementar agora.
5.3 `figurinhas.tsx:92` campo `w-full sm:w-56` (F1).

---

## 5. Arquivos afetados

- Público: `app/components/layout/{CookieConsent,Header,SideNav,BuscaTopo,Footer,BottomNav,AvisoContas}.tsx`,
  `app/components/layout/VoltarTopo.tsx` (novo), `app/components/{posts,AnimeTabs,anime,otaku-tv,quiz,post-extras,sidebar}.tsx`,
  `app/components/blog/autor/EditorBlog.tsx`, `app/lib/{nav,sidebar}.ts`, `app/routes/{home,post,posts-list,animes,animes-calendario,figurinhas}.tsx`,
  `app/root.tsx`, `app/app.css` (variantes `app`, `topo-oculto`, variável `--altura-topo`).
- Painel: `app/components/admin/{AdminShell,AdminNav,ui,EditorTexto,FaixaPrevia}.tsx`, `app/components/admin/AdminBottomNav.tsx` (novo),
  `app/lib/admin-nav.ts`, `app/routes/admin/{posts,posts-editar,quizzes,quizzes-editar,quarto-editar,quarto-teste,quarto-modelo,usuarios,blog,ai-news}.tsx`,
  `app/visitas/ui/Grafico.tsx` (+ `app/visitas/README.md`).
- Testes: `tests/nav.test.ts`, `tests/admin-nav.test.ts`, teste da tabela de laterais (novo ou existente).
- Docs: `docs/design.md`, `docs/README.md`, `docs/decisoes.md`.

## 6. Riscos e cuidados

- **Cache da CDN:** nada disso pode depender do loader (nada de `user-agent`, nada de cookie). Tudo por CSS (`max-lg:`, `app:`) ou estado
  depois de montar. O calendário esconde dias só depois de montar (sem JS aparecem todos).
- **Hidratação:** `useTopoEscondido`, `VoltarTopo` e o calendário começam no estado do servidor ("tudo visível") e mudam no `useEffect`.
- **Duas barras fixas:** no painel, a barra de baixo some nas rotas com `BarraAcoes`; conferir que nenhuma tela fica com as duas.
- **`data-grande` (1.11):** sem ele, qualquer campo novo grande volta a cair para 16 px no celular; anotar no comentário do `AdminShell`.
- **`AdminShell` é do animeprofile; `app/visitas/` é copiável:** a mudança do gráfico vale para os irmãos, registrar no README do módulo.
- **Editor em abas:** não desmontar o Tiptap (só esconder), senão perde o desfazer e a seleção.
- **Topo que some:** não esconder com foco no campo de busca, com a gaveta aberta nem durante `ScrollRestoration` (só reagir a rolagem
  depois de 300 ms da troca de página).
- **SEO:** as laterais e comentários escondidos no celular continuam no HTML (é só CSS); o calendário mantém os 7 dias no HTML.
- **React Router:** nenhum loader novo; se algum passo criar loader, lembrar que ele usa `routePath` (sufixo `.data` ao navegar).
- **Build antes do push**, sempre. Testes a partir de `C:\` maiúsculo.

## 7. Como verificar

- `npm run typecheck`, `npm test`, `npm run build` sem erro.
- **Larguras:** 375, 390 e 430 px (DevTools "iPhone SE", "iPhone 12 Pro", "iPhone 14 Pro Max"), claro e escuro; e 1440 px para
  confirmar que o computador não mudou.
- **Script de medida** (o mesmo do coordenador): para cada página, `document.documentElement.scrollHeight`,
  `scrollWidth === innerWidth` e a contagem de `a, button, [role=button], input, select, summary` visíveis com largura ou altura < 40 px.
  Metas depois das Fatias 1 e 3: alvos pequenos **abaixo de 3%**; `/animes/calendario` abaixo de 5.000 px (com um dia aberto),
  `/animes` e `/noticias` pelo menos 30% menores que hoje, home abaixo de 9.000 px; nenhuma página com rolagem lateral.
- **Primeira visita** (janela anônima): banner de cookies até ~210 px de altura, sem cobrir a barra de baixo.
- **Gaveta:** atalhos Otaku TV, Blog, Calendário no topo; nada repetido da barra; "Privacidade" longe do traço do iPhone.
- **App instalado** (Android: Chrome > Instalar; iPhone: Compartilhar > Tela de Início): numa matéria, o "‹" volta para a lista.
- **Painel (local, logado):** a 390 px, Posts → filtrar por "Rascunhos" pelo botão Filtros → abrir um → aba Detalhes → trocar capa →
  Salvar; título continua grande; barra de ações acima do traço do iPhone; barra de baixo some no editor e volta na lista. Quiz com
  pendência: "Falta N" leva ao cartão. Editor do blog na prévia: barra cabe, estado visível. Notícias IA → Fontes → "Nova fonte" com o
  teclado aberto: botão Salvar alcançável. Painel: arrastar o dedo no gráfico mostra o valor de cada dia.

## 8. Perguntas em aberto (para o dono)

1. **Topo que some ao rolar para baixo no celular** (volta ao rolar para cima)? **Recomendo sim**: devolve 60 px de tela na leitura,
   e a barra de baixo continua sempre visível. Se não, a Fatia 4 só pula o passo 4.6.
2. **Lateral das páginas no celular com só 2 blocos** (o resto continua no computador)? **Recomendo sim**: é a maior parte da altura
   das matérias e listas, e os links internos seguem no HTML. Se não, a Fatia 3 pula o passo 3.1.
3. **Barra de baixo no painel** (Painel, Posts, Notícias IA, Usuários, Menu)? **Recomendo sim, com esses 4 itens**. Se você usa outra tela
   mais pelo celular (ex.: Quizzes ou Blog dos usuários), diga qual entra no lugar de Usuários.

As demais ideias (I1–I21, R1–R10) seguem a coluna "Recomendo" se não houver resposta; risque o que não quiser.
