# Plano: painel Molduras, Emblemas e Receita

**Andamento:** fatia 1 feita em 2026-12-13 (lista, à venda, ordem, edição dos campos; teste do menu consertado) e fatia 2 (imagem, encaixe, nova, duplicar, apagar; moldura nova nasce desligada) e fatia 3 (janela "Quem tem", dar e tirar; o servidor já cobre os emblemas) e fatia 4 (Emblemas; emblema só com emoji passou a aparecer ao lado do nome). Fatia 5 feita (Receita: AP e Rubis que entram e saem, gráfico, mais vendidos, em circulação). Fatia 6 feita (histórico em R$ do antigo, lista com filtro e CSV; compras de teste ficam fora das somas) e fatia 7 (docs). **Plano concluído em 2026-12-13;** falta o dono conferir no navegador.

Plano temporário, escrito em 2026-12-13 pelo planejador. Tarefa do dono: "painel: Molduras, Emblemas e Receita", os 3 últimos itens
"em construção" do `/admin`. **Substitui a fatia 6 do [plano-loja-coins.md](plano-loja-coins.md)** (que só previa preço/ativo/ordem).
Referência: `../animeprofile-old/src/routes/admin.molduras.tsx`, `admin.emblemas.tsx`, `admin.finances.tsx` + `components/admin/finance/PixFinance.tsx`
e `RubiFlowCard.tsx`. **Sem migration** (tudo o que precisa já está no banco).

## Objetivo

Dar ao dono três telas reais: **Molduras** (catálogo, imagem, encaixe, preço, à venda, quem tem, dar/tirar), **Emblemas** (personalizados
dados pelo painel e os de nick vendidos na Loja) e **Receita** (o que dá para medir de verdade hoje: AP Coins e Rubis entrando e saindo,
e o histórico em reais do site antigo).

## Contexto

### O que já existe no MySQL

| Dado | Tabela (migration) | Observação |
|---|---|---|
| Catálogo de molduras | `profile_frames` (020): `id`, `label`, `anime`, `description`, `category` (comum/especial/animada/evento), `tier` (raro/epico/lendario), `price`, `currency` (coins/rubis), `image_url`, encaixe `scale`/`offset_x`/`offset_y`/`rotation`, `active`, `sort_order`, `level_required`, `available_from/until`, `promo_price/until` | 31 molduras importadas; imagem em `/media/cosmeticos/...` quando o arquivo existia |
| Posse de moldura | `user_profile_frames` (020): `price_paid`, `unlocked_at`, `imported_at` | compra nova = `imported_at IS NULL` |
| Emblemas de nick e cores | `cosmetic_items` (035/036/038/039), `kind` = `emblema`/`cor`, `value` = chave do ícone, `tint`, preço, promo, período | posse em `user_nick_emblems` / `user_name_colors` |
| Emblemas personalizados | `custom_emblem_templates` (020): `id` CHAR(36), `name`, `emoji`, `image_url`, `display_order`, `grants_role`, `description` | 14 importados; posse em `user_custom_emblems` (`UNIQUE(user_id, template_id)`) |
| Equipado | `user_equipped` (`equipped_frame_id`, `equipped_nick_emblem`, `equipped_custom_emblem_ids` JSON) | |
| Movimento de moedas | `wallet_ledger` (029): `currency` ap/rubi/xp/save, `delta`, `source`, `created_at`; índice `(source, created_at)` | só o site novo (desde 06/12) |
| Saldos e Premium | `wallets` (019): `ap_coins`, `rubis`, `premium_plan`, `premium_until` | |
| Vendas em reais (antigo) | `rubi_purchases` (019): `amount_cents`, `refunded_amount_cents`, `status`, `description`, `rubis_credited`, `created_at` | importadas do dump de 15/11; **nenhuma venda nova existe** |
| Planos com Rubi (antigo) | `premium_rubi_activations` (019): `plan`, `rubi_cost`, `created_at` | idem |
| Registro do painel | `admin_log` via `log()` em `app/server/admin/log.server.ts` | |

### O que falta

- Telas `/admin/molduras`, `/admin/emblemas`, `/admin/finances` (hoje caem na rota coringa `routes/admin/em-construcao.tsx`).
- Envio de imagem que **preserve transparência e animação** (o `processarImagem` de `app/server/content/imagem-envio.server.ts` converte para
  WebP e recusa GIF; o de `routes/admin/quarto-imagem.ts` também). Precisa de um helper próprio para cosméticos.
- Rótulos legíveis das origens do `wallet_ledger` (não existe mapa; os `source` usados hoje: `checkin`, `checkin_marco`, `checkin_bau`,
  `save_compra`, `nivel`, `loja`, `loja_quarto`, `missao`, `missao_bonus`, `laco`, `laco_marco`, `laco_bau`, `album_completo`, `pacote`, `admin`).

### O que "Receita" consegue mostrar de verdade hoje

**Não há pagamento integrado no site novo** (Mercado Pago/PIX não foi religado; Rubis e Premium só existem como saldo importado).
Portanto **não há receita em reais desde 15/11**. A tela mostra, sem fingir:
1. **Moedas agora (dado vivo):** AP e Rubis que entraram e saíram por origem, no período; o que está em circulação; Premium ainda ativo
   (herdado do antigo); itens mais vendidos com AP.
2. **Histórico em reais do site antigo (até 15/11):** receita líquida, vendas, compradores, ticket médio, reembolsos, por pacote e por mês,
   lista de compras com filtro e CSV. Rotulado como histórico, com data de corte.
3. Quando o pagamento voltar (etapa 3, plano próprio), a seção 2 passa a incluir as vendas novas sem mudar o desenho.

## Decisões deste plano (recomendadas; as do dono estão em "Perguntas")

| Ponto | Decisão |
|---|---|
| Migration | Nenhuma. |
| Apagar | Moldura e emblema só podem ser apagados **sem nenhum dono**. Com dono: desligar "À venda" (some da Loja, fica com quem tem). |
| Dar/tirar | Na janela "Quem tem" de cada item: dar por `@usuário` (posse com `price_paid = 0`) e tirar (apaga a posse e desequipa). `admin_log` `loja_dar`/`loja_tirar`. |
| `grants_role` | O site novo **não dá papel por emblema** (papéis só em Usuários). O campo fica só leitura: selo "Dava papel X no antigo". |
| Cores do nome | Não entram nestas telas (o item do menu é "Emblemas"). O editor de item fica genérico (`EditorCosmetico`) para a futura tela Personalização ([plano-loja-personalizacao.md](plano-loja-personalizacao.md), fatia 7) reaproveitar. |
| Imagem | PNG, WebP ou GIF, até 2 MB, quadrada (tolerância 5%), lado 256 a 1024 px (moldura) ou 64 a 512 px (emblema); **arquivo gravado como veio** (sem converter); nome = sha1; nunca apaga arquivo antigo. |
| Cache | Salvar chama `limparCatalogo()`; o visual das contas (cache de 60 s) se atualiza sozinho em até 60 s. Dar/tirar chama `limparVisual(userId)`. |
| Receita em reais | Só histórico do antigo, separado e rotulado. Nada de "R$ 0,00" grande na abertura. |

## Arquivos afetados

**Novos**
- `app/routes/admin/molduras.tsx`, `app/routes/admin/emblemas.tsx`, `app/routes/admin/receita.tsx`
- `app/routes/admin/cosmetico-imagem.ts` (POST `/admin/cosmeticos/imagem`) e `app/routes/admin/cosmetico-donos.ts` (GET/POST `/admin/cosmeticos/donos`)
- `app/server/admin/loja-admin.server.ts` (listar, salvar, criar, duplicar, apagar, ordem, donos, dar, tirar)
- `app/server/admin/receita.server.ts` (fluxo de moedas, circulação, Premium, mais vendidos, histórico em reais)
- `app/server/loja/imagem-cosmetico.server.ts` (`salvarImagemCosmetico`)
- `app/lib/loja/admin-regras.ts` (validação pura dos formulários, encaixe, id, rótulos de origem `ORIGENS_MOEDA`)
- `app/components/admin/JanelaDonos.tsx`, `EditorMoldura.tsx`, `EditorCosmetico.tsx`, `EditorEmblemaPersonalizado.tsx`, `GraficoFluxo.tsx`, `ListaFluxo.tsx`
- Testes: `tests/admin-loja-regras.test.ts`, `tests/admin-loja-db.test.ts`, `tests/imagem-cosmetico.test.ts`, `tests/receita-db.test.ts`

**Alterados**
- `app/routes.ts` (rotas novas **antes** do coringa `"*"`; `finances` aponta para `routes/admin/receita.tsx`)
- `app/lib/admin-nav.ts` (`pronto: true` nos 3 itens, um por fatia; desc da Receita: "Moedas que entram e saem e o histórico de vendas do site antigo.")
- `app/components/admin/ui.tsx` (+ `Janela`, diálogo genérico no molde do `Confirmar`)
- `tests/admin-nav.test.ts` (conserto, ver fatia 1)
- `docs/plano-loja-coins.md` (nota na fatia 6 apontando para este plano), `docs/README.md`, `docs/decisoes.md`

## Passos (fatias pequenas, uma por commit; typecheck, testes de `C:\` maiúsculo, `npm run build` antes do push)

### Fatia 1 — Molduras: lista e edição de campos + conserto do teste do menu (M)
1. `app/lib/loja/admin-regras.ts`: `validarMoldura(form)` → `{ ok, dados } | { ok: false, erros: Record<campo, msg> }`. Regras: `label` 2–60;
   `anime` 0–60; `description` 0–200; `category` ∈ comum/especial/animada/evento; `tier` ∈ raro/epico/lendario; `price` inteiro 0–1.000.000;
   `currency` ∈ coins/rubis; `level_required` vazio ou 1–100; `sort_order` inteiro; período e promoção opcionais (`promo_price` < `price`,
   `promo_until` obrigatório se houver `promo_price`; `available_until` > `available_from`). Datas chegam em horário de Brasília e são gravadas em UTC
   (seguir o que `/admin/missoes` ou Custos já fazem; se não houver, `new Date("<local>-03:00")`).
2. `app/server/admin/loja-admin.server.ts`: `listarMolduras()` = `profile_frames` + por id: `donos` (`COUNT` em `user_profile_frames`), `usando`
   (`COUNT` em `user_equipped.equipped_frame_id`), `vendas30` (`user_profile_frames` com `imported_at IS NULL AND price_paid > 0 AND unlocked_at >= NOW() - INTERVAL 30 DAY`)
   e `ap30` (soma de `price_paid` no mesmo filtro). 4 consultas agrupadas, não uma por moldura. `salvarMoldura(id, dados)`, `alternarMoldura(id, ativo)`,
   `moverMoldura(id, direcao)` (troca `sort_order` com o vizinho da mesma aba, numa transação). Toda escrita: `log(null, "loja_item", { tipo: "moldura", id, de, para })` e `limparCatalogo()`.
3. `app/routes/admin/molduras.tsx`: `loader` e `action` com `requireAdmin`; `action` por `intent` (`salvar`, `ativo`, `mover`), como `/admin/missoes`.
   Tela conforme "Design" abaixo, **sem** imagem/encaixe/criar ainda (o editor mostra a imagem atual só como prévia).
   Criar `Janela` em `app/components/admin/ui.tsx` no molde do `Confirmar` (`<dialog>` nativo, `Esc`/fundo fecham, `titulo`, `children`, `rodape`,
   largura por prop; abaixo de 640 px `w-screen h-dvh max-h-none rounded-none` com rodapé fixo). `EditorMoldura.tsx` usa essa `Janela`.
4. `app/routes.ts`: `route("molduras", "routes/admin/molduras.tsx")` antes do `"*"`.
5. `admin-nav.ts`: Molduras `pronto: true`.
6. **Conserto de `tests/admin-nav.test.ts`** (hoje falha porque Missões entrou e o menu tem 24 itens): no 1º teste, lista de prontos =
   `[... "Figurinhas", "Níveis", "Missões", "Custos", "Molduras", "Sistemas", ...]` e `toHaveLength(24)`; no 3º, `toHaveLength(24)`; em
   "separa os itens", `construcao` = `["Emblemas", "Receita"]` e Economia pronta = `["Figurinhas", "Níveis", "Missões", "Custos", "Molduras"]`.
   Atualizar também o título do 1º `it` (lista de prontos). As fatias 4 e 5 ajustam estas duas listas de novo.
7. `tests/admin-loja-regras.test.ts`: casos de `validarMoldura` (preço negativo, promo ≥ preço, promo sem prazo, categoria inválida, período invertido).
- *Pronto:* `/admin/molduras` abre com as 31 molduras nas abas; desligar "À venda" de uma comum tira da `/loja` em até 60 s; `npx vitest run tests/admin-nav.test.ts` verde.

### Fatia 2 — Molduras: imagem, encaixe, nova, duplicar e apagar (M)
1. `app/server/loja/imagem-cosmetico.server.ts`: `salvarImagemCosmetico(arquivo, pasta: "frames" | "emblemas")` → `{ ok: true, url } | { ok: false, erro, status }`.
   Confere `File`, tamanho ≤ 2 MB, `isImageBytes`, `sharp(bytes).metadata()` (formato ∈ png/webp/gif; quadrada ±5%; lados conforme a tabela de decisões),
   grava os **bytes originais** em `join(mediaDir(), "cosmeticos", pasta, "<sha1-24>.<ext>")` com `.tmp` + `rename` (mesmo jeito de
   `importarCosmetico` em `app/server/importacao/cosmeticos.server.ts`); se já existe, só devolve a URL `/media/cosmeticos/<pasta>/<sha>.<ext>`.
2. `app/routes/admin/cosmetico-imagem.ts`: `action` com `requireAdmin`, lê `arquivo` e `pasta`, responde JSON `{ url }` ou `{ erro }` com `Cache-Control: no-store`
   (molde: `routes/admin/quarto-imagem.ts`). Rota `route("cosmeticos/imagem", ...)` antes do `"*"`.
3. `EditorMoldura.tsx`: seção Imagem (botão "Enviar imagem" → fetch na rota; ao voltar, preenche o `image_url` escondido do formulário) e seção
   Encaixe: 4 controles `range` + número (`scale` 80–200, passo 1; `x` e `y` −30–30, passo 0,5; rotação −180–180, passo 1) com botão "Voltar ao padrão"
   (138/0/0/0). Prévia ao vivo com `AvatarMoldura` (`app/components/visual/AvatarMoldura.tsx`) em 40, 104 e 128 px sobre a foto de exemplo
   (usar a mesma imagem de exemplo que a `/loja` usa no provador; se não houver, `/logo-192.png`).
4. Nova moldura: botão no cabeçalho abre o editor vazio com campo `id` (`^[a-z0-9-]{3,60}$`, único; erro "Esse id já existe"), imagem obrigatória.
   Duplicar: abre o editor com tudo copiado, id `<id>-copia`, nome "<nome> (cópia)", `active = 0`.
5. Apagar: botão só aparece com `donos = 0`; `Confirmar` "Apagar “X”? Ninguém tem esta moldura, então ela some de vez." O servidor confere de novo
   (`donos > 0` → erro 409 "Alguém já tem esta moldura. Desligue “À venda” em vez de apagar."). Também recusa apagar a moldura usada em `level_rewards.grant_frame_id`.
6. Testes: `tests/imagem-cosmetico.test.ts` (PNG transparente sai idêntico byte a byte; GIF animado aceito; JPG recusado; 300×200 recusado; > 2 MB recusado;
   mesma imagem 2× = mesma URL) e `tests/admin-loja-db.test.ts` (criar, id repetido, duplicar nasce desligada, apagar com dono recusado, `admin_log` gravado).
- *Pronto:* criar uma moldura de teste com PNG, ajustar o encaixe e ver a prévia mudar ao vivo; ligar "À venda" e vê-la na `/loja` (prévia do admin); apagar.

### Fatia 3 — "Quem tem": ver, dar e tirar (P/M)
1. Servidor: `donosDe(tipo, id, pagina)` (tipos: `moldura`, `emblema` de nick, `especial`) → até 30 por página: foto, nome, `@`, desde quando,
   `price_paid`, "usando". `darItem(tipo, id, username)`: acha a conta por `@` (sem `@` também), `INSERT IGNORE` na tabela de posse (`price_paid = 0`;
   especial: `user_custom_emblems` com `randomUUID()` e `is_equipped = 0`), `notificar(conn, userId, { type: "presente", message: "Você ganhou <tipo> “<nome>”.", link: "/loja?ver=meus" })`
   (ver pergunta 2), `limparVisual(userId)`, `log(userId, "loja_dar", { tipo, id })`. Já tem → resposta "@x já tem". `tirarItem` = apaga a posse, limpa o equipado
   (`equipped_frame_id`/`equipped_nick_emblem` = NULL; especial: remove do JSON `equipped_custom_emblem_ids`), `limparVisual`, `log(userId, "loja_tirar", ...)`. Tudo numa transação.
2. `app/routes/admin/cosmetico-donos.ts`: GET `?tipo&id&p` (lista) e POST `intent=dar|tirar` (JSON). Rota `cosmeticos/donos`.
3. `JanelaDonos.tsx` (usa `Janela`): título "Quem tem “X”", campo `@usuário` + `Botao` primário "Dar", lista com "Tirar" por linha (`Confirmar`:
   "Tirar “X” de @y? Se estiver usando, volta ao padrão."), "Carregar mais".
4. Em Molduras, "N pessoas têm" vira botão que abre a janela.
5. Testes de banco: dar (posse + notificação + log), dar de novo (não duplica), tirar quem estava usando (equipado vira NULL), `@` inexistente → erro.
- *Pronto:* dar a moldura de teste à própria conta → aparece no sino e na `/loja` "Meus itens"; tirar → some do perfil em até 60 s.

### Fatia 4 — Emblemas (M)
1. Servidor: `listarEmblemasNick()` (`cosmetic_items` `kind='emblema'` + donos/usando/vendas30 de `user_nick_emblems` e `user_equipped`),
   `salvarCosmetico(kind, id, dados)` genérico (preço, moeda, ativo, ordem, nível, promo, período, `label`, `tint`; `value` só de uma lista fechada:
   chaves de `ICONES_EMBLEMA` em `app/lib/visual.ts`), `listarPersonalizados()` (+ donos e "mostrando" via `equipped_custom_emblem_ids`),
   `salvarPersonalizado`, `criarPersonalizado` (`randomUUID()`), `moverPersonalizado`, `apagarPersonalizado` (só sem donos e se não for o
   "Um ano de Anime Profile", que o check-in usa por nome em `app/server/economia/checkin.server.ts`; também bloquear **renomear** esse).
   `validarCosmetico` e `validarPersonalizado` em `admin-regras.ts` (nome 2–40, emoji até 8 caracteres **ou** imagem, descrição até 200; `tint` `#rrggbb`).
2. `EditorCosmetico.tsx` (genérico por `kind`; hoje só usado com `emblema`): prévia com `NomeVisual`/`EmblemaNick` no nome "Seu nome"
   nos dois temas lado a lado; seletor de ícone em grade de 8 colunas com os ícones de `ICONES_EMBLEMA`; campo `tint` com `<input type="color">` + texto.
3. `EditorEmblemaPersonalizado.tsx`: nome, descrição, emoji **ou** imagem (envio pela rota da fatia 2 com `pasta=emblemas`), prévia em 18 e 32 px.
4. `app/routes/admin/emblemas.tsx` com `Abas`: **Personalizados** (padrão) e **Da Loja** (`?aba=loja`), busca `?busca=`. "Quem tem" usa a `JanelaDonos`
   (tipos `especial` e `emblema`).
5. `routes.ts`: `route("emblemas", ...)`. `admin-nav.ts`: Emblemas `pronto: true`. `tests/admin-nav.test.ts`: `construcao` = `["Receita"]`; Economia pronta + "Emblemas"; lista de prontos + "Emblemas".
6. Testes: regras (emoji e imagem vazios → erro; ícone fora da lista → erro) e banco (criar, ordem, apagar com dono recusado, "Um ano" protegido).
- *Pronto:* criar um emblema personalizado com emoji, dar à própria conta, equipá-lo na `/loja` e vê-lo ao lado do nome; mudar o preço de "Estrela" e ver na `/loja` em até 60 s.

### Fatia 5 — Receita: moedas agora (M)
1. `admin-regras.ts`: `ORIGENS_MOEDA: Record<string, { rotulo: string; grupo: "ganho" | "gasto" }>` com os `source` da seção Contexto
   (ex.: `checkin` "Check-in", `checkin_bau` "Baú do check-in", `missao` "Missões", `laco*` "Laços do quarto", `loja` "Loja de perfil",
   `loja_quarto` "Móveis do quarto", `pacote` "Pacotes de figurinha", `save_compra` "Proteção de sequência", `admin` "Ajuste do painel");
   origem desconhecida → rótulo = o próprio `source`.
2. `receita.server.ts`: `fluxo(periodo)` com `periodo` ∈ 7/30/90/tudo: por moeda (`ap`, `rubi`) e `source`, `SUM(delta>0)` e `SUM(delta<0)`
   (uma consulta `GROUP BY currency, source`); `serie(periodo)` AP por dia (entrou × saiu; "tudo" agrupa por mês); `circulacao()` = `SUM(ap_coins)`, `SUM(rubis)`,
   contas com saldo > 0; `premiumAtivo()` = `wallets` com `premium_until > NOW()` por `premium_plan`; `maisVendidos(periodo)` = top 10 itens da Loja de perfil
   (`user_profile_frames`, `user_nick_emblems`, `user_name_colors`, `user_cosmetics` com `price_paid > 0`, e nas 3 primeiras `imported_at IS NULL`) com nome do catálogo, vendas e AP.
   Cache de 60 s por período (`cached`).
3. `GraficoFluxo.tsx`: barras SVG sem biblioteca (molde de `app/visitas/ui/Grafico.tsx`): por dia, barra de "entrou" (`--ok`) e "saiu" (`--brand`) lado a lado,
   dica ao passar o mouse/tocar ("12/12: entraram 4.320 AP, saíram 1.900 AP"), tabela alternativa em `<details>` "Ver em tabela".
   `ListaFluxo.tsx`: lista com rótulo, valor e barra fina proporcional (`h-1.5 rounded-full bg-sunken` + preenchimento `bg-ok` ou `bg-brand`).
4. `app/routes/admin/receita.tsx` (seção 1 do Design). `routes.ts`: `route("finances", "routes/admin/receita.tsx")`. `admin-nav.ts`: Receita `pronto: true` e desc nova.
   `tests/admin-nav.test.ts`: `construcao` = `[]`; Economia pronta com os 7 itens; lista de prontos completa; o grupo "Em construção" some (conferir `AdminNav`, já trata `length > 0`).
5. `tests/receita-db.test.ts`: com 3 operações semeadas (check-in +100 AP, loja −50 AP, pacote −2 Rubis), `fluxo("7")` devolve os totais certos por origem; origem desconhecida aparece com o `source`.
- *Pronto:* `/admin/finances` mostra AP entrando por check-in/missões e saindo pela loja/pacotes; a soma "entrou − saiu" bate com `SELECT SUM(delta) FROM wallet_ledger WHERE currency='ap' AND created_at >= ...`.

### Fatia 6 — Receita: histórico em reais do site antigo (P/M)
1. `receita.server.ts`: `historicoReais(periodo)` sobre `rubi_purchases`: pagas = `status IN ('paid','completed','succeeded','approved','partially_refunded','refunded')`
   (mesma lista de `app/server/admin/usuarios.server.ts` + reembolsadas); líquido = `amount_cents − refunded_amount_cents`; vendas, compradores, ticket médio,
   reembolsos (valor e quantidade), por `description` (pacote), por mês, Rubis vendidos, e `premium_rubi_activations` por plano. Período conta **para trás a partir
   de 15/11/2026** (a data da última compra importada), não de hoje; padrão "Tudo".
2. Lista de compras paginada (20), filtro de situação (Todas, Pagas, Reembolsadas, Outras) e busca por `@`/nome (`?s=&q=&p=`), link para `/admin/users/:id`.
3. "Baixar CSV": resource route `?csv=1` no mesmo `loader` (cabeçalho `Content-Disposition`), colunas Data, Pessoa, Item, Situação, Valor (R$), Reembolso (R$), Líquido (R$), Rubis;
   separador `;` e vírgula decimal (Excel pt-BR).
4. Teste de banco: compra paga + reembolso parcial → líquido certo; compra `pending` fora da receita.
- *Pronto:* os totais batem com `SELECT SUM(amount_cents - refunded_amount_cents) FROM rubi_purchases WHERE status IN (...)`; o CSV abre no Excel com acentos.

### Fatia 7 — Docs (P)
`README.md` (status e próximos passos), `decisoes.md`, nota em `plano-loja-coins.md` (fatia 6 feita por este plano), `design.md` se surgir padrão novo (`Janela`, `GraficoFluxo`).

## Design

### Direção visual
Mesmo painel de hoje (kit `app/components/admin/ui.tsx`, tokens de `app/app.css`): cartões brancos de borda fina, vermelho só em ação/ativo, números
`tabular-nums`. Referência: as telas do antigo, mas **sem ícone em cada número** e sem gradiente. Evitar: tabelas largas com 10 colunas, cores de
raridade gritantes, gráfico de biblioteca. O olho vê primeiro **a imagem do item** (Molduras/Emblemas) ou **o fluxo do período** (Receita); depois o
estado (à venda, quem tem); por último as ações.

### Tokens (já existem; não criar novos)
- Texto `text-ink` / `text-ink-soft`; bordas `border-line`; fundo de cartão `bg-surface`; áreas rebaixadas `bg-sunken`.
- Ação/ativo `--brand` (#c2352b claro · #c94a40 escuro). AP: `--coin` (#946200 · #ffb330) sobre `--coin-soft`. Rubis: `--ruby` (#b4232c · #ea5a62) sobre `--ruby-soft`.
  Entrou: `--ok` (#1f7a4d · #4cc98f). Avisos: `--warn`, `--info`.
- Raridade como `Selo`: raro = `info`, épico = tom próprio `bg-[color-mix(in_srgb,#7e22ce_12%,transparent)] text-[#7e22ce] dark:text-[#c084fc]`, lendário = `aviso`.
- Títulos com o `Cabecalho` (1.75 rem, 800). Raios: cartões 14 px (`Cartao`), miniaturas 12 px. Espaço entre blocos `space-y-5`.

### Molduras (`/admin/molduras`)
1. `Cabecalho` "Molduras", desc "Catálogo da Loja: imagem, encaixe no avatar, preço, quem tem e quem usa.", ação `Botao` primário `Plus` "Nova moldura" (a partir da fatia 2).
2. Faixa de 4 `Numero` (`grid grid-cols-2 lg:grid-cols-4 gap-3`): **"Na Loja agora"** (`escuro`, sub "N em promoção" se houver), "No catálogo", "Pessoas usando uma", "Vendas em 30 dias" (sub "X AP").
3. Barra de filtro: `Abas` Comuns · Especiais · Animadas · Eventos · Por nível (com `n`), `?aba=`; à direita, busca (procura em todas, `?busca=`) e `select` de ordem
   (Ordem da Loja · Mais pessoas têm · Mais usadas · Mais vendidas em 30 dias · Sem vendas primeiro), `?ordem=`. No celular, busca e ordem dentro de `FiltrosCelular`.
4. Texto de ajuda `text-[0.8rem] text-ink-soft`: "Desligar “À venda” tira da Loja sem tirar de quem já tem." + nas abas Eventos/Por nível, como se ganha.
5. Grade de cartões `grid gap-3 md:grid-cols-2 xl:grid-cols-3`. Cartão (`rounded-[14px] border border-line bg-surface p-4 flex gap-4`):
   - Esquerda: `AvatarMoldura` 72 px com folga `p-3` (a moldura passa da foto) sobre `bg-sunken rounded-xl`.
   - Meio: nome `font-semibold truncate`; anime `text-[0.8rem] text-ink-soft`; linha de selos (tipo, raridade, "Animada" se GIF, preço com cor da moeda e
     riscado quando em promoção); selos de período ("À venda até 20/12", "Agendada para 01/01", "Venda encerrada") em `Selo` `aviso`/`neutro`;
     linha "**N pessoas têm** · M usando · K vendas em 30 dias" (o "N pessoas têm" é botão sublinhado no hover, abre `JanelaDonos`).
   - Direita (coluna): `Interruptor` "À venda" (some nas abas Eventos/Por nível); embaixo, botões só-ícone 36 px com `aria-label`: subir, descer (só com ordem da Loja e sem busca),
     editar, duplicar, apagar (só sem donos, ícone em `text-brand`).
   - Cartão fora da Loja (desligado ou período encerrado) com `opacity-60`; hover `border-ink/20`; foco visível no anel padrão.
   - Vazio: `Vazio` "Nenhuma moldura aqui." Carregando: não há (loader do servidor). Erro do `action`: `Aviso tom="erro"` no topo da lista.
6. Editor (`Janela`, `w-[min(56rem,calc(100vw-2rem))]`, no celular ocupa a tela): 2 colunas a partir de `md` (`grid md:grid-cols-[1fr_18rem] gap-5`).
   Esquerda, em blocos com título `text-[0.75rem] font-bold uppercase tracking-[0.08em] text-ink-soft`: **Identidade** (id só na criação, nome, anime, descrição),
   **Venda** (categoria, raridade, preço + moeda, nível, ordem), **Período e promoção**, **Imagem**, **Encaixe**. Direita, presa no topo (`md:sticky md:top-0`):
   prévias 128, 104 e 40 px em `bg-sunken rounded-xl p-4`, alternador claro/escuro da prévia. Rodapé: "Cancelar" e "Salvar" (primário, `ocupado` ao enviar); erro por campo
   em `text-[0.8rem] text-brand` abaixo do campo; aviso "N pessoas têm esta moldura: a imagem nova vale para todas" quando muda a imagem de uma com donos.

### Emblemas (`/admin/emblemas`)
- `Cabecalho` "Emblemas", desc "Ao lado do nome: os personalizados (dados pelo painel) e os vendidos na Loja.", ação "Novo emblema" só na aba Personalizados.
- 3 `Numero` por aba. Personalizados: **"Entregues"** (`escuro`), "Emblemas", "Mostrando agora". Da Loja: **"Na Loja agora"** (`escuro`), "Mostrando agora", "Vendas em 30 dias".
- `Abas` Personalizados · Da Loja; busca à direita.
- Personalizados: grade `md:grid-cols-2`; cartão com glifo 48 px em `bg-sunken rounded-xl` (imagem ou emoji), nome + selo "Dava papel X no antigo" (se `grants_role`),
  descrição em 2 linhas, "N pessoas têm · M mostrando" (botão → `JanelaDonos`); à direita subir/descer/editar/apagar.
- Da Loja: grade `sm:grid-cols-2 xl:grid-cols-3`; cartão com `EmblemaNick` 28 px em `bg-sunken`, nome, preço (moeda) ou "Prêmio do nível N", selo "Animado" se `animada`,
  linha de donos; `Interruptor` "À venda" e editar.

### Receita (`/admin/finances`)
1. `Cabecalho` "Receita", desc "O que entra e sai de AP Coins e Rubis, e as vendas do site antigo."
2. `Aviso tom="info"`: "O pagamento ainda não está ligado no site novo, então não há venda em reais desde 15/11. Os valores em R$ abaixo são do site antigo."
3. **Seção "Moedas agora"**: controle segmentado 7 dias · 30 dias · 90 dias · Tudo (`?periodo=`, padrão 30; pílulas `h-9 rounded-full`, ativa `bg-ink text-surface`).
   - 4 `Numero`: **"AP que entraram"** (`escuro`), "AP gastos", "Saldo do período" (entrou − saiu, com sinal; sub "moedas novas em circulação" ou "mais gasto que ganho"),
     "Rubis gastos".
   - `Cartao` "AP por dia" com `GraficoFluxo` (altura 220 px; legenda "Entraram" verde e "Saíram" vermelho).
   - 2 colunas `lg:grid-cols-2`: `Cartao` "De onde vieram" e `Cartao` "Para onde foram", cada um com `ListaFluxo` (AP; Rubis em bloco abaixo se houver).
   - 2 colunas: `Cartao` "Mais vendidos com AP" (`Tabela`: Item · Tipo · Vendas · AP) e `Cartao` "Em circulação" (AP total, Rubis total, contas com saldo,
     Premium ativo por plano: "Bronze 2 · Prata 1 · Ouro 0", com nota "herdados do site antigo").
4. **Seção "Site antigo (até 15/11)"**, separada por `mt-10` e título `text-[1.25rem] font-extrabold` + `Selo` "Histórico":
   - Mesmo controle de período (contado a partir de 15/11; padrão Tudo).
   - 5 `Numero` sem `escuro`: Receita líquida (R$), Vendas, Compradores (sub "N compraram mais de 1 vez"), Ticket médio, Reembolsos (sub "N compras").
   - `Cartao` "Receita por mês" (`GraficoFluxo` em modo de uma série, cor `--brand`).
   - 2 colunas: "Pacotes" (`ListaFluxo` em R$) e "Planos ativados com Rubi" (Bronze/Prata/Ouro, ativações e Rubis).
   - `Cartao` "Compras" com filtro, busca, `Tabela` (Pessoa · Item · Data · Situação (`Selo`) · Líquido) e paginação; ação "Baixar CSV" (`Botao` secundário `Download`).
   - Vazio (sem compras importadas): `Vazio` "Nenhuma venda importada do site antigo."

### Comportamento em celular e tela larga
- 390 px: números em 2 colunas; cartões de item em 1 coluna; ações do cartão numa linha abaixo do conteúdo; `Janela` em tela cheia com rodapé fixo; `Tabela` vira cartões (já faz).
- 1440 px: conteúdo limitado pela casca do painel (`max-w-[1200px]`); grade de 3 colunas em Molduras e Emblemas da Loja.

## Riscos e cuidados
- Rotas novas **antes** do `route("*", ...)` em `app/routes.ts`, senão caem no "em construção". `useFetcher`/`Form` para o próprio endereço: React Router usa o `routePath` (sufixo `.data`).
- **Nunca confiar em preço do navegador** fora do painel; aqui é o admin, mas ainda assim validar no servidor (`admin-regras.ts`).
- Imagem: não converter PNG/GIF (perde transparência/animação); não apagar arquivos antigos (outra moldura ou o histórico podem apontar para ele).
- "Um ano de Anime Profile" é procurado **pelo nome** no check-in: não deixar apagar nem renomear.
- `level_rewards.grant_frame_id`/`grant_nick_emblem_id` apontam para itens: não deixar apagar esses.
- `wallet_ledger` só tem o site novo (desde 06/12); o histórico importado de Rubis (`rubi_ledger`) não entra no fluxo para não misturar épocas.
- Valores em centavos: formatar com `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })` só na tela.
- Testes de banco: rodar de `C:\` maiúsculo (com `c:\` o Vitest falha com "reading 'config'"). `npm run build` antes de cada push; commit + push ao fim de cada fatia.
- Nada de migration; se surgir necessidade, o próximo número livre é **060** e é aplicado pelo Claude (deploy + log do Coolify).

## Como verificar
- `npx tsc --noEmit` (ou `npm run typecheck`), `npx vitest run tests/admin-nav.test.ts tests/admin-loja-regras.test.ts tests/admin-loja-db.test.ts tests/imagem-cosmetico.test.ts tests/receita-db.test.ts` a partir de `C:\Users\...`, `npm run build`.
- No navegador (logado como admin), em 1440 e 390 px, claro e escuro:
  - `/admin/molduras`: abas com contagens, cartões com a moldura bem encaixada; editar uma, mudar o encaixe e ver as 3 prévias; "À venda" desligado → some da `/loja`.
  - `/admin/emblemas`: as duas abas; criar, dar à própria conta, ver no perfil (com a Loja "Para mim").
  - `/admin/finances`: aviso de pagamento no topo; gráfico com barras; "Site antigo" com os totais; CSV abre no Excel.
  - A barra lateral do painel não tem mais "Em construção".
- `SELECT action, detail FROM admin_log ORDER BY id DESC LIMIT 5` mostra `loja_item`, `loja_dar`, `loja_tirar`.

## Perguntas em aberto (sem resposta, vale a recomendada)
1. **Cores do nome:** recomendado **ficar fora** destas telas e entrar na futura tela Personalização (fatia 7 do plano de personalização), que reaproveita o
   `EditorCosmetico`. Alternativa: 3ª aba "Cores" em Emblemas agora (+ P).
2. **Avisar quem recebe um item dado pelo painel:** recomendado **sim**, no sino ("Você ganhou a moldura X"). Alternativa: dar em silêncio.
3. **Emblemas que davam papel no antigo (`grants_role`):** recomendado **não dar papel** no site novo (papéis só em Usuários, mais seguro). Alternativa: replicar o antigo.
4. **Apagar emblema personalizado que alguém tem:** recomendado **não** (só sem donos; para retirar, "Tirar" um por um). Alternativa: como no antigo, apagar de todos digitando o nome.
5. **Receita em reais:** recomendado **mostrar o histórico do antigo** numa seção separada. Alternativa: a tela só com moedas até o pagamento voltar.
6. **Molduras animadas (GIF):** recomendado **aceitar** PNG/WebP/GIF até 2 MB, sem converter. Alternativa: só PNG/WebP estáticos.
