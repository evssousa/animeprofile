# Plano: Editar perfil (`/configuracoes`) e o contêiner único das páginas

Plano temporário, escrito em 2026-12-07 pelo planejador, a pedido do dono. Vem depois do
[plano-meu-perfil.md](plano-meu-perfil.md) (o `/u/:username` novo) e do
[plano-sistemas-interruptores.md](plano-sistemas-interruptores.md) (campos de sistema fechado não aparecem).
Migrations novas: **032** (perfil) e **033** (conta: troca de e-mail e exclusão). A 034 foi usada pelos comentários das matérias; as visitas ao perfil ficam com o próximo número livre (035), só se o dono aprovar.

## Objetivo

1. Refazer a tela Editar perfil (`/configuracoes`, abas Perfil, Conta e Privacidade) com todos os campos do perfil (foto,
   capa, nome, @, bio, "Sobre mim" em Markdown com barra de ferramentas e prévia, aniversário, gênero, localização e as
   ideias que o dono aprovar), uma aba Conta completa e uma aba Privacidade com tudo o que o site antigo tinha.
2. Acabar com a "coluna que encolhe": **um só contêiner** (largura máxima, margens laterais, espaço em cima e embaixo)
   para todas as páginas do site, e Editar perfil na mesma proporção de Meu Perfil (2/3 + 1/3).

## Contexto (auditoria)

### A tela de hoje (`app/routes/configuracoes.tsx`)

- Contêiner `mx-auto max-w-[720px] px-4 py-6`: estreito e centralizado, por isso "encolhe" ao sair de Meu Perfil.
- `h1` "Configurações"; abas feitas à mão (não usa `AbasPerfil`).
- **Perfil:** foto e capa (envio na hora por `/configuracoes/foto`, sem recorte), Nome (40), @ (20, troca 1 vez a cada 30
  dias), Bio (300). Faltam: Sobre mim, aniversário, gênero, localização (as colunas **já existem** em `profiles`:
  `personal_bio`, `birthdate`, `gender`, `location`, todas importadas do antigo) e qualquer prévia.
- **Conta:** e-mail só leitura ("fale com a gente"), trocar senha ou criar senha por link, "N sessões" + "Sair de todos os
  aparelhos" (derruba também o aparelho atual).
- **Privacidade:** "Baixar JSON" (`/configuracoes/dados`, só conta, perfil, carteira, figurinhas, equipado e títulos do
  blog) e "Pedir exclusão por e-mail" (`mailto:`).

### Auditoria da Privacidade (novo x antigo), para não refazer

| Item pedido | Site antigo (`animeprofile-old/src/components/account/PrivacyTab.tsx`) | Site novo hoje | O que falta |
|---|---|---|---|
| Visitas ao perfil | Interruptor "Esconder minhas visitas" (recíproco) + tabela `profile_visits` | Coluna `profiles.hide_profile_visits` importada; tabela **não** existe (arquivada na importação); nenhuma tela | Tudo (tabela, registro, lista). **Pergunta 4** |
| Usuários bloqueados | Lista com "Desbloquear"; bloquear pelo ⋯ do Feed | Nada (`user_blocks` vazia no dump, sem migration) | Tudo; só faz efeito com Feed/Mensagens. **Pergunta 5** |
| Cookies neste aparelho | 3 categorias + "Gerenciar" | Módulo `app/analytics/` (`lerConsentimento`, `CONSENT_CHANGED_EVENT`) e `CookiePrefsButton` em `app/components/layout/CookieConsent.tsx` | Só o cartão (cliente) |
| E-mails de novidades | Interruptor que grava consentimento `marketing_email` | `profiles.marketing_opt_in` e `user_consents` importados (442 linhas); `/unsubscribe` só guarda o pedido no inbox | Cartão + gravação; ligar o `/unsubscribe` |
| Seus dados (LGPD) | Exportar JSON completo | `/configuracoes/dados` parcial | Completar a exportação |
| Documentos | Privacidade (versão) e Termos (aceitos em) | `users.terms_version` / `terms_accepted_at`, `TERMOS_VERSAO` em `app/routes/aceite.tsx` | Só o cartão |
| Histórico de consentimentos | Lista paginada | `user_consents` existe, mas o `/aceite` **não grava nela** | Gravar no aceite + cartão |
| Exclusão da conta | Na hora, digitando a frase | `mailto:` | Pedido pela tela, carência e anonimização (**pergunta 6**) |

### Auditoria da aba Conta (o que falta)

| Hoje | Falta |
|---|---|
| E-mail só leitura | **Trocar e-mail** por link de confirmação no endereço novo + aviso no antigo (recomendado) |
| Trocar senha | Link "Esqueci a senha atual" (`/esqueci-senha`); opção "Sair dos outros aparelhos" marcada por padrão |
| "N sessões" + sair de todos | **Lista de aparelhos** (navegador e sistema, último uso, "Este aparelho"), sair de um, "Sair dos outros" sem derrubar o atual |
| — | **Resumo**: membro desde, último acesso, forma de entrar (senha; Google "em breve") |
| — | Cartões de sistemas fechados **não aparecem**: Assinatura (Premium), Pagamentos (Loja), Indicações, "Quem pode me mandar mensagem" (Mensagens; coluna `dm_privacy` já existe) |

### Contêineres das páginas (auditoria de `app/routes.ts`)

Padrão dominante (já aprovado pelo dono no News em 2026-12-07): `mx-auto max-w-[1328px] px-4 sm:px-8 lg:px-14`, usado por
`PageHeader`, `ContasEmBreveConteudo`, `FaixaPrevia`, `Footer` e por quase todas as rotas. Fora do padrão:

| Página | Arquivo | Hoje | Muda para |
|---|---|---|---|
| Home | `routes/home.tsx:70` | `px-3 sm:px-4 lg:px-10 py-6 sm:py-8`, sem largura máxima (cópia do antigo) | Padrão (**pergunta 2**) |
| Meu Perfil | `routes/perfil-publico.tsx:63` | `max-w-[1100px] px-4 pt-4 pb-12 sm:pt-6` | Padrão |
| Editar perfil | `routes/configuracoes.tsx:105` | `max-w-[720px] px-4 py-6` | Padrão (redesenho, abaixo) |
| Salvos | `routes/salvos.tsx:32` | `max-w-[900px] px-4 py-8` | Padrão |
| Notificações | `routes/notificacoes.tsx:37,79` | `max-w-[640px]` / `max-w-[760px] px-4 py-8/10` | Padrão |
| Check-in | `components/economia/CheckinTela.tsx:43` | `max-w-[1100px] px-4 pt-8 pb-16 sm:px-6 sm:pt-10` | Padrão |
| Meu blog | `components/blog/autor/MeuBlog.tsx:75` | 1328, mas `py-8 sm:py-10` | Padrão |
| Editor do blog | `components/blog/autor/EditorBlog.tsx:251,273,288` | `max-w-[1180px] px-4 sm:px-8` | Padrão (a coluna interna de 720 px do texto fica) |
| Descadastro | `routes/unsubscribe.tsx:33` | `max-w-xl px-4 py-10 sm:px-8` | Padrão (o formulário fica com `max-w-xl` alinhado à esquerda) |
| Quiz | `routes/quiz.tsx:88` | 1328, `py-8 sm:py-10` | Padrão (só o espaço vertical) |
| Quarto, Meu avatar | `routes/quarto.tsx:66`, `quarto-avatar.tsx:47` | 1328 sem espaço em cima (o `CabecalhoMundo` dá) | Padrão "sem topo" |
| Listas com `PageHeader` (notícias, artigos, categoria, tag, autor, blog, figurinhas, quiz, busca, contato, páginas de texto) | várias | `PageHeader` + conteúdo com `pb-12` ou `py-10 sm:py-12` | Padrão "sem topo" depois do `PageHeader` |
| Ficha de anime, personagem, matéria, post do blog, Otaku TV | `anime.tsx`, `personagem.tsx`, `post.tsx`, `blog-post.tsx`, `otaku-tv.tsx` | Faixa de capa de largura total + miolo 1328 | A faixa de capa continua de largura total (exceção); o miolo usa o padrão |
| Login, aceite, esqueci/redefinir senha | `AuthMoldura` | Tela própria com cartão central | **Exceção** (tela de entrada) |
| Painel `/admin` | `AdminShell.tsx:67` (1200) | Casca própria | Fora deste plano |

**Por que 1328 e não 1100:** em 1440 px (lateral de 260 px) a coluna tem 1180 px; com `lg:px-14` o conteúdo fica em
**1068 px**, praticamente o mesmo de hoje em Meu Perfil (1100 - 32 = 1068). A largura máxima só pesa acima de ~1580 px.
Em 1100 px (lateral de 72 px), o conteúdo passa de 996 para **916 px** (margens iguais às do News).

### Bug achado na auditoria (entra na fatia 0)

`/salvos` lê a sessão no loader, mas **não está** na regex `no-store` do `server-app.js` (linha 54): a resposta sai com
`public, s-maxage=60` e uma CDN/proxy poderia guardar a lista de salvos de uma pessoa. Corrigir acrescentando `salvos`.

## Decisões deste plano (propostas; o dono pode mudar pelas perguntas)

1. **Contêiner único** em `app/lib/layout.ts` (constantes) + componente `Pagina` (o executor troca as classes à mão em cada
   página da tabela acima; um teste impede voltar a escrever `max-w-[1328px]`/`max-w-[1100px]`/`max-w-[720px]` soltos nas rotas).
2. **Editar perfil em duas colunas no computador**, igual a Meu Perfil (`grid gap-6 lg:grid-cols-3`): principal com os
   formulários (2/3) e lateral fixa (1/3) com **prévia ao vivo** do cabeçalho do perfil, onde se troca foto e capa. No
   celular a prévia vem primeiro (é também o editor da foto e da capa).
3. **Um formulário só na aba Perfil** com barra "Alterações não salvas · Descartar · Salvar" que gruda embaixo quando há
   mudança. Foto e capa continuam indo na hora (como hoje), fora do formulário.
4. **Sobre mim em Markdown** (a coluna `personal_bio` já guarda Markdown do antigo): `textarea` + barra de ferramentas
   própria (sem dependência nova) + aba "Prévia" montada **no servidor** pelo mesmo `markdownToHtml` do blog (o que se vê na
   prévia é o que sai no perfil, e não há risco de script na prévia). No perfil público o Sobre mim passa a sair formatado.
5. **Campos que dependem de sistema** seguem a regra do dono: sistema fechado = campo/cartão não aparece e o servidor ignora
   o campo. O loader de `/configuracoes` (que já lê a sessão e é `no-store`) calcula a lista `sistemas` visíveis para quem
   está ali (públicos + prévia do admin quando há o cookie do admin), então nada pisca depois de carregar.
   Mapa: Top animes, Redes/links e Sobre mim → `perfil`; Vitrine → `figurinhas`; Quarto no perfil → `quarto` (e
   `VISITAS_ABERTAS`); Bloqueados → `feed` ou `mensagens`; Assinatura → `premium`; Pagamentos → `loja`; Indicações →
   `indicacoes`; Mensagens (`dm_privacy`) → `mensagens`. Nome, @, bio, foto e capa sempre aparecem (usados no menu, nos
   comentários e no blog).
6. **Aniversário nunca mostra o ano** em lugar nenhum (protege menores); só "12 de março", e só se a pessoa ligar
   "Mostrar no perfil" (padrão desligado). O ano fica guardado para a idade mínima e a surpresa de aniversário, se vier.
7. **Gênero** só aparece no perfil se a pessoa escolher um valor diferente de "Não informar" e "Prefiro não dizer".

## Ideias para a aba Perfil (o dono escolhe; pergunta 1)

| # | Ideia | Sistema | Custo | Migration | Recomendação |
|---|---|---|---|---|---|
| I1 | **Top animes favoritos**: editar a lista (até 10; os 5 primeiros são o "Top 5" do perfil), buscar anime, subir/descer, tirar | `perfil` | M | não (`anime_favorites` existe) | **Recomendada** (o perfil já mostra os importados; hoje não dá para editar) |
| I2 | **Redes e links**: até 5 (Instagram, X, TikTok, YouTube, Twitch, Discord, MyAnimeList, AniList), só o @/usuário, o site monta o link | `perfil` | M | 032 (`profiles.links`) | **Recomendada** (sem URL livre = sem spam; `rel="nofollow ugc noopener"`) |
| I3 | **Vitrine de figurinhas**: mostra as 6 fixadas e leva ao álbum para trocar | `figurinhas` | P | não | **Recomendada** |
| I4 | **@ disponível?** enquanto digita (verde "Disponível", vermelho "Em uso" ou o motivo) | — | P | não | **Recomendada** |
| I5 | **Aviso ao sair com alterações não salvas** (`useBlocker` do React Router + `beforeunload`) | — | P | não | **Recomendada** |
| I6 | **Pronomes** (texto curto, ex.: "ela/dela"), ao lado do nome no perfil | `perfil` | P | 032 (`profiles.pronouns`) | Neutra (inclusivo; pouca gente usa) |
| I7 | **Recortar foto e capa** antes de enviar (arrastar e zoom), como no antigo | — | M | não | Neutra (hoje o servidor corta a foto no centro e a capa fica `object-cover`) |
| I8 | **Escolher a figurinha da capa** (hoje é a 1ª da vitrine) | `figurinhas` | P | 032 (`profiles.cover_sticker_id`) | Neutra |
| I9 | **Surpresa no check-in do aniversário** (como no antigo) | `checkin` | M | não | Depois (economia) |
| I10 | **"Assistindo agora"** (um anime em destaque) | `perfil` + aba Seguindo | M | — | Depois (depende de `/animes/seguindo`) |
| I11 | **Quarto no perfil** (mostrar/esconder) | `quarto` + `VISITAS_ABERTAS` | P | não (026) | Depois (fica escondido até as visitas abrirem) |
| E1 | Assinatura de fórum (Prata/Ouro) | `premium` | — | — | **Evitar** (não há comunidades; Premium fechado) |
| E2 | Cor/fundo personalizado do perfil (`background_url`) | `loja` | — | — | **Evitar** agora (contraste, poluição; se vier, como cosmético da Loja) |
| E3 | Moldura, emblema, cor do nome | `loja` | — | — | Não aparece (Loja fechada; etapa 3) |
| E4 | Ano de nascimento/idade pública | — | — | — | **Evitar** (menores) |
| E5 | Telefone, WhatsApp, e-mail de contato no perfil | — | — | — | **Evitar** (dados pessoais e spam) |
| E6 | Música do perfil com autoplay | — | — | — | **Evitar** |
| E7 | Idioma preferido (`preferred_lang`) | — | — | — | **Evitar** (site só em pt-BR) |

Sem resposta: entram **I1 a I5**; as neutras ficam de fora; as "Depois" e "Evitar" não entram.

## Design

### Direção visual

Mesmo visual de Meu Perfil e do site antigo (tokens da paridade): cartões `CARTAO` (`rounded-2xl border border-line
bg-surface shadow-card`), títulos em Outfit, texto em Inter, vermelho só em ação principal e no item ativo. A lateral é um
"espelho" do cabeçalho do perfil em miniatura, para a pessoa ver o resultado enquanto digita. Evitar: cartão dentro de
cartão, mais de um botão vermelho por cartão, ícones decorativos sem função, abas dentro de abas.

**Hierarquia:** (1) título "Editar perfil" + abas; (2) na aba Perfil, a prévia (foto e capa) e o cartão Identidade;
(3) Sobre mim e Detalhes; (4) ideias aprovadas (Top animes, Redes, Vitrine); (5) a barra de salvar (só chama atenção
quando há mudança).

### Tokens (os de `app/app.css`; nada novo)

| Uso | Claro | Escuro |
|---|---|---|
| Fundo / cartão / afundado | `paper #fcfafa` / `surface #ffffff` / `sunken #f3f0f0` | `#0d0d0d` / `#181818` / `#262626` |
| Texto / fraco / borda | `ink #1a1314` / `ink-soft #5f5354` / `line #e5dede` | `#f5f5f5` / `#a4a4a4` / `rgb(46 46 46 / .6)` |
| Marca / fundo suave | `brand #c2352b` / `brand-soft #fbedec` | `#c94a40` / `#2c1917` |
| Ok (salvo, disponível) | `ok #1f7a4d` sobre `ok-soft #e8f5ee` | `#4cc98f` / `#15291f` |
| Aviso (contador perto do limite) | `warn #8a5a00` | `#f0b04a` |
| Info (prévia do admin) | `info #2558b8` / `info-soft #e9f0fc` | `#6f9cf0` / `#18233a` |
| Perigo (exclusão) | `brand` com borda `border-brand/40` | idem |

Tipografia: `h1` como o `PageHeader` (`font-display text-3xl md:text-4xl font-bold`); título de cartão
`font-display text-lg font-bold leading-tight`; descrição `text-sm text-ink-soft`; rótulo de campo `font-semibold`
(o `Wrapper` de `form.tsx`); contador `text-[0.75rem] tabular-nums`. Raios: cartões `rounded-2xl`, campos `rounded-xl`,
botões pílula (`rounded-full`) ou `BOTAO_MARCA`. Espaço: entre cartões `gap-6`, dentro do cartão `p-4 sm:p-6` e
`space-y-5`. Sombra: só a do `CARTAO` e a da barra de salvar quando gruda (`shadow-card`). Animação: transições de 150 ms
com `motion-reduce:transition-none`; nada de confete.

### Contêiner padrão (`app/lib/layout.ts`)

```ts
/** Largura e margens laterais de todas as páginas do site (o painel /admin tem a casca dele). */
export const CONTEINER = "mx-auto w-full max-w-[1328px] px-4 sm:px-8 lg:px-14";
/** Página comum: espaço em cima e embaixo. */
export const PAGINA = `${CONTEINER} pt-8 pb-12 sm:pt-10 sm:pb-16`;
/** Depois de um PageHeader ou de uma faixa de capa (que já dão o espaço de cima). */
export const PAGINA_SEM_TOPO = `${CONTEINER} pb-12 sm:pb-16`;
```
O Tailwind 4 lê as classes de qualquer arquivo de `app/`, então as constantes funcionam (são texto literal).
Componente `app/components/layout/Pagina.tsx`:
`export function Pagina({ children, semTopo = false, className = "", as: Tag = "div" })` → `<Tag className={`${semTopo ? PAGINA_SEM_TOPO : PAGINA} ${className}`}>`.
`PageHeader` passa a usar `CONTEINER` + `pt-8 pb-8 sm:pt-10` (o mesmo de hoje).

### Estrutura de Editar perfil

```
PageHeader  label "Sua conta" · título "Editar" destaque "perfil" · intro "Como as pessoas veem você e como sua conta funciona."
            children: link pílula "Ver meu perfil" (ExternalLink 16 px) → /u/<@> (só se tem @)
Pagina semTopo
  AbasPerfil  [UserRound Perfil] [KeyRound Conta] [ShieldCheck Privacidade]   (rotulo "Seções da conta")
  painel da aba (grid gap-6 lg:grid-cols-3)
```

**Aba Perfil — 1440 px** (conteúdo 1068 px; colunas de 704 + 24 + 340):
```
┌──────────────────────────── principal (lg:col-span-2) ────────────┐ ┌──── lateral (sticky) ────┐
│ Identidade   [Nome........] [@usuario.......✓ Disponível]          │ │ PRÉVIA AO VIVO           │
│              [Bio curta (2 linhas)......................] 120/300 │ │ ┌──capa 3:1───[📷 Capa]┐ │
├────────────────────────────────────────────────────────────────────┤ │ └──────────────────────┘ │
│ Sobre mim                         [Escrever|Prévia]                │ │ (foto)[📷]   Nv. 12      │
│ [B][I][S] | [H][❝][•][1.] | [🔗][—]                                │ │ Nome Sobrenome           │
│ ┌ textarea mono, 10 linhas ──────────────────────────────────────┐ │ │ @usuario                 │
│ └────────────────────────────────────────────────────────────────┘ │ │ Bio em até 3 linhas...   │
│ Aceita Markdown · Ctrl+B, Ctrl+I, Ctrl+K              1.204/3.000  │ │ 🎂 12 de março  📍 Recife│
├────────────────────────────────────────────────────────────────────┤ │ ◎ ◎ ◎ (redes)            │
│ Detalhes  [Aniversário dd/mm/aaaa] [Gênero ▾] [Localização......]  │ │ Remover foto · capa      │
│           (o) Mostrar dia e mês no perfil                          │ │ Ver perfil completo →    │
├────────────────────────────────────────────────────────────────────┤ └──────────────────────────┘
│ Top animes (I1)   1 [pôster] Frieren        [↑][↓][×]              │
│                   2 ...                     [+ Adicionar anime 🔍] │
├────────────────────────────────────────────────────────────────────┤
│ Redes e links (I2)  [Instagram ▾][@fulano......][×]  [+ Adicionar] │
├────────────────────────────────────────────────────────────────────┤
│ Vitrine (I3)  [fig][fig][fig][fig][fig][fig]   Escolher no álbum → │
└────────────────────────────────────────────────────────────────────┘
[ barra: "Alterações não salvas"        Descartar   [Salvar] ]  ← sticky bottom-4 quando há mudança
```
**1100 px** (conteúdo 916 px; colunas de 602 + 24 + 290): mesmo desenho; Detalhes em `sm:grid-cols-2` (aniversário e
gênero na 1ª linha, localização na 2ª) para os campos não ficarem apertados; capa da prévia 290 × 97.
**390 px** (conteúdo 358 px; uma coluna): PageHeader → abas (rolam na horizontal) → **prévia** (com os botões de foto e
capa) → Identidade (campos um abaixo do outro) → Sobre mim (o seletor Escrever/Prévia fica na linha do título; a barra de
ferramentas rola na horizontal dentro do cartão) → Detalhes (um campo por linha) → ideias → barra de salvar grudada acima
da barra de baixo (`bottom-[calc(4.5rem+env(safe-area-inset-bottom))]`). Nenhuma rolagem lateral da página.

Ordem no HTML: a lateral vem **antes** da principal (celular) e no computador vai para a direita com `lg:order-2`
(lateral) / `lg:order-1 lg:col-span-2` (principal). Lateral: `lg:sticky lg:top-[calc(var(--altura-topo)+1.5rem)] lg:self-start`.

**Aba Conta:** mesma grade. Principal: E-mail → Senha → Aparelhos. Lateral: Resumo da conta → Formas de entrar.
**Aba Privacidade:** mesma grade. Principal: Cookies neste aparelho → E-mails de novidades → Seus dados (LGPD) →
[Visitas ao perfil, se aprovado] → [Usuários bloqueados, se o sistema abrir] → Excluir minha conta (último, borda
vermelha). Lateral: Documentos → Histórico de consentimentos.

### Componentes e estados

**`Secao`** (`app/components/conta/Secao.tsx`): `section` com `CARTAO p-4 sm:p-6 space-y-5`; cabeçalho `flex items-start
gap-3`: tile `grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand dark:text-glow` com ícone 16 px;
`h2` (título de cartão) + descrição; `aside` opcional à direita (botão pequeno ou contador); prop `perigo` troca a borda
para `border-brand/40`. Cada cartão tem `id` para âncora (ex.: `#sobre-mim`, `#excluir-conta`).

**`PreviaPerfil`** (`app/components/conta/PreviaPerfil.tsx`, cliente; recebe os valores do formulário por props):
- Rótulo `text-[0.7rem] font-bold uppercase tracking-[0.12em] text-ink-soft` "Prévia ao vivo" com `Eye` 14 px.
- Capa `relative aspect-[3/1] overflow-hidden rounded-xl` (sem capa: o fundo de `CabecalhoPerfil`, `bg-night` + radial);
  botão `absolute right-2 bottom-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/60 px-3 text-xs font-semibold
  text-white backdrop-blur hover:bg-black/75` com `Camera` 16 px "Trocar capa".
- Foto `size-20 rounded-full ring-4 ring-surface -mt-10 ml-3` (sem foto: inicial em `bg-brand`); botão redondo `absolute
  -right-1 -bottom-1 grid size-9 place-items-center rounded-full bg-gradient-brand text-white ring-4 ring-surface` com
  `Camera` 16 px e `aria-label="Trocar foto de perfil"`; selo "Nv. N" como no cabeçalho, menor (`text-[0.65rem]`).
- Nome `font-display text-lg font-bold [overflow-wrap:anywhere]` (+ pronomes em `text-ink-soft font-normal`, se I6),
  `@usuario` `text-sm text-ink-soft`, bio `line-clamp-3 text-sm whitespace-pre-line`, chips `inline-flex items-center
  gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs font-semibold` (`Cake` aniversário só se "Mostrar" ligado;
  `MapPin` local; gênero), ícones das redes `size-8 rounded-full border border-line` (I2).
- Pé: "Remover foto" e "Remover capa" (`text-[0.85rem] font-semibold text-ink-soft underline`, só quando existem) e
  "Ver perfil completo" (`text-link`).
- Estados: **enviando** (camada `bg-black/40` com `Loader2 animate-spin` sobre a imagem e botões desativados);
  **erro** (`text-[0.85rem] font-medium text-brand` abaixo, a imagem volta à anterior); **vazio** (inicial/radial e o texto
  "Seu nome aparece aqui" em `text-ink-soft` quando o nome está vazio). A lógica de envio é a de hoje (função `Foto` de
  `configuracoes.tsx`, movida para `app/components/conta/useEnviarFoto.ts`), com `accept="image/jpeg,image/png,image/webp"` e
  aviso no cliente para arquivo acima de 5 MB antes de enviar.

**`CampoUsername`** (I4): `TextField` com ícone `AtSign`; ao digitar (espera 400 ms) chama
`GET /configuracoes/username?u=` → `{ ok: true } | { ok: false, motivo }`; à direita do campo: `Loader2` (conferindo),
`Check` `text-ok` "Disponível", `X` `text-brand` com o motivo. Igual ao atual (sem checagem) quando é o próprio @. Se a troca
está bloqueada (30 dias), o campo fica `disabled` com a dica de hoje.

**Contador** (bio, Sobre mim): `120/300`; ≥ 90%: `text-warn font-semibold`; no limite: `text-brand`.

**`EditorMarkdown`** (`app/components/conta/EditorMarkdown.tsx`, controlado):
- Caixa `rounded-xl border border-line bg-surface focus-within:ring-2 focus-within:ring-link/40`.
- Linha do título (fora da caixa): `label` "Sobre mim" à esquerda; à direita o seletor `inline-flex rounded-lg border
  border-line p-0.5 text-xs font-semibold` com "Escrever" (`PenLine`) e "Prévia" (`Eye`), ativo `bg-brand text-brand-ink`,
  `aria-pressed`.
- Barra (só em "Escrever"): `flex items-center gap-0.5 overflow-x-auto border-b border-line px-1.5 py-1
  [scrollbar-width:none]`; botões `grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-sunken
  hover:text-ink focus-visible:outline` com `title` e `aria-label` (com o atalho): Negrito `Bold` (Ctrl+B), Itálico `Italic`
  (Ctrl+I), Tachado `Strikethrough` | Título `Heading2`, Citação `Quote`, Lista `List`, Lista numerada `ListOrdered` |
  Link `Link` (Ctrl+K), Divisor `Minus`. Separador `mx-1 h-5 w-px shrink-0 bg-line`. Sem botão de imagem (pergunta 3).
- `textarea` `min-h-[14rem] w-full resize-y bg-transparent px-3.5 py-3 font-mono text-[0.9rem] leading-relaxed
  focus:outline-none`, `rows={10}`, `maxLength={3000}`, placeholder "Conte sobre você, seus animes favoritos, o que curte…".
- Rodapé `flex items-center justify-between gap-3 border-t border-line px-3.5 py-2 text-xs text-ink-soft`: "Aceita
  Markdown · Ctrl+B negrito · Ctrl+I itálico · Ctrl+K link" (no celular só "Aceita Markdown") e o contador.
- Prévia: `div.prose-ap min-h-[14rem] px-4 py-3 text-[0.95rem]` com o HTML vindo de `POST /configuracoes/previa`
  (`useFetcher`, pedido só ao abrir a aba Prévia ou se o texto mudou desde a última prévia). Carregando: `Loader2` +
  "Montando a prévia…"; vazio: "Nada escrito ainda."; erro: "Não deu para montar a prévia. Tente de novo." + botão.
- Regras de formatação numa função pura `app/lib/perfil/markdown-barra.ts`:
  `aplicar(texto, inicio, fim, acao) → { texto, inicio, fim }`. Envolver (`**`, `_`, `~~`): sem seleção, insere o par e põe
  o cursor no meio; com seleção já envolvida, tira. Prefixo de linha (`## `, `> `, `- `, `1. `, `2. `...): vale para todas as
  linhas tocadas pela seleção; se todas já têm, tira. Link: com seleção `[sel](https://)` selecionando `https://`; sem,
  `[texto do link](https://)` selecionando "texto do link". Divisor: `\n\n---\n\n` no cursor. Depois de aplicar: foco de volta
  no `textarea` e seleção restaurada em `requestAnimationFrame`. Nada de `prompt()`.

**Detalhes:** Aniversário `input type="date"` (`min="1900-01-01"`, `max` = hoje), com `Interruptor` "Mostrar dia e mês no
perfil" logo abaixo (dica: "O ano nunca aparece."); Gênero `Select` com: Não informar, Feminino, Masculino, Não-binário,
Outro, Prefiro não dizer (valores `""`, `female`, `male`, `non_binary`, `other`, `prefer_not_say`, os do antigo);
Localização `TextField` (60, placeholder "Ex.: Recife, PE", dica "Cidade e estado. Não coloque endereço.").

**Top animes (I1):** lista `ol` de até 10 linhas `flex items-center gap-3 rounded-xl border border-line p-2`: número
(`font-display font-bold w-6 text-center`, 1 a 5 em `text-brand`), pôster `w-10 aspect-[3/4] rounded-md object-cover`,
título `truncate font-semibold`, botões `size-9` "Subir" (`ArrowUp`), "Descer" (`ArrowDown`), "Tirar" (`X`), todos com
`aria-label` com o nome. Abaixo: campo de busca com `Search` que usa `GET /api/sugestoes?q=` (só a parte `animes`; já
existe, público e com cache) e mostra até 4 resultados em lista (pôster + título + info) para adicionar. Cheio (10): o
campo some e aparece "Limite de 10. Tire um para adicionar outro." Vazio: "Você ainda não escolheu seus animes favoritos."

**Redes e links (I2):** até 5 linhas `grid grid-cols-[9rem_minmax(0,1fr)_auto] gap-2` (celular: `grid-cols-[minmax(0,1fr)_auto]`
com o seletor em cima): `Select` da rede + `TextField` do usuário (prefixo visual do domínio em `text-ink-soft`, ex.:
"instagram.com/") + botão `X`. "+ Adicionar rede" (`Plus`) some com 5. Catálogo em `app/lib/perfil/redes.ts` (id, nome,
modelo de URL, regex do usuário). Ícones: extrair os SVG de redes que já existem no `Footer.tsx` para
`app/components/IconesRedes.tsx` e usar nos dois lugares.

**Vitrine (I3):** só com o sistema Figurinhas visível; 6 miniaturas `aspect-[3/4] w-full rounded-lg border-2` com a cor da
raridade (`RARITY_STYLE`) em `grid grid-cols-6 gap-2` (celular `grid-cols-3`); vazio: "Fixe até 6 figurinhas no diálogo da
figurinha." Link "Escolher no álbum" → `/figurinhas`. Somente leitura aqui.

**Barra de salvar** (`app/components/conta/BarraSalvar.tsx`): `flex items-center gap-2 rounded-2xl border p-2.5 pl-4`;
sem mudança: `border-line bg-surface` com "Tudo salvo." `text-ink-soft` e "Salvar" desativado; com mudança: `sticky
bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-4 z-30 border-brand/40 bg-surface/95 shadow-card
backdrop-blur` com "Alterações não salvas" `font-semibold`, botão de texto "Descartar" e `BotaoMarca` "Salvar"
(`carregando` enquanto envia). Depois de salvar: "Salvo" com `Check` `text-ok` por 3 s (`role="status"`). Erro de campo:
o campo ganha `error` (o `Wrapper` já liga por `aria-describedby`), a página rola até ele e a barra mostra "Confira o campo
destacado.".

**`Interruptor`:** mover de `app/components/admin/ui.tsx` para `app/components/Interruptor.tsx` (o `ui.tsx` reexporta, nada
muda no painel) e usar nos cartões de Privacidade e no "Mostrar aniversário".

**Aba Conta**
- **E-mail:** o atual + botão "Trocar e-mail" que abre um formulário no próprio cartão (novo e-mail + senha atual). Enviado:
  aviso `ok` "Mandamos um link para <novo>. O e-mail só muda quando você confirmar (vale 30 min)." O endereço antigo recebe
  "Seu e-mail está sendo trocado. Se não foi você, troque a senha." Erros: "Esse e-mail já está em uso.", "Senha errada.",
  limite de 3 pedidos por hora.
- **Senha:** o de hoje + link "Esqueci a senha atual" + caixa "Sair dos outros aparelhos" (marcada).
- **Aparelhos:** lista `divide-y` com ícone (`Monitor`/`Smartphone` pelo user-agent), "Chrome no Windows", "Último uso há
  2 h" e selo `Pilula` "Este aparelho" no atual; botão "Sair" (`LogOut`) por linha (o atual não tem); no pé, "Sair dos outros
  aparelhos" (pílula com borda) e o "Sair de todos" de hoje como link de texto. Vazio impossível (há a sessão atual).
- **Lateral, Resumo:** "Membro desde", "Último acesso", "@usuario"; **Formas de entrar:** "Senha: definida" ou "Sem senha
  (crie pelo link)"; "Google: em breve" (`user_identities` só leitura: "vinculado em dd/mm/aaaa" quando houver).

**Aba Privacidade**
- **Cookies neste aparelho:** 3 blocos `grid grid-cols-3 gap-2` (Necessários "Sempre" com `Lock`; Estatística e Anúncios
  com `CheckCircle2 text-ok` "Ativos" ou `XCircle text-ink-soft` "Desativados"), lidos de `lerConsentimento()` só depois de
  montar e atualizados no evento `CONSENT_CHANGED_EVENT`; botão "Gerenciar" (o `CookiePrefsButton`). Antes de montar e sem
  escolha: "Nenhuma escolha feita neste aparelho ainda."
- **E-mails de novidades:** `Interruptor` "Aceito receber novidades, recompensas e eventos" + texto "Hoje não enviamos
  e-mails de novidades. Se um dia enviarmos, será só para quem aceitar aqui. Dá para desistir a qualquer momento."
  Grava `profiles.marketing_opt_in` e uma linha em `user_consents` (`marketing_email`, versão `TERMOS_VERSAO`).
- **Seus dados (LGPD):** "Baixar uma cópia dos meus dados" (JSON) com a lista do que vem dentro; `BotaoMarca` com
  `Download`; enquanto baixa, nada (é um link `download`).
- **Excluir minha conta** (`perigo`): texto curto + botão "Excluir conta…" (`Trash2`, pílula com borda `border-brand/50
  text-brand`). Diálogo (`<dialog>` nativo, como a busca do topo): consequências em lista com `XCircle` (perfil some na
  hora; dados pessoais apagados em 7 dias; AP Coins, Rubis, figurinhas e itens se perdem; registros exigidos por lei
  ficam pelo prazo legal), sugestão de baixar os dados antes, campo "Digite EXCLUIR", campo de senha, botões "Cancelar" e
  "Excluir conta" (`bg-brand`, desativado até a frase e a senha). Com pedido em andamento, o cartão vira aviso
  `border-warn` "Sua conta será excluída em 14/12. [Cancelar exclusão]".
- **Lateral, Documentos:** dois links-cartão `rounded-xl border border-line p-3 hover:border-brand/40`: "Termos de Uso" (aceitos
  em dd/mm/aaaa, versão) e "Política de Privacidade" (versão); link de texto "Política de Cookies".
- **Lateral, Histórico de consentimentos:** lista `divide-y` com `CheckCircle2`/`XCircle`, nome legível do propósito
  (mapa em `app/lib/legal.ts`; desconhecido mostra o código), "Concedido/Recusado · dd/mm/aaaa hh:mm", versão em `font-mono
  text-[10px]`; 6 por vez com "Ver mais"; vazio: "Nenhum registro ainda."
- **Visitas** (se pergunta 4 = sim) e **Bloqueados** (quando Feed/Mensagens abrir): desenho do antigo, com `Secao` e
  `Interruptor`; fora das fatias de agora.

### Acessibilidade

Um `h1` (do `PageHeader`); cada cartão com `h2`; abas com `role="tab"` (o `AbasPerfil` já faz setas); todo campo com
rótulo visível; botões só com ícone com `aria-label`; alvos de 44 px (`size-9` na barra do editor só porque ficam numa faixa
própria com folga; os demais `h-11`); "Salvo", "Link copiado", "Disponível" em `role="status"`; contraste AA com os tokens;
`motion-reduce` em toda transição; nenhuma rolagem lateral em 390 px.

### Reuso

`PageHeader` (`app/components/PageHeader.tsx`), `AbasPerfil` (ganha a prop `rotulo`), `CARTAO`, `BotaoMarca`, `Pilula`,
`Vazio` (`app/components/base.tsx`), `TextField`, `TextArea`, `Select`, `PasswordField`, `Notice` (`app/components/form.tsx`),
`Interruptor` (movido do painel), `CookiePrefsButton` (`layout/CookieConsent.tsx`), `lerConsentimento` e
`CONSENT_CHANGED_EVENT` (`app/analytics/`), `markdownToHtml` (`app/server/blog/markdown.server.ts`), `RARITY_STYLE` e `Img`
(`app/components/stickers.tsx`), `/api/sugestoes` (busca de anime), `useSistemas`/`useViewer` (`layout/UserMenu.tsx`),
`lerSistemas`/`sistemasDoAdmin` (`app/server/sistemas/sistemas.server.ts`), `isAdmin`/`temCookieAdmin`
(`app/server/admin/auth.server.ts`), `encerrarTodas` (`app/server/auth/sessao.server.ts`), envio de e-mail
(`app/server/auth/emails.server.ts`) e tokens (`app/server/auth/tokens.server.ts`).

## Cache e HTML igual para todos

- `/configuracoes` e tudo abaixo dela (`/configuracoes/foto`, `/dados`, `/previa`, `/username`) já são `no-store` + `noindex`
  pela regex do `server-app.js` (prefixo `configuracoes`). Não criar rota nova fora desse prefixo (exceto a da tarefa
  `tick`, que é interna).
- `/u/:username` continua **sem sessão**: os campos novos que ele mostra (Sobre mim em HTML, "12 de março", gênero, local,
  redes, pronomes) são públicos e iguais para todos. O loader **nunca** devolve `birthdate` com ano nem `marketing_opt_in`,
  e o teste `tests/perfil-sem-sessao.test.ts` continua passando. O HTML do Sobre mim é montado no servidor e passa por
  `sanitizeUserHtml`.
- Mudanças no perfil levam até ~3 min para aparecer a visitantes (cache de 60 s + 120 s); o dono vê na hora porque a
  prévia é local. Dizer isso na barra: depois de salvar, "Salvo. Pode levar até 3 minutos para aparecer para todos."
- Conta com exclusão pedida: o `/u/` passa a dar 404 (também em até ~3 min).
- `/salvos` entra na regex `no-store` (bug da fatia 0).

## Migrations

**032 — perfil** (`db/migrations/032_perfil_edicao.sql`, fatia 3):
```sql
-- 032: Editar perfil (docs/plano-editar-perfil.md). Aniversário visível (só dia e mês), pronomes e redes.
ALTER TABLE profiles
  ADD COLUMN show_birthday TINYINT(1) NOT NULL DEFAULT 0 AFTER birthdate,
  ADD COLUMN pronouns VARCHAR(30) NULL AFTER gender,
  ADD COLUMN links TEXT NULL AFTER location;          -- JSON como texto: [{"rede":"instagram","usuario":"fulano"}]
```
`links` como `TEXT` com JSON gravado por `JSON.stringify` (o banco já foi MariaDB; nada de `CAST(? AS JSON)`). Se o dono
recusar I6, tirar a linha `pronouns` antes de subir; se recusar I2, tirar `links`. I8 aprovado: acrescentar
`ADD COLUMN cover_sticker_id VARCHAR(191) NULL`.

**033 — conta** (`db/migrations/033_conta_email_exclusao.sql`, fatia 5):
```sql
-- 033: troca de e-mail por link e exclusão da conta com carência (docs/plano-editar-perfil.md).
ALTER TABLE auth_tokens ADD COLUMN payload VARCHAR(255) NULL AFTER kind;   -- kind 'email': o endereço novo
ALTER TABLE users
  ADD COLUMN deletion_requested_at DATETIME(3) NULL AFTER suspended_until,
  ADD COLUMN deletion_due_at DATETIME(3) NULL AFTER deletion_requested_at,
  ADD KEY users_deletion_due (deletion_due_at);
```

**035 — visitas** (era 034; a 034 virou os comentários) (só se a pergunta 4 for "sim"; fora das fatias de agora): `profile_visits (visitor_id, visited_id, day
DATE, last_at DATETIME(3), PRIMARY KEY (visitor_id, visited_id, day))` com FKs `ON DELETE CASCADE`. Bloqueios
(`user_blocks`) entram com o Social.

Cada migration roda no deploy; o Claude confere `schema_migrations` e o log do Coolify (permissão do dono de 2026-11-28).

## Arquivos afetados

**Novos:** `app/lib/layout.ts`, `app/components/layout/Pagina.tsx`, `app/lib/legal.ts` (`TERMOS_VERSAO`, nomes dos
propósitos), `app/lib/perfil/markdown-barra.ts`, `app/lib/perfil/redes.ts`, `app/lib/perfil/validar.ts` (limites e
normalização, puro), `app/components/Interruptor.tsx`, `app/components/IconesRedes.tsx`, `app/components/conta/`
(`Secao.tsx`, `PreviaPerfil.tsx`, `useEnviarFoto.ts`, `EditorMarkdown.tsx`, `CampoUsername.tsx`, `TopAnimes.tsx`,
`RedesLinks.tsx`, `BarraSalvar.tsx`, `AbaConta.tsx`, `AbaPrivacidade.tsx`), `app/routes/configuracoes-previa.ts`,
`app/routes/configuracoes-username.ts`, `app/routes/confirmar-email.tsx` (link do e-mail novo; `/configuracoes/email`),
`app/server/perfil/privacidade.server.ts` (consentimentos, exclusão, anonimização), `db/migrations/032_*.sql`, `033_*.sql`,
`tests/layout-conteiner.test.ts`, `tests/markdown-barra.test.ts`, `tests/perfil-validar.test.ts`, `tests/conta-db.test.ts`.

**Alterados:** `server-app.js` (regex com `salvos`), `app/routes.ts` (rotas novas, todas sob `configuracoes/`),
`app/routes/configuracoes.tsx`, `app/routes/configuracoes-dados.ts`, `app/routes/aceite.tsx` (usa `app/lib/legal.ts` e grava
consentimentos), `app/routes/unsubscribe.tsx`, `app/server/perfil/perfil.server.ts` (`meuPerfil`, `salvarPerfil`,
`perfilPublico`, `exportarDados`), `app/server/auth/entrar.server.ts` e `sessao.server.ts` (exclusão pendente; sessão atual),
`app/routes/api.cron.ts` (tarefa da exclusão no `tick`), `app/components/perfil/SecoesPerfil.tsx` (Sobre mim em HTML, chips,
redes), `CabecalhoPerfil.tsx` (pronomes, se I6), `AbasPerfil.tsx` (prop `rotulo`), `app/components/admin/ui.tsx`
(reexporta `Interruptor`), `app/components/layout/Footer.tsx` (ícones extraídos), `app/components/PageHeader.tsx` e todas as
páginas da tabela de contêineres, `app/content/paginas/legal-privacidade.md` (link `/perfil` → `/configuracoes?aba=privacidade`).
Docs: `docs/README.md`, `docs/decisoes.md`, `docs/design.md` (seção "Contêiner" e "Editar perfil"), `docs/banco-de-dados.md`.

## Passos

Cada fatia = um commit: `npm run typecheck`, testes (Vitest a partir de `C:\` maiúsculo), `npm run build`, commit e push.
Conferir o deploy no Coolify e a tela no ar em 390, 1100 e 1440 px, claro e escuro.

### Fatia 0 — correções seguras (P)
1. `server-app.js` linha 54: acrescentar `salvos` à lista da regex `no-store`. Conferir com `curl -sI .../salvos` → `no-store`.
2. Criar `app/lib/legal.ts` com `TERMOS_VERSAO = "2026-12"` e `PROPOSITOS: Record<string, string>` (`termos` "Termos de Uso",
   `privacidade` "Política de Privacidade", `marketing_email` "E-mails de novidades", e os que existirem no banco: rodar
   `SELECT purpose, COUNT(*) FROM user_consents GROUP BY purpose` na produção e mapear cada um). `aceite.tsx` passa a importar
   daqui (manter o `export` antigo reexportando, se algo importar de `routes/aceite`).
3. `/aceite`: no mesmo `exec` de hoje, gravar também duas linhas em `user_consents` (`termos` e `privacidade`, `granted = 1`,
   versão `TERMOS_VERSAO`, `id` = `randomUUID()`), numa transação.
4. `legal-privacidade.md`: trocar o link `(/perfil)` por `(/configuracoes?aba=privacidade)` e o texto "aba Perfil → Privacidade"
   por "Editar perfil → Privacidade" (sem mudar versão: só endereço).
5. Commit "conta: salvos sem cache, consentimentos no aceite".

### Fatia 1 — contêiner único (M)
6. Criar `app/lib/layout.ts` e `app/components/layout/Pagina.tsx` (desenho acima). `PageHeader` usa `CONTEINER`.
7. Trocar o contêiner de cada página da tabela "Contêineres" (uma por uma, sem mudar o que há dentro): rotas com
   `max-w-[1328px]` passam a usar as constantes (sem mudança visível); home, perfil público, salvos, notificações,
   check-in, Meu blog, editor do blog, descadastro e quiz ganham o padrão. Na home, só se a pergunta 2 não disser o
   contrário. Em Notificações e Salvos, a lista passa a ocupar a largura (sem coluna central).
8. Perfil público: trocar `mx-auto max-w-[1100px] px-4 pt-4 pb-12 sm:pt-6` por `PAGINA` (nada mais muda).
9. `tests/layout-conteiner.test.ts`: lê todos os arquivos de `app/routes/` (menos `admin/`) e de `app/components/` (menos
   `admin/`, `layout/Pagina.tsx` e `app/lib/layout.ts`) e falha se encontrar `max-w-[1328px]`, `max-w-[1100px]`,
   `max-w-[1180px]`, `max-w-[900px]` ou `max-w-[720px]` junto de `mx-auto` na mesma `className` (exceção explícita: a coluna
   de texto do `EditorBlog`, com comentário).
10. Conferir em 390/1100/1440: margens iguais ao News em todas as páginas trocadas; nenhuma rolagem lateral. Commit
    "layout: contêiner único das páginas".

### Fatia 2 — casca nova de Editar perfil, sem campos novos (M)
11. Mover `Interruptor` para `app/components/Interruptor.tsx` (reexportar em `admin/ui.tsx`); `AbasPerfil` ganha
    `rotulo = "Seções do perfil"`.
12. Loader de `configuracoes.tsx`: devolve também `sistemas: SistemaId[]` (os de `lerSistemas()` com `todos`, mais os de
    `sistemasDoAdmin()` se `temCookieAdmin(request) && await isAdmin(request)`) e `nivel`/`desde` para a prévia.
    `meta` com o título por aba ("Editar perfil", "Conta", "Privacidade" | Anime Profile), sempre `noindex`.
13. Montar a casca: `PageHeader` + `Pagina semTopo` + `AbasPerfil` (Perfil `UserRound`, Conta `KeyRound`, Privacidade
    `ShieldCheck`, `?aba=` com `replace`) + grade `grid gap-6 lg:grid-cols-3`.
14. Aba Perfil: `PreviaPerfil` (com `useEnviarFoto`, lógica da função `Foto` de hoje) + cartão Identidade (Nome, @, Bio com
    contador) num formulário controlado + `BarraSalvar`. A prévia atualiza enquanto digita.
15. Abas Conta e Privacidade: mover os cartões atuais para `AbaConta`/`AbaPrivacidade` dentro da grade nova, com `Secao`
    (sem itens novos ainda). Commit "editar perfil: casca em duas colunas e prévia ao vivo".

### Fatia 3 — migration 032, Detalhes e Sobre mim (M)
16. `032_perfil_edicao.sql` (ajustada às respostas I2/I6/I8).
17. `app/lib/perfil/validar.ts` (puro): nome ≤ 40, bio ≤ 300, sobre ≤ 3000, local ≤ 60 (sem quebra de linha), pronomes ≤ 30,
    gênero na lista, aniversário entre 1900-01-01 e hoje e idade ≥ 13 anos (a idade mínima dos Termos; conferir em
    `app/content/paginas/legal-termos.md` e usar o número de lá), redes no catálogo e usuário na regex da rede.
    `tests/perfil-validar.test.ts`.
18. `meuPerfil` lê `personal_bio`, `birthdate` (como `aaaa-mm-dd`), `show_birthday`, `gender`, `pronouns`, `location`, `links`;
    `salvarPerfil` recebe tudo, valida com `validar.ts` e grava num só `UPDATE` (o `INSERT ... ON DUPLICATE KEY` de hoje
    ganha as colunas). Campos de sistema fechado (decisão 5) não são lidos do formulário.
19. `app/lib/perfil/markdown-barra.ts` + `tests/markdown-barra.test.ts` (envolver, tirar, prefixo em várias linhas, link com e
    sem seleção, divisor, seleção devolvida certa).
20. `EditorMarkdown` + rota `POST /configuracoes/previa` (`exigirUsuario`, `sameOrigin`, corpo ≤ 3000, responde
    `{ html }` com `markdownToHtml`, `no-store`).
21. Cartão Detalhes (aniversário + "Mostrar dia e mês", gênero, localização, pronomes se I6).
22. Perfil público: `perfilPublico` devolve `sobreHtml` (`markdownToHtml(personal_bio)`), `aniversario` (`"12 de março"` só se
    `show_birthday`; nunca a data), `genero` (rótulo, só se público pela decisão 7), `pronomes`. `SobreMim` passa a desenhar
    `sobreHtml` em `div.prose-ap` (imagens `max-h-[420px] rounded-xl`), sem o recorte de "primeira imagem como faixa"; chips
    novos com `Cake` e o gênero. Rodar `tests/perfil-sem-sessao.test.ts`. Commit "editar perfil: sobre mim em markdown e detalhes".

### Fatia 4 — ideias aprovadas (M; só as que o dono aprovar; sem resposta: I1 a I5)
23. I4: rota `GET /configuracoes/username?u=` (`exigirUsuario`; reusa `motivoUsernameInvalido` e a consulta de @ em uso de
    `salvarPerfil`; limite de 30 consultas por minuto por conta em memória) + `CampoUsername`.
24. I5: `useBlocker` quando há mudança (diálogo nativo "Sair sem salvar?") e `beforeunload`.
25. I2: `redes.ts`, `IconesRedes.tsx` (extraídos do `Footer`), `RedesLinks.tsx`; `salvarPerfil` grava `links`; perfil
    público mostra os ícones abaixo da bio no `CabecalhoPerfil` (`a` com `rel="nofollow ugc noopener"` e `target="_blank"`,
    `aria-label` "Instagram de @fulano").
26. I1: `TopAnimes.tsx`; `salvarPerfil` recebe `animes` (ids em ordem, máx. 10), confere cada id na tabela de animes local
    (título e capa vêm do banco, nunca do navegador) e regrava `anime_favorites` da pessoa numa transação
    (`pinned_position` 1..n). O perfil já lê a ordem.
27. I3: cartão Vitrine (dados de `user_stickers` com `favorite = 1`, até 6), só com Figurinhas visível.
    Commit "editar perfil: top animes, redes, vitrine e @ disponível".

### Fatia 5 — aba Conta (M) + migration 033
28. `033_conta_email_exclusao.sql`.
29. Aparelhos: `listarSessoes(userId, idAtual)` (12 primeiros caracteres do id como chave, user-agent resumido por uma função
    pura `resumoAparelho(ua)` com teste), `sairDaSessao(userId, chave)`, `sairDosOutros(userId, idAtual)`; o id da sessão
    atual vem do cookie `ap_session` (função nova em `sessao.server.ts`).
30. Senha: link "Esqueci a senha atual" e a caixa "Sair dos outros aparelhos" (padrão marcada).
31. Trocar e-mail: `pedirTrocaEmail(userId, novo, senha)` (confere senha, e-mail livre, 3 por hora), token `kind = 'email'`
    com `payload` = novo e-mail, 30 min; e-mail ao endereço novo com o link `/configuracoes/email?token=` e aviso ao antigo
    (mesmo envio do Zoho, `email_log` com `kind` `email_troca`); a rota confirma (uso único, e-mail ainda livre), troca
    `users.email`, encerra as outras sessões e mostra "E-mail trocado".
32. Lateral: Resumo e Formas de entrar. `tests/conta-db.test.ts` (banco de verdade, como `tests/auth-db.test.ts`): sair de
    uma sessão não derruba a atual; token de e-mail usado duas vezes falha; e-mail já em uso falha.
    Commit "conta: aparelhos, trocar e-mail e resumo".

### Fatia 6 — Privacidade sem exclusão (M)
33. Cookies neste aparelho (cliente; ver Componentes).
34. E-mails de novidades: `intent = "marketing"` grava `marketing_opt_in` e a linha de consentimento na mesma transação.
    `/unsubscribe`: além do inbox, marcar o token como usado em `email_unsubscribe_tokens`, pôr `marketing_opt_in = 0` na conta
    desse e-mail e gravar o consentimento recusado (se a conta existir).
35. Documentos e Histórico (`user_consents` da pessoa, mais novo primeiro).
36. Exportação completa em `exportarDados`: somar consentimentos, sessões (sem `ip_hash`), animes favoritos, salvos
    (`post_bookmarks`, `blog_post_bookmarks`), quem segue e é seguido (só @), comentários, check-ins, extrato da carteira,
    notificações, quarto/avatar (sem o JSON 3D grande: só nomes e datas) e `links`; um campo `leia_me` explicando as seções.
    Conferir que nenhuma senha, token ou `ip_hash` vai junto. Commit "privacidade: cookies, e-mails, documentos e dados".

### Fatia 7 — Excluir minha conta (G)
37. `privacidade.server.ts`: `pedirExclusao(userId, senha, frase)` (frase "EXCLUIR", senha certa) → `deletion_requested_at =
    agora`, `deletion_due_at = agora + 7 dias`, encerra todas as sessões, grava consentimento `exclusao_pedida`, manda
    e-mail "Recebemos seu pedido; para desistir, entre na conta até dd/mm". `cancelarExclusao(userId)` zera as duas colunas.
38. `perfilPublico` devolve `null` com `deletion_requested_at` preenchido; o login (`entrar.server.ts`) continua aceitando a
    conta e devolve `exclusaoPendente`, e o `/login` leva a `/configuracoes?aba=privacidade#excluir-conta`, onde o cartão
    mostra "Sua conta será excluída em dd/mm · Cancelar exclusão".
39. `anonimizarConta(userId)` numa transação (lista fechada, revisar com o dono pela pergunta 6): `profiles` (nome "Conta
    excluída", @ nulo, bio, sobre, foto, capa, aniversário, gênero, pronomes, local, links, `marketing_opt_in = 0`),
    `users` (`email = excluido-<id>@invalid.local`, `password_hash` nulo, `status = 'excluido'`), apagar `user_identities`,
    `sessions`, `auth_tokens`, `user_follows`, `anime_favorites`, `post_bookmarks`, `blog_post_bookmarks`, `notifications`,
    `user_push_tokens`, `user_taste_prefs`, avatar e quarto; posts do blog e comentários conforme a pergunta 6; manter
    `wallet_ledger`, compras e `user_consents` (obrigação legal), sem dados pessoais. Arquivos de foto/capa: apagar de
    `/media/perfil` se nenhum outro perfil usar a mesma URL. Registrar em `admin_log` (`action = 'exclusao'`, sem dados pessoais).
40. Tarefa no `tick` (`api.cron.ts`): `SELECT id FROM users WHERE deletion_due_at <= UTC_TIMESTAMP(3) AND status <> 'excluido'
    LIMIT 20` → `anonimizarConta` uma a uma, com `console.error` curto em falha.
41. Testes em `tests/conta-db.test.ts`: frase errada recusa; pedido derruba sessões e esconde o perfil; cancelar volta tudo;
    a tarefa só anonimiza vencidas; depois dela não sobra e-mail, nome, foto nem @; ledger continua com a soma igual.
    Commit "privacidade: excluir minha conta com 7 dias para desistir".

### Fatia 8 — docs (P)
42. `docs/design.md`: seções "Contêiner das páginas" (as 3 constantes e as exceções) e "Editar perfil".
43. `docs/README.md` (status, Próximos passos, Pendências suas), `docs/decisoes.md` (o que o dono escolheu),
    `docs/banco-de-dados.md` (032 e 033).

## Riscos e cuidados

- **Cache:** nada de sessão no loader de `/u/:username`; nenhuma rota nova fora de `/configuracoes/` ou `/api/`. Conferir
  `curl -sI` em `/u/<@>` (público) e em `/configuracoes/previa` (`no-store`).
- **XSS:** o Markdown só vira HTML no servidor (`markdownToHtml` + `sanitizeUserHtml`); o navegador nunca monta HTML a partir
  do texto. Links das redes são montados pelo site a partir do usuário (regex), nunca URL livre.
- **Privacidade:** o tipo `PerfilPublico` não ganha `birthdate`, e-mail, `marketing_opt_in` nem `show_birthday` cru; só o
  texto "12 de março" quando autorizado.
- **Hidratação:** a lista `sistemas` vem do loader de `/configuracoes` (servidor), não do `useSistemas` (evita campo que aparece
  depois de carregar). A aba Cookies lê o `localStorage` só em `useEffect`.
- **React Router:** loaders usam `routePath`/`.data` como no resto; `npm run build` antes de cada push; rotas novas de
  `configuracoes/...` declaradas antes de qualquer coringa.
- **Contêiner:** trocar classe por classe sem mexer no miolo; a home muda 16 px de margem no computador (pergunta 2). Conferir
  o News (aprovado) depois da fatia 1: não pode mudar.
- **Formulário grande:** um `Form` só, com campos controlados; `name` em todos (o `FormData` vai inteiro); `animes` e `links`
  em `input type="hidden"` com JSON.
- **Exclusão:** é irreversível depois dos 7 dias; testar só com conta de teste no banco do teste; nunca rodar
  `anonimizarConta` na conta do dono. O e-mail de aviso é obrigatório (sem SMTP, o pedido não é aceito e mostra erro).
- **E-mail novo:** confirmar no endereço novo **antes** de trocar (evita sequestro); avisar o antigo.
- **Migrations:** MariaDB/MySQL sem `CAST(? AS JSON)`; `ALTER` com `AFTER` funciona nos dois.
- **Testes no Windows:** Vitest a partir de `C:\` maiúsculo; nada de e-mail real em testes e docs (repo público).

## Como verificar

- `npm run typecheck`, `npx vitest run` (de `C:\`), `npm run build` em cada fatia.
- `curl -sI https://animeprofile.com.br/salvos` → `no-store`; `curl -sI https://animeprofile.com.br/u/<@>` → cache público, sem
  `Set-Cookie`; `curl -s https://animeprofile.com.br/u/<@> | findstr /i "birthdate marketing"` → nada.
- Produção: `schema_migrations` com 032 e 033; `SHOW COLUMNS FROM profiles LIKE 'show_birthday'`.
- **Critério de pronto visual** (claro e escuro):
  - **1440 px:** em Meu Perfil, Editar perfil, Salvos, Notificações e uma lista do News, a borda esquerda do conteúdo fica no
    mesmo lugar (56 px depois da lateral) e o espaço do topo até o título é o mesmo; Editar perfil com principal ≈ 704 px e
    lateral ≈ 340 px que acompanha a rolagem.
  - **1100 px:** mesmas margens (56 px); duas colunas (≈ 602 + 290); Detalhes em 2 colunas.
  - **390 px:** uma coluna; prévia com foto e capa logo depois das abas; barra de ferramentas do Sobre mim rola dentro do
    cartão; barra de salvar acima da barra de baixo; nenhuma rolagem lateral (conferir com print).
- Fluxo: trocar nome e bio → a prévia muda na hora → "Salvar" → recarregar mantém; escrever Sobre mim com negrito, lista e
  link pela barra e por Ctrl+B/I/K → "Prévia" igual ao perfil público; aniversário com "Mostrar" desligado não aparece no
  perfil; ligado aparece sem o ano; com Figurinhas desligado em `/admin/sistemas`, o cartão Vitrine some.
- Conta: duas sessões (dois navegadores) → "Sair" de uma não derruba a outra; trocar e-mail só muda depois do link.
- Privacidade: mudar cookies pelo "Gerenciar" atualiza o cartão sem recarregar; ligar e-mails de novidades cria linha no
  Histórico; baixar dados traz as seções novas; pedir exclusão com uma conta de teste → perfil 404, login mostra "Cancelar
  exclusão"; cancelar volta tudo.

## Perguntas em aberto (sem resposta, vale a recomendada)

1. **Ideias da aba Perfil:** quais entram? **Recomendado: I1 a I5** (Top animes, Redes, Vitrine, @ disponível, aviso de
   alterações). Neutras (pronomes, recorte de foto, figurinha da capa) ficam de fora se não disser nada.
2. **Home no contêiner padrão** (margem de 56 px no computador, como o resto, e largura máxima de 1328 px) ou continuar com
   as margens do antigo (40 px, largura total)? **Recomendado: padrão**, para todas as páginas ficarem iguais como você pediu.
3. **Imagens no Sobre mim:** hoje alguns "Sobre mim" importados têm imagem. **Recomendado:** continuar mostrando as que existem
   (só `https`), mas **sem** botão de imagem na barra (evita imagem imprópria e links quebrados). Alternativa: botão de imagem
   por link.
4. **Visitas ao perfil** ("Visitantes recentes" na faixa do dono + "Esconder minhas visitas", recíproco como no antigo;
   migration 034). **Recomendado: depois** (fatia própria, quando o login estiver em "Todos"); até lá o cartão não aparece.
5. **Usuários bloqueados:** **recomendado: junto com o Social** (Feed/Mensagens), porque bloquear hoje não teria efeito; o
   cartão aparece sozinho quando um desses sistemas abrir.
6. **Exclusão da conta:** **recomendado: 7 dias para desistir** (entrando na conta) e depois anonimizar; posts do blog
   **apagados** e comentários **mantidos como "Conta excluída"** (não quebra conversas). Alternativas: exclusão na hora (como
   no antigo) e/ou apagar também os comentários.
7. **Nome da tela:** **recomendado:** título "Editar perfil" com as abas Perfil, Conta e Privacidade (o item do menu
   "Privacidade e dados" continua abrindo direto a aba Privacidade).
