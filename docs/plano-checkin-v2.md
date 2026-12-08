# Plano: check-in v2 (congelado até o 1º resgate, tela nova e motivo para voltar)

Plano temporário, criado em 2026-12-08 pelo planejador a pedido do dono. Executar fatia por fatia, um commit por fatia
(typecheck, testes dos arquivos tocados rodando de `C:\` maiúsculo, `npm run build` antes do push).

## Objetivo

Refazer `/check-in` para que (1) a sequência só comece a valer no primeiro resgate da pessoa no site novo, sem aviso falso de
"dias fora" para conta nova ou importada; (2) a tela tenha **um** foco, o cartão "Hoje", e fique confortável no celular, no
claro e no escuro; (3) cada resgate mostre **para onde ele leva** (pacote de figurinha, próximo nível, bônus do ciclo,
o prêmio de amanhã e quantas pessoas já resgataram hoje).

## Contexto

### O que existe hoje

- Regras puras em `app/lib/economia/regras.ts` (`calcularSequencia`, `sequenciaVisivel`, `marcoDoDia`, baú); servidor em
  `app/server/economia/checkin.server.ts` (`estadoCheckin`, `fazerCheckin`, `comprarSave`); rota `app/routes/check-in.tsx`;
  tela `app/components/economia/CheckinTela.tsx` (376 linhas, um arquivo só).
- A tela tem 6 blocos de peso parecido: cabeçalho com parágrafo longo, "Seu progresso" (4 números + barra + parágrafo), cartão
  "Hoje", calendário de 30 peças com AP e XP em cada uma, "Ganhe ainda mais XP hoje" + "Amanhã você ganha" e "Como funciona".

### Pedido 1: "congelado até a primeira entrada". Como o código trata hoje

| Caso | O que as regras fazem hoje | Está certo? |
|---|---|---|
| **Conta nova** (`wallets` sem linha ou `last_check_in = NULL`) | `calcularSequencia` devolve `nova = 1`, `faltou = 0`, nenhum save gasto; `sequenciaVisivel` = 0. Nada corre antes do 1º resgate. | **Regra certa.** Falta só a tela: hoje mostra "Hoje · Dia 1" como se fosse um dia qualquer, com cadeados em 29 peças e "Sequência atual 0 dias / Maior sequência 0 dias". |
| **Conta importada** (`last_check_in ≤ checkin.corte_importacao` = 2026-11-16) | `ultimo <= corte` → `nova = seq + 1`, sem gastar save e sem perder, **não importa quantos dias passaram**; `sequenciaVisivel` mostra a sequência antiga. Ou seja: a sequência já fica congelada até o 1º resgate. | **Regra certa, com um bug de tela:** `calcularSequencia` devolve `faltou` = dias desde o último check-in (ex.: 22) mesmo quando `ultimo <= corte`. `estadoCheckin` repassa isso e o cartão Hoje mostra **"Você ficou 22 dias fora. Ao resgatar, 0 saves serão usados e a sequência continua."** (texto falso e assustador). |
| Importada que **já tinha quebrado** a sequência antes do dump (ex.: último check-in em setembro, 40 dias) | O corte "ressuscita" a sequência: continua em 41. | Generoso. É decisão do dono (pergunta 2). |
| Depois do 1º resgate no site novo | `last_check_in` = dia de hoje (> corte): regras normais (saves, perda). | Certo. |

**Conclusão:** o "congelamento" já funciona nas regras; faltam (a) zerar `faltou` quando `ultimo <= corte`, (b) um
sinal `inicio` no estado (`"nova"`, `"guardada"` ou `null`) para a tela mostrar "Comece sua jornada" / "Bem-vindo de volta",
e (c) a decisão sobre quem já tinha quebrado antes do dump.

**Interpretação adotada (validar na pergunta 1):** "confirmar a primeira entrada" = **o primeiro clique em resgatar no site
novo**. É o que o código já usa como gatilho e não precisa de migration. A alternativa "primeiro login" exigiria gravar a data
do primeiro login e faria a conta importada começar a perder dias sem ter visto a tela de check-in.

### Pedido 3: falta de finalidade. Achados

- **Promessa falsa na tela:** o bloco "Ganhe ainda mais XP hoje" manda ler notícias e fazer quiz, mas **nada credita XP por
  notícia ou quiz** (só check-in, pacotes, álbum completo e níveis chamam `ctx.creditar`). Sai na tela nova.
- O que o AP Coins compra de verdade hoje: **pacote de figurinha** (`pacote.ap1` = 300 AP; o dia 1 dá 60, o dia 12 dá 170).
  Quem nunca abriu pacote tem **o primeiro pacote de 10 grátis** (`primeiroGratisDisponivel`). Isso é o gancho mais concreto.
- O XP sobe o nível, e cada nível paga um prêmio real de `level_rewards` (AP Coins, save no 10, moldura no 20, cor de nome
  no 25, emblema no 30). A tela não mostra isso.
- O baú já existe, mas aparece só como uma pílula de texto depois do resgate.
- Sistemas que podem estar fechados (`useSistemas`): Figurinhas, Loja (Rubis), Premium, Missões, Ranking. A tela nova só
  mostra o que estiver aberto.

## Arquivos afetados

**Alterados**
- `app/lib/economia/regras.ts`: `calcularSequencia` (faltou = 0 com `ultimo <= corte`), novas `inicioJornada`, `proximoMarco`,
  `savesParaSalvar`.
- `app/server/economia/checkin.server.ts`: `EstadoCheckin` e `ResultadoCheckin` com campos novos; `previaCheckin()` para quem
  não tem sessão; `resgatesHoje()` com cache.
- `app/routes/check-in.tsx`: loader sem sessão devolve a prévia.
- `app/components/economia/CheckinTela.tsx`: vira só o orquestrador (cabeçalho + grade + seções).
- `app/components/perfil/FaixaDono.tsx`: texto do botão quando a sequência é 0.
- `app/app.css`: 4 animações novas (`ap-subir`, `ap-bau-tremer`, `ap-bau-tampa`, `ap-moeda`).
- `tests/economia-regras.test.ts`, `tests/checkin-db.test.ts`.
- Docs: `docs/design.md` (seção "Economia na tela"), `docs/README.md`, `docs/decisoes.md`.

**Novos** (pasta `app/components/economia/checkin/`)
- `HeroHoje.tsx`: o cartão herói com todos os estados.
- `RumoA.tsx`: os objetivos (pacote, nível, bônus do ciclo).
- `CicloCalendario.tsx`: calendário leve de 30 dias com detalhe do dia tocado.
- `ComoFunciona.tsx`: regras recolhidas e chances do baú (sai de dentro do `CheckinTela`).
- `Bau.tsx`: baú em SVG com a animação de abrir.
- `BarraMeta.tsx`: barra de progresso de 2 tons (saldo atual + o que o resgate de hoje soma).
- `useContagem.ts`: número que conta de 0 até o valor (respeita "reduzir movimento").

**Sem migration** nas fatias 1 a 6. Só as ideias "depois" (fim do documento) pedem a 035.

## Passos

### Fatia 1 — Congelamento correto nas regras (P)

1. `regras.ts`, `calcularSequencia`: no `return`, `faltou` passa a ser `0` quando `e.ultimo && e.ultimo <= e.corte`
   (continua o cálculo atual nos outros casos). Nada mais muda na função.
2. `regras.ts`, nova função pura:
   ```ts
   /** "nova" = nunca resgatou; "guardada" = sequência importada, ainda sem resgate no site novo; null = já está jogando aqui. */
   export function inicioJornada(ultimo: string | null, corte: string): "nova" | "guardada" | null
   ```
   `!ultimo` → `"nova"`; `ultimo <= corte` → `"guardada"`; senão `null`.
3. `checkin.server.ts`, `EstadoCheckin`: novo campo `inicio: "nova" | "guardada" | null` (calculado com `inicioJornada`;
   se `jaFeito`, sempre `null`).
4. Testes (`tests/economia-regras.test.ts`): `calcularSequencia` com `ultimo = "2026-11-10"`, `hoje = "2026-12-10"`, corte
   `2026-11-16` → `{ nova: seq+1, faltou: 0, savesUsados: 0, perdeu: false }`; `inicioJornada(null, …)` = `"nova"`;
   `("2026-11-16", "2026-11-16")` = `"guardada"`; `("2026-12-07", "2026-11-16")` = `null`.
   (`tests/checkin-db.test.ts`): conta com `streak_days: 20, last_check_in: "2026-11-10"` → `estadoCheckin` com `faltou: 0`,
   `inicio: "guardada"`, `sequencia: 20`, `diaCiclo: 21`, `saves.perderia: false`; conta nova → `inicio: "nova"`,
   `sequencia: 0`, `faltou: 0`, `diaCiclo: 1`.
   *Pronto:* testes passam; em produção, uma conta importada deixa de ver "Você ficou N dias fora".

### Fatia 2 — Dados da finalidade no servidor (M)

5. `regras.ts`, `proximoMarco(diaCiclo, seq, premium, cfg, jaFeito)` → `{ dia: number; faltam: number; coins: number; save: boolean; ano: boolean }`:
   o próximo dia **depois** do de hoje (se `jaFeito`) ou a partir do de hoje (se não) entre: 7/14/21 **só se Premium** (save),
   30 (`checkin.marco30_coins`) e, se `seq` chegar a 365 antes do próximo 30, o 365 (`marco365_coins`, `ano: true`).
   `faltam` = dias de resgate até lá contando o de hoje se ainda não foi feito (hoje é o marco → `faltam: 0`).
6. `regras.ts`, `savesParaSalvar(faltou, tem, max)` → quantos saves faltam comprar para cobrir a falta (`faltou - tem`), ou
   `null` se nem com o máximo do plano dá (`faltou > max`).
7. `checkin.server.ts`, `EstadoCheckin` ganha (todos calculados em `estadoCheckin`, só leitura):
   - `amanha: { diaCiclo: number; coins: number; xp: number }`: o prêmio do próximo dia lógico assumindo que a pessoa resgate
     hoje (`diaDoCiclo(seqDeHoje + 1)`, coins × multiplicador);
   - `metas.pacote: { alvo: number; gratis: boolean }` (`alvo` = `cfg["pacote.ap1"]`; `gratis` = `primeiroGratisDisponivel(userId)`,
     importar de `~/server/stickers/pacotes.server`);
   - `metas.nivel: { nivel: number; proximo: number; xpFalta: number; xpNoNivel: number; xpDoNivel: number; premio: { coins: number; rubis: number; saves: number; moldura: boolean; corNome: boolean; emblema: boolean } | null }`
     (nível de `levelForXp(xp)`, faixa de `progressoNivel`, prêmio de `SELECT coins, rubis, streak_saves, grant_frame_id, grant_name_color_id, grant_nick_emblem_id FROM level_rewards WHERE level = ?`
     com `nivel + 1`; sem linha = `null`);
   - `metas.marco` = `proximoMarco(...)`;
   - `saves.salvavel: number | null` = `savesParaSalvar(...)` quando `perderia`, senão `null`;
   - `hojeBau: { nivel: NivelBau; coins: number; xp: number } | null`: quando `jaFeito`, ler `chest_tier, chest_coins, chest_xp`
     de `check_ins WHERE user_id = ? AND check_in_date = ?`;
   - `resgatesHoje: number` (passo 8).
8. `checkin.server.ts`, `resgatesHoje(hoje)`: `SELECT COUNT(*) FROM check_ins WHERE check_in_date = ?`, com cache em memória
   de 60 s por dia lógico (mesmo padrão de `lerConfig`). Sem nomes, só o número.
9. `ResultadoCheckin` ganha `ordem: number`: dentro da transação, depois do `INSERT` em `check_ins`, o `COUNT(*)` do dia
   (inclui a própria linha). Ao resgatar, limpar o cache do passo 8.
10. `checkin.server.ts`, `previaCheckin()` (sem conta): `{ ciclo, viradaHora, marco30: cfg["checkin.marco30_coins"], bau: tabelaBau(cfg), resgatesHoje }`.
    `app/routes/check-in.tsx`: o loader sem sessão devolve `{ sessao: false, previa: await previaCheckin() }` (a página já é
    `no-store` e `noindex`).
11. Testes de banco: `amanha` do dia 29 é o dia 30; `metas.marco` para não-Premium no dia 12 = `{ dia: 30, faltam: 19 }` (não
    feito) e Premium = dia 14; `hojeBau` preenchido depois do resgate; `ordem` = 1 e depois 2 com duas contas no mesmo dia;
    `saves.salvavel` = 1 para quem faltou 2, tem 1 e o máximo é 2 (Prata), `null` sem plano (máximo 1).
    *Pronto:* tipos passam, testes passam, a tela atual continua funcionando (só campos novos).

### Fatia 3 — Peças visuais e animações (M)

12. `app/app.css`, depois do `@keyframes ap-pop`, acrescentar (o bloco global `prefers-reduced-motion` já zera a duração; nas
    classes usar também `motion-reduce:animate-none`):
    - `ap-subir`: de `opacity:0; transform:translateY(8px)` para `opacity:1; transform:none` (usar 320 ms `ease-out` `both`);
    - `ap-bau-tremer`: 0% e 100% `rotate(0)`, 20% `rotate(-7deg)`, 40% `rotate(7deg)`, 60% `rotate(-4deg)`, 80% `rotate(4deg)` (500 ms);
    - `ap-bau-tampa`: de `rotate(0)` para `rotate(-32deg) translateY(-3px)` (280 ms `cubic-bezier(.2,.9,.3,1.3)` `forwards`);
    - `ap-moeda`: de `opacity:1; transform:translate(0,0) scale(1)` para `opacity:0; transform:translate(var(--dx), -56px) scale(.6)` (700 ms `ease-out` `forwards`).
13. `Bau.tsx`: `<svg viewBox="0 0 64 64" className="size-20">` com `currentColor`:
    - corpo: `<rect x="8" y="28" width="48" height="28" rx="5" />` com `fill="currentColor"`;
    - faixa: `<rect x="8" y="37" width="48" height="4" fill="black" opacity=".18" />`;
    - tampa (um `<g>` com `style={{ transformOrigin: "8px 28px", transformBox: "view-box" }}`):
      `<path d="M8 28v-6a12 10 0 0 1 12-10h24a12 10 0 0 1 12 10v6z" fill="currentColor" />` + brilho
      `<path d="M14 20h36" stroke="white" stroke-opacity=".35" stroke-width="2" stroke-linecap="round" />`;
    - fecho: `<rect x="28" y="30" width="8" height="10" rx="2" fill="var(--coin)" />`.
    Props: `nivel: NivelBau`, `fase: "fechado" | "tremendo" | "aberto"`. Cor por nível (classe no `<span>` em volta):
    comum `text-ink-soft`, bom `text-info`, incomum `text-ok`, raro `text-[#7c5ce6] dark:text-[#c8b6ff]`, lendário `text-coin`
    + `drop-shadow-[0_0_18px_rgba(255,179,48,.55)]`. `tremendo` aplica `animate-[ap-bau-tremer_500ms_ease-in-out]` no `<svg>`;
    `aberto` aplica `animate-[ap-bau-tampa_280ms_cubic-bezier(.2,.9,.3,1.3)_forwards]` no `<g>` da tampa. `aria-hidden` (o
    texto do prêmio vai ao lado).
14. `BarraMeta.tsx`: `({ valor, extra = 0, max, rotulo, tom }: { tom: "coin" | "info" | "brand" })`. Trilho
    `relative h-2 overflow-hidden rounded-full bg-sunken`; parte cheia `bg-coin` / `bg-info` / `bg-gradient-brand` com largura
    `min(valor/max,1)`; logo depois, a parte `extra` em `bg-coin/35` / `bg-info/35` / `bg-brand/35` (largura
    `min((valor+extra)/max,1) - min(valor/max,1)`). `role="progressbar"` com `aria-valuenow={Math.min(valor, max)}` e
    `aria-label={rotulo}`. `transition-[width] duration-500 motion-reduce:transition-none`.
15. `useContagem.ts`: `useContagem(alvo: number, ativo: boolean, ms = 600)`: com `ativo` e sem
    `matchMedia("(prefers-reduced-motion: reduce)")`, anima de 0 ao `alvo` com `requestAnimationFrame` (easing
    `1 - (1 - t)^3`); senão devolve `alvo` direto.
    *Pronto:* typecheck e build passam (as peças ainda não aparecem).

### Fatia 4 — Tela nova (G)

16. `CheckinTela.tsx` passa a montar só: cabeçalho, grade (`HeroHoje` + `RumoA`), `CicloCalendario`, `ComoFunciona`. Apagar
    `Progresso`, `Estatistica`, `MaisXp`, `SemSessaoCartao`, `SemSessao`, `Hoje`, `Resgatado`, `Calendario`, `Regras`.
    Manter `useFetcher`, o relógio de 30 s, `recarregarViewer()` depois de `ok` e o `pedidoSave` com `crypto.randomUUID()`.
17. `HeroHoje.tsx` com os 9 estados (seção "Design", abaixo).
18. `RumoA.tsx` (seção "Design").
19. `CicloCalendario.tsx` (seção "Design").
20. `ComoFunciona.tsx`: o `<details>` atual, com `summary` "Como funciona e chances do baú", lista curta (5 itens, abaixo) e
    a tabela do baú.
    *Pronto:* "Critério de pronto" do design, conferido em 390, 768, 1100 e 1440 px, claro e escuro.

### Fatia 5 — Pontas (P)

21. `FaixaDono.tsx`: com `e.checkinDisponivel && e.sequencia === 0`, o texto do botão vira "Começar sequência" (mesmo estilo
    `bg-brand`); o resto igual.
22. `docs/design.md`, seção "Economia na tela": trocar a linha do check-in por um parágrafo curto da tela nova (herói "Hoje",
    "Rumo a", calendário leve, baú animado, estados de primeira vez). `docs/README.md` (status) e `docs/decisoes.md`.

### Fatia 6 — Só se o dono disser "sim" na pergunta 2 (P)

23. `calcularSequencia` e `sequenciaVisivel`: com `ultimo <= corte`, a sequência só continua se estava **viva no dump**:
    `diasEntre(ultimo, corte) - 1 <= saves + comprados` (sem gastar os saves). Se não estava viva, `nova = 1` e
    `sequenciaVisivel = 0`, **sem** `perdeu = true` (não gasta saves, não mostra "recomeçou"), e `inicioJornada` devolve
    `"nova"` para essa conta. O recorde (`max_streak_days`) fica. Testes: último em 2026-11-15 continua; último em 2026-10-01
    com 0 saves vira `nova = 1`, `perdeu: false`, saves intactos.

## Design

### Direção visual

Um **painel de jogo calmo**: um cartão herói grande e caloroso com o prêmio de hoje e um só botão; o resto da página é
leve, sem bordas fortes nem cores competindo. Referência: a tela de recompensa diária de jogos mobile (o baú abrindo é o
único momento de festa), com a identidade do site antigo (escuro neutro, vermelho da marca, ouro das moedas, Outfit nos
números). Evitar: vários cartões com o mesmo peso, parágrafos explicando regra no corpo da tela, ícone de cadeado em tudo,
confete espalhado, brilho em mais de um lugar.

**Hierarquia:** (1) o número do prêmio de hoje e o botão; (2) a sequência (chama + escudos) no alto do herói; (3) "Rumo a",
para onde o resgate leva; (4) o calendário; (5) "Como funciona", recolhido.

### Estrutura

1. **Cabeçalho** (sem cartão): `Eyebrow` com `CalendarCheck` "Recompensa diária"; `h1` `mt-1 font-display text-3xl font-bold
   tracking-tight sm:text-4xl` "Check-in diário"; `p` `mt-1.5 text-sm text-ink-soft` "Um resgate por dia. O dia vira ao
   meio-dia (horário de Brasília)." (ou "às N h" se `viradaHora ≠ 12`). Nada mais.
2. **Grade principal** `mt-6 grid gap-4 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6`: `HeroHoje` à esquerda,
   `RumoA` à direita (as duas colunas com a mesma altura: `lg:items-stretch`). Celular e tablet: herói em cima, "Rumo a"
   embaixo, largura total.
3. **Calendário** `mt-6 lg:mt-8`, largura total.
4. **Como funciona** `mt-6 lg:mt-8`, largura total.

Contêiner: `PAGINA` de `~/lib/layout` (como hoje). No celular (390 × 740) o botão do herói tem que aparecer sem rolar.

### Tokens (os de `app/app.css`; escuro é o padrão)

| Uso | Claro | Escuro | Classe |
|---|---|---|---|
| Fundo da página / cartão / afundado | `#fcfafa` / `#ffffff` / `#f3f0f0` | `#0d0d0d` / `#181818` / `#262626` | `bg-paper` / `bg-surface` / `bg-sunken` |
| Texto / fraco / borda | `#1a1314` / `#5f5354` / `#e5dede` | `#f5f5f5` / `#a4a4a4` / `rgb(46 46 46/.6)` | `text-ink` / `text-ink-soft` / `border-line` |
| Marca (botão, hoje) | `#c2352b`, suave `#fbedec` | `#c94a40`, suave `#2c1917` | `bg-gradient-brand`, `bg-brand-soft`, `text-brand dark:text-glow` |
| AP Coins | `#946200` sobre `#fdf3dc` | `#ffb330` sobre `rgb(255 179 48/.1)` | `text-coin`, `bg-coin-soft` (**não** usar `warn` para moeda) |
| XP | `#2558b8` / `#e9f0fc` | `#6f9cf0` / `#18233a` | `text-info`, `bg-info-soft` |
| Save / feito | `#1f7a4d` / `#e8f5ee` | `#4cc98f` / `#15291f` | `text-ok`, `bg-ok-soft` |
| Aviso (risco) | `#8a5a00` / `#fdf3dc` | `#f0b04a` / `#2e2412` | `text-warn`, `bg-warn-soft` |
| Chama da sequência | `text-orange-500` | `text-orange-400` | `text-orange-500 dark:text-orange-400` |
| Baú raro | `#7c5ce6` | `#c8b6ff` | classe arbitrária (passo 13) |

- **Fontes:** números e títulos em `font-display` (Outfit), texto em Inter (padrão). Sempre `tabular-nums` nos números.
- **Tamanhos:** prêmio do herói `text-5xl` (48 px) no celular, `sm:text-6xl` (60 px); rótulo "AP Coins" ao lado
  `text-lg font-bold text-coin`; títulos de cartão `font-display text-xl font-bold`; textos de apoio `text-sm`; rótulos
  `text-[11px] font-bold uppercase tracking-[0.18em]`.
- **Espaços:** herói `p-6 sm:p-8`; cartões `p-5 sm:p-6`; entre seções `mt-6` / `lg:mt-8`.
- **Raios:** herói `rounded-3xl`; cartões `rounded-2xl` (`CARTAO`); peças do calendário `rounded-xl`; botões pílula.
- **Sombras:** só o herói tem `shadow-glow`; os outros cartões `shadow-card` (já vem no `CARTAO`).

### Reuso

- `app/components/base.tsx`: `CARTAO`, `Eyebrow`, `TituloComIcone`, `BotaoMarca` (botão do herói, com `className="h-14 w-full text-base"`),
  `BOTAO_SECUNDARIO`, `Pilula` (tons `coin` e `neutro`), `Selo`, `Barra` (a fina do calendário).
- `~/lib/layout` `PAGINA`; `useSistemas`, `recarregarViewer` de `~/components/layout/UserMenu`.
- Ícones `lucide-react` (já no projeto): `CalendarCheck`, `Flame`, `Shield`, `ShieldCheck`, `Gift`, `Coins`, `Sparkles`,
  `Crown`, `Trophy`, `Target`, `TrendingUp`, `Clock`, `Check`, `Users`, `AlertTriangle`, `Gem`, `ChevronDown`, `ChevronRight`, `Loader2`.

### `HeroHoje` (o cartão herói)

Casca: `relative overflow-hidden rounded-3xl border border-brand/30 bg-gradient-to-br from-brand/15 via-surface to-surface
p-6 shadow-glow sm:p-8`, com o ícone de fundo `CalendarCheck` `pointer-events-none absolute -right-10 -bottom-10 size-56
text-brand/5` (igual ao `CartaoDestaque`). Conteúdo centralizado no celular (`text-center`) e alinhado à esquerda a partir
de `sm` (`sm:text-left`), em coluna:

- **Linha de cima** `flex flex-wrap items-center justify-between gap-2`: à esquerda o `Selo` do estado; à direita a
  **sequência**: `Flame` 18 px laranja + "12 dias" `font-display font-bold tabular-nums`, e os **escudos** (um `Shield` 16 px
  por save do máximo do plano; cheio `text-ok fill-ok/25`, vazio `text-ink-soft/40`), com `title` "Saves: 1 de 2. Um save
  cobre um dia que você faltou." Abaixo, só no `sm` para cima, "Recorde 48 dias" `text-xs text-ink-soft`.
- **Prêmio** `mt-6`: linha `flex items-baseline justify-center gap-2 sm:justify-start`: `Coins` 28 px `text-coin` + número
  (`useContagem`) + "AP Coins". Abaixo `mt-1.5 text-sm`: "+85 XP" `font-bold text-info` · "+ baú surpresa" `text-ink-soft`
  com `Gift` 14 px. Premium ativo: `Pilula tom="coin"` "Premium Ouro · 3×" `mt-2`.
- **Faixa de marco** (se hoje é marco) `mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold`:
  dia 30 `bg-coin-soft text-coin` + `Crown` "Dia 30: bônus de +500 AP Coins"; 365 `bg-coin-soft text-coin` + `Trophy`
  "365 dias seguidos: +5.000 AP Coins e um emblema"; 7/14/21 com Premium `bg-ok-soft text-ok` + `Shield` "Marco de 7 dias: +1 save";
  7/14/21 sem Premium: `Pilula` neutra "Marco de 7 dias!" (sem prometer prêmio).
- **Aviso de risco** (se houver) `mt-4 flex gap-2 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2.5 text-left text-sm text-warn`, `role="status"`.
- **Botão** `mt-6`: `BotaoMarca` `h-14 w-full text-base sm:max-w-sm` com `Gift` 20 px.
- **Linha da comunidade** `mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-soft sm:justify-start` com `Users`
  14 px: `resgatesHoje === 0` → "Seja a primeira pessoa a resgatar hoje"; 1 → "1 pessoa já resgatou hoje"; N → "N pessoas já resgataram hoje".

**Estados** (textos exatos):

1. **Primeira vez** (`inicio === "nova"`): `Selo` `bg-brand-soft text-brand dark:text-glow` "Comece sua jornada". Sem chama,
   sem escudos, sem recorde. Título `mt-4 font-display text-2xl font-bold` "Sua sequência começa no primeiro resgate". Prêmio do
   dia 1. Em vez do aviso, 3 passos em linha `mt-5 grid gap-2 text-left text-sm sm:grid-cols-3`, cada um
   `flex items-center gap-2 rounded-xl bg-sunken/70 px-3 py-2`: `CalendarCheck` "1 resgate por dia" · `TrendingUp` "O prêmio
   cresce até o dia 30" · `Shield` "Faltou? Um save cobre". Botão "Começar minha sequência". Sem contagem de "próximo em".
2. **Sequência guardada** (`inicio === "guardada"`): `Selo` `bg-ok-soft text-ok` "Bem-vindo de volta". Logo abaixo, `mt-4 text-base`
   com `Flame`: "Guardamos sua sequência de **20 dias** do site antigo. Resgate para continuar no dia 21." Sem aviso de risco.
   Botão "Continuar minha sequência".
3. **Disponível**: `Selo` `bg-brand-soft text-brand dark:text-glow` "Dia 12 de 30" (com sequência > 30: "Dia 12 de 30 · ciclo 2").
   Botão "Resgatar agora".
4. **Em risco, coberto por saves** (`faltou > 0 && !saves.perderia`): aviso com `ShieldCheck`: "Você faltou 2 dias. 2 saves
   vão cobrir e sua sequência de 12 dias continua." Botão "Resgatar e usar 2 saves".
5. **Em risco, vai perder** (`saves.perderia`): aviso com `AlertTriangle`: "Você faltou 3 dias e tem 1 save. Ao resgatar, a
   sequência de 12 dias recomeça do dia 1." Se `saves.salvavel` e `rubis >= custoSave`: acima do botão, `BOTAO_SECUNDARIO`
   `w-full sm:max-w-sm` com `Gem` "Comprar save · 1 Rubi (faltam 2)" (mesmo `fetcher.Form` `intent=comprar-save`). Botão
   principal "Resgatar e recomeçar". (O prêmio mostrado já é o do dia 1, como hoje.)
6. **Enviando**: `BotaoMarca carregando` "Resgatando…"; o bloco do prêmio fica `opacity-60`.
7. **Resgatado agora** (resposta com `resultado`), em sequência (atrasos com `style={{ animationDelay }}`; com "reduzir
   movimento" tudo aparece pronto):
   - 0 ms: o número do prêmio conta de 0 até `coins` (e XP até `xp`); do botão saem 6 moedas (spans `size-2.5 rounded-full
     bg-coin`, `--dx` de −48, −28, −10, 10, 28, 48 px, `animate-[ap-moeda_700ms_ease-out_forwards]`, atraso 0–150 ms) e
     o botão vira `bg-ok-soft text-ok` com `Check` "Resgatado!" (desativado);
   - 300 ms: o `Bau` aparece `fase="tremendo"` centralizado `mt-6`;
   - 800 ms: `fase="aberto"` e, ao lado/abaixo, a pílula do baú (`animate-[ap-pop_280ms_ease-out]`) com a cor do nível
     (comum `bg-sunken text-ink-soft`, bom `bg-info-soft text-info`, incomum `bg-ok-soft text-ok`, raro
     `bg-[#efeafe] text-[#6d4fd6] dark:bg-[#2a2140] dark:text-[#c8b6ff]`, lendário `bg-coin-soft text-coin` + `Crown`):
     "Baú raro: +200 AP Coins";
   - 1.100 ms em diante, cada linha com `animate-[ap-subir_320ms_ease-out_both]` e +80 ms de atraso: marco ("Marco: +500 AP
     Coins de bônus" / "e um emblema novo"); save ganho ("+1 save de sequência"); saves usados ("2 saves usados: sua
     sequência continua."); perdeu ("A sequência recomeçou do dia 1."); nível ("Nível 9! Veja o prêmio nas notificações."
     `font-bold text-info`); comunidade "Você foi a pessoa nº 14 a resgatar hoje"; por último o bloco **Amanhã** (estado 8).
   - Lendário: o herói ganha `ring-2 ring-coin/60` por 1,5 s (classe removida com `setTimeout`).
8. **Já resgatado hoje** (ao abrir a página, `jaFeito`): `Selo` `bg-ok-soft text-ok` "Feito hoje · Dia 12". No lugar do prêmio,
   `Check` 32 px num círculo `size-14 rounded-full bg-ok-soft text-ok` + "+170 AP Coins · +85 XP" `font-display text-2xl`;
   se `hojeBau`, a pílula do baú de hoje (sem animação, `Bau` pequeno `size-8` aberto). Sem botão. Bloco **Amanhã**
   `mt-6 rounded-2xl bg-sunken/70 p-4 text-left`: rótulo "Amanhã" + "Dia 13: **+180 AP Coins** · +90 XP" + `Clock`
   "Libera em 3 h 12 min" (contagem a cada 30 s com `proxima` do servidor) + **um gancho** (o primeiro que valer, nesta ordem):
   (a) `metas.marco.faltam === 1` → "Amanhã é o dia 30: +500 AP de bônus."; (b) Figurinhas aberto e
   `apCoins < alvo <= apCoins + amanha.coins` → "Com o resgate de amanhã você chega aos 300 AP de um pacote."; (c)
   `metas.nivel.xpFalta <= amanha.xp` → "Amanhã você sobe para o nível 9."; (d) senão "Não quebre a sequência de 12 dias."
9. **Sem sessão**: `Selo` "Recompensa diária"; título `font-display text-2xl font-bold` "Entre para começar sua sequência";
   texto `text-sm text-ink-soft` "+60 AP Coins no dia 1, até +350 no dia 30, e um baú surpresa todo dia." (números da prévia).
   Botão `Link` com `BOTAO_MARCA` "Entrar" para `/login?redirect=/check-in` se `useSistemas()("perfil").visivel`; senão o
   texto "As contas abrem em breve." `RumoA` não aparece; o calendário aparece em modo prévia.
- **Erro** (qualquer estado com `resp.erro`): `p role="alert"` `mt-4 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2
  text-left text-sm` com a mensagem; o botão volta ao normal.

### `RumoA` (para onde o resgate leva)

`CARTAO` `p-5 sm:p-6 h-full`, `TituloComIcone` com `Target` "Rumo a". Uma lista de até 3 linhas
(`divide-y divide-line`, cada `li` `flex gap-3 py-4 first:pt-3 last:pb-0`): ladrilho do ícone `grid size-10 shrink-0
place-items-center rounded-xl`, depois um bloco com título `font-semibold`, subtítulo `text-xs text-ink-soft`, `BarraMeta`
`mt-2`. `extra` = o que o resgate de hoje soma (0 se `jaFeito`).

1. **Pacote de figurinha** (só com `useSistemas()("figurinhas").visivel`): ladrilho `bg-coin-soft text-coin` + `Sparkles`.
   - `metas.pacote.gratis`: título "Seu primeiro pacote é grátis", sub "10 figurinhas para começar o álbum", sem barra, link
     à direita `text-sm font-semibold text-brand dark:text-glow` "Abrir" + `ChevronRight` para `/figurinhas`.
   - `apCoins >= alvo`: título "Você já pode abrir um pacote", sub "Você tem 420 AP · o pacote custa 300", barra cheia, link "Abrir".
   - senão: título "Pacote de figurinha", sub "240 de 300 AP · faltam 60" + (se não feito) " · hoje +170"; `BarraMeta tom="coin"`.
2. **Próximo nível**: ladrilho `bg-info-soft text-info` + `TrendingUp`. Título "Nível 9", sub "Faltam 120 XP · prêmio: +250 AP
   Coins" (juntar com " · ": `+N AP Coins`, `+N Rubis`, `+1 save`, `moldura nova`, `cor de nome nova`, `emblema novo`; sem
   prêmio: só "Faltam 120 XP"). `BarraMeta tom="info"` com `valor = xpNoNivel`, `max = xpDoNivel`, `extra = premio.xp` de hoje.
3. **Bônus do ciclo**: ladrilho `bg-brand-soft text-brand dark:text-glow` + `Crown`. Título conforme `metas.marco`: "Bônus do
   dia 30" / "Save do dia 14" (Premium) / "365 dias seguidos"; sub "Faltam 18 dias · +500 AP Coins" (ou "É hoje!" com
   `faltam === 0`). `BarraMeta tom="brand"` com `valor = dias feitos no ciclo`, `max = metas.marco.dia`, `extra = 1` se não feito.

Estados: carregando não existe (vem do loader); com Figurinhas fechado, só 2 linhas; hover da linha com link: `hover:bg-sunken/50`
no `li` inteiro com o link cobrindo (`after:absolute after:inset-0` no `Link`, `li relative`); foco pelo anel global.

### `CicloCalendario` (leve)

`CARTAO` `p-5 sm:p-6`, `aria-labelledby`.
- Cabeçalho `flex items-baseline justify-between`: `h2` `font-display text-xl font-bold` "Ciclo de 30 dias" (+ `text-sm
  text-ink-soft` " · ciclo 2" quando `sequencia > 30`); à direita `text-sm font-semibold tabular-nums text-ink-soft` "12/30".
- `Barra fina` `mt-3` com `valor = feitos`, `max = 30`.
- Grade `mt-4 grid grid-cols-6 gap-1.5 sm:grid-cols-10 sm:gap-2`. Cada dia é um `<button type="button">` `relative grid h-12
  place-items-center rounded-xl font-display text-sm font-bold tabular-nums transition-colors sm:h-14`, `aria-label`
  "Dia 18: +230 AP Coins e +115 XP, ainda não chegou" (ou "resgatado", "hoje"), `aria-pressed` quando selecionado.
  - **feito**: `bg-ok-soft text-ok`, mostra `Check` 16 px (não o número);
  - **hoje, a resgatar**: `bg-brand-soft text-brand ring-2 ring-brand dark:text-glow` + ponto `absolute top-1.5 right-1.5 size-1.5
    rounded-full bg-brand motion-safe:animate-pulse`;
  - **hoje, feito**: como feito + `ring-2 ring-ok`;
  - **futuro**: `bg-sunken text-ink-soft hover:text-ink`;
  - **7/14/21**: o estado acima + `Shield` `absolute top-1 right-1 size-3 text-ok` (sem Premium: `text-ink-soft/50`);
  - **30**: futuro vira `bg-coin-soft text-coin` + `Crown` `absolute top-1 right-1 size-3`;
  - **selecionado**: `outline-2 outline-offset-2 outline-ink/30`.
  - **Modo prévia** (`inicio === "nova"` ou sem sessão): todos "futuro"; o dia 1 com `ring-2 ring-brand` e texto "1"; sem
    `Check`, sem ponto pulsando.
- **Detalhe do dia** `mt-4 flex items-center justify-between gap-3 rounded-xl bg-sunken/70 px-4 py-3 text-sm`, `aria-live="polite"`:
  à esquerda "Dia 18 · **+230 AP** · +115 XP" (AP `text-coin`, XP `text-info`; dia 30 acrescenta " · +500 bônus"; 7/14/21
  " · +1 save no Premium"); à direita o status: "Resgatado" (`text-ok`), "Hoje" (`text-brand dark:text-glow`), "Em 6 dias"
  (`text-ink-soft`). Começa selecionado no dia de hoje.

### `ComoFunciona`

`<details>` `CARTAO p-5 sm:p-6`, `summary` `flex cursor-pointer list-none items-center justify-between font-semibold`
"Como funciona e chances do baú" + `ChevronDown` que gira (`group-open:rotate-180 motion-reduce:transition-none`). Lista
`mt-3 space-y-1.5 text-sm text-ink-soft` com `•`:
1. "Um resgate por dia; o dia vira ao meio-dia (Brasília)."
2. "O prêmio cresce do dia 1 ao 30; depois o ciclo recomeça. No dia 30, bônus de +500 AP Coins."
3. "Faltou? Cada save cobre um dia. Sem saves suficientes, a sequência volta ao dia 1."
4. "Premium multiplica os AP Coins do dia e dá +1 save nos dias 7, 14 e 21." (só se `useSistemas()("premium").visivel`)
5. "Todo resgate abre um baú surpresa:" + a tabela atual (nível, chance %, prêmio), com a cor do nível no nome.

### Critério de pronto

- **390 px, escuro (padrão):** sem rolagem horizontal; o botão "Resgatar agora" aparece inteiro sem rolar (tela 390 × 740);
  o herói é a única coisa com brilho vermelho; o calendário tem 6 colunas e peças de pelo menos 44 px de altura.
- **1100 e 1440 px:** herói e "Rumo a" lado a lado com a mesma altura; calendário em 10 colunas numa linha de largura total.
- **Claro:** AP em ouro `#946200` legível sobre branco; nada de `text-warn` para moeda.
- **Estados conferidos** (conta de teste; mexer na `wallets` pelo SQL local): nova ("Comece sua jornada", sem chama, calendário
  em prévia), importada ("Guardamos sua sequência…", **sem** "dias fora"), disponível, em risco coberto, em risco perdendo
  (com e sem botão de comprar), resgatado agora (moedas, baú tremendo e abrindo, pílula, linhas subindo), já resgatado
  (Amanhã + gancho), dia 30, sem sessão.
- **Reduzir movimento** ligado no sistema: nenhuma animação; o resultado aparece pronto.
- Leitor de tela: o botão anuncia "Resgatando…" (`aria-busy`); o resultado é `role="status"`; as peças do calendário têm
  rótulo completo.

## Riscos e cuidados

- **React Router:** loader e action continuam em `app/routes/check-in.tsx`; nada de `fetch` manual para `/check-in.data`.
  `npm run build` antes do push.
- **Cache:** `/check-in` já está na regex `no-store` do `server-app.js`; a prévia sem sessão também é `no-store` (não mexer).
- **Dinheiro:** nenhuma regra de pagamento muda nas fatias 1 a 5 (só `faltou`, que é texto). A fatia 6 muda regra: só com o "sim"
  do dono, e com teste.
- **`primeiroGratisDisponivel` e `level_rewards`** somam 2 consultas ao abrir a tela; aceitável (página sem cache, uma pessoa).
  `resgatesHoje` varre `check_ins` do dia sem índice por data: com o cache de 60 s não pesa; se um dia pesar, ver ideia I10.
- **Admin das variáveis** (`id "admin"`) não tem carteira: segue caindo em "sem sessão" como hoje.
- **Sistemas fechados:** linha do pacote e o "Abrir" só com Figurinhas aberto; item do Premium em "Como funciona" só com
  Premium aberto; o botão de comprar save só aparece se a pessoa já tem Rubis (a Loja está fechada).
- **Contraste:** `text-coin` sobre `bg-coin-soft` e `text-ok` sobre `bg-ok-soft` já passam AA nos dois temas (tokens do site).
- **Testes:** rodar de `C:\` maiúsculo (com `c:\` todos falham com "reading 'config'").

## Como verificar

1. `npm run typecheck` e `npx vitest run tests/economia-regras.test.ts tests/checkin-db.test.ts` (de `C:\Users\...`).
2. `npm run build`.
3. Local, com uma conta de teste liberada:
   - `UPDATE wallets SET streak_days=0, last_check_in=NULL WHERE user_id=?` → estado "Comece sua jornada";
   - `UPDATE wallets SET streak_days=20, last_check_in='2026-11-10' …` → "Guardamos sua sequência de 20 dias", sem "dias fora";
   - `last_check_in` = anteontem com 1 save → risco coberto; com 0 saves → "vai recomeçar";
   - `streak_days=29, last_check_in` = ontem → dia 30 com faixa de bônus;
   - resgatar e ver a sequência de animação; recarregar → "Feito hoje" com o baú de hoje e "Amanhã".
4. DevTools: 390, 768, 1100, 1440 px; tema claro e escuro; "Emulate prefers-reduced-motion: reduce".
5. Produção: `curl -sI https://animeprofile.com.br/check-in` continua com `no-store`.

## Perguntas em aberto (para o dono)

1. **"Primeira entrada" é o primeiro resgate?** Recomendado: **sim** (o dia 1 só começa quando a pessoa clica em resgatar no
   site novo; já é o gatilho do código, sem migration). A outra leitura, "primeiro login", faria a conta começar a perder dias
   antes de ver o check-in.
2. **Quem já tinha quebrado a sequência antes do dump de 15/11** (ex.: último check-in em setembro): hoje a sequência antiga
   "ressuscita". Recomendado: **guardar só quem estava com a sequência viva em 15/11** (ou coberta pelos saves que tinha);
   quem já tinha quebrado começa do dia 1, sem perder saves, e o recorde fica (fatia 6). Se preferir ser generoso com todos,
   a fatia 6 não é feita.
3. **Mostrar "N pessoas já resgataram hoje" e "Você foi a pessoa nº 14"?** Recomendado: **sim** (só número, sem nomes). Com
   poucas contas no começo o número é baixo; se incomodar, dá para esconder abaixo de 5.
4. **Meta semanal com prêmio** (ideia I1, depois, migration 035): aprovar o prêmio "1 figurinha grátis por semana com 5 de 7
   check-ins"? Recomendado: **sim, mas depois** de 2 semanas da tela nova no ar, para ver o uso antes de dar mais prêmio.

## Outras ideias (priorizadas)

**Entram agora** (fatias 1 a 6, sem migration): congelamento correto e telas de primeira vez; tela nova com herói; "Rumo a"
(pacote, nível com o prêmio real, bônus do ciclo); "Amanhã" com gancho real; contagem da comunidade e "você foi o nº N";
baú animado; comprar save só quando ajuda; tirar a promessa falsa de XP por notícia e quiz.

**Depois** (na ordem sugerida):

| # | Ideia | Custo | Migration? | Observação |
|---|---|---|---|---|
| I1 | **Meta semanal**: 5 de 7 dias na semana (seg–dom) = 1 figurinha grátis (pacote de 1), com 7 bolinhas da semana no herói | M | Sim (035: chaves `semana.meta_dias`, `semana.premio` em `economy_config`) | Operação com chave `semana:<user>:<segunda>`; pergunta 4 |
| I2 | **Semana de boas-vindas** para conta nova: 7 baús crescentes nos 7 primeiros resgates (a tabela `user_welcome_chests` já existe, veio do antigo) | M | Só chaves de valor (035) | Gancho forte para quem acabou de entrar |
| I3 | **Lembrete no sino** às 2 h antes da virada para quem tem sequência ≥ 3 e não resgatou (tarefa no `tick`, um aviso por dia) | P | Não | Só aparece para quem abre o site; e-mail fica para I8 |
| I4 | **Figurinha do dia** na linha do pacote (miniatura + "pode sair no pacote geral hoje"), de `ofertaPacotes().figurinhaDoDia` | P | Não | Só com Figurinhas aberto |
| I5 | **Histórico do mês** (calendário real a partir de `check_ins`, com os baús que saíram) | P | Não | Aba ou `<details>` abaixo do ciclo |
| I6 | **Compartilhar sequência** (cartão-imagem "12 dias seguidos no Anime Profile") | P | Não | Sem código de indicação até Indicações abrir |
| I7 | **Top sequências** da semana | M | Não | Junto com o sistema Ranking |
| I8 | **E-mail "sua sequência acaba hoje"** só para quem marcou "novidades" em Privacidade | M | Não | Precisa do Zoho estável e de limite diário |
| I9 | **Emblemas de sequência** 7/30/100 dias (`custom_emblem_templates`) | M | Sim (dados dos emblemas) | Junto com Missões e Conquistas |
| I10 | Índice `check_ins (check_in_date)` | P | Sim | Só se a contagem do dia ficar lenta |
| I11 | **Bônus de retorno** para quem volta depois de muito tempo (`comeback_rewards` já existe) | M | Só chaves | Pode competir com o save; avaliar depois de I1 |
| I12 | **Missões do dia** ligadas a notícia/quiz (ler 1 matéria, terminar 1 quiz = XP) | G | Sim | É o sistema Missões; aí sim volta o "ganhe XP lendo" |
