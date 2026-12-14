# Plano: AP Coins e Loja de perfil (molduras, cores do nome, emblemas e avatar)

Plano temporário, escrito em 2026-12-08 pelo planejador. Decisão do dono do mesmo dia: **Coins e Loja primeiro; Figurinhas por
último** (o sistema Figurinhas já está construído e fica fechado/como está até depois). Próxima migration livre: **035**.

## Objetivo

Quem tem conta passa a **ganhar AP Coins** (check-in, níveis, já no ar) e **gastar na Loja** (`/loja`) para personalizar o perfil:
moldura em volta da foto, cor do nome, emblema ao lado do nome e, numa fatia posterior, roupas do avatar. Comprar e equipar passam
pela porta única da carteira; o visual equipado aparece no perfil público, nos comentários e no cartão da conta.

## Contexto (o que existe hoje)

### No site novo

| Peça | Situação | Onde |
|---|---|---|
| Saldo | `wallets.ap_coins` / `rubis` (importados de 15/11) | migration 019 |
| Ganhar AP | Check-in (porta única), recompensas de nível (`level_rewards`, pagas na mesma transação), álbum completo | `app/server/economia/checkin.server.ts`, `niveis.server.ts`, `carteira.server.ts` |
| Porta única | `operacao(userId, kind, idemKey, regra)`: carteira `FOR UPDATE`, `economy_ops.idem_key` única, `wallet_ledger`, `SaldoInsuficiente`, `ErroEconomia` | `app/server/economia/carteira.server.ts` |
| Catálogo de molduras | `profile_frames` **no banco** (importado, com imagem copiada para `/media/cosmeticos/frames/...` quando o arquivo existia): `price`, `currency` (`coins`/`rubis`), `tier` (`raro`/`epico`/`lendario`), `category` (`comum`/`especial`/`animada`/`evento`), `level_required`, `active`, `sort_order`, período de venda, promoção, encaixe (`scale`, `offset_x`, `offset_y`, `rotation`) | migration 020 |
| Catálogo de cores do nome e emblemas de nick | **Não existe no banco.** No antigo eram listas fixas no código (`name-colors.ts`, `nick-emblems.ts`) | falta (migration 035) |
| Emblemas personalizados | `custom_emblem_templates` (dados pelo painel/eventos; o marco de 365 dias do check-in já entrega um) | migration 020 |
| Posse | `user_profile_frames`, `user_name_colors`, `user_nick_emblems` (com `price_paid`, `unlocked_at`), `user_custom_emblems` | migration 020 (importadas) |
| Equipado | `user_equipped` (uma linha por conta): `equipped_frame_id`, `equipped_name_color`, `equipped_nick_emblem`, `equipped_custom_emblem_id`, `equipped_custom_emblem_ids` (JSON) | migration 020 (importada; "equipado sem ter" foi só avisado na importação) |
| Itens de nível | `level_rewards.grant_frame_id` (nível 20 `veteran-crest`), `grant_name_color_id` (25 `lvl-prestige`), `grant_nick_emblem_id` (30 `lvl-legend`); `pagarNiveisPendentes` já grava a posse com `INSERT IGNORE` | `niveis.server.ts` linhas 20-22 |
| Onde aparece hoje | **Em nenhum lugar público.** Só a ficha `/admin/users/:id` lista o que cada um tem e o que usa. O plano do Meu perfil deixou molduras/emblemas "para a loja" | `app/server/admin/usuarios.server.ts` 219-236 |
| Topo e faixa do dono | AP Coins só com o sistema **Loja** visível; Rubis com **Premium**; a chama com **Check-in**. Na `FaixaDono` o chip de AP leva a `/figurinhas` | `EconomiaTopo.tsx` linha 16, `FaixaDono.tsx` linhas 63-76 |
| `/loja` | Em `FEATURE_SOON` (`app/routes.ts` linha 24) → página "volta em breve"; sistema `loja` com `telaExiste: false`, desligado | `app/lib/sistemas.ts` linha 89 |
| Painel | Molduras, Emblemas e Receita "em construção" | `app/lib/admin-nav.ts` linhas 73-75 |
| Avatar | "Foto do perfil" = `profiles.avatar_url` (envio grátis em Editar perfil), com o **retrato do boneco** (`avatars.face_url`) como reserva. O **boneco** do Quarto Otaku tem roupas em `world_items` (`kind = 'vestivel'`) com `price`, `currency` e `starter` (kit grátis) e posse em `world_inventory` (`source` aceita `loja`) | `perfil.server.ts` linha 97, migrations 023 e 025 |

### No site antigo (`../animeprofile-old`)

- **`/loja`** (`src/routes/loja.tsx`): 3 seções (Molduras · Cores do nome · Emblemas no nick), filtro por categoria (Comuns, Especiais,
  Animadas, Evento), filtro "Tudo · Posso comprar · Meus itens", **provador** (lateral fixa no computador; barra de baixo no celular),
  e em cada cartão: prévia, preço, Comprar / Equipar / Remover. Os itens comprados ficavam equipáveis na própria loja.
- **Regras** (`src/lib/shop.ts` + funções `purchase_*`): estados `equipped`, `owned`, `level-locked`, `level-reached`, `login`,
  `affordable`, `too-expensive`; **desconto Premium** na compra: Bronze 10%, Prata 25%, Ouro 50% (arredondado para baixo); moldura só
  à venda se ativa, categoria `comum|especial|animada`, sem nível e dentro do período; promoção com prazo; "já tem" não cobra de novo.
- **Falha do antigo que não repetimos:** `purchase_name_color` e `purchase_nick_emblem` **recebiam o preço do navegador**. No novo o
  preço vem sempre do banco.

**Catálogo do antigo (valores do código; o banco pode ter mudado as molduras pelo painel, conferir no passo 1.1):**

| Tipo | Vendável em AP Coins (entra agora) | Só Rubis (fica de fora agora) | De nível (não vendável) |
|---|---|---|---|
| Molduras (raridade `tier`) | 12 "Estilo fofo/aventura", todas `raro`, categoria comum: Folhas da Primavera 15.000 · Doces Corações 17.000 · Neve de Inverno 18.000 · Soneca do Gatinho 19.000 · Hora da Festa 20.000 · Lua & Nuvens 21.000 · Brilho Estelar 22.000 · Borboletas Lilás 23.000 · Outono Encantado 24.000 · Jardim de Vagalumes 24.000 · Chapéu de Palha 25.000 · Café Doce 25.000 | 12 de anime, categoria especial: Chamas Piratas 4 · Modo Chakra 4 (raro); Respiração da Flor, Energia Amaldiçoada, Caderno da Morte, Plus Ultra, Ceifador de Almas, Licença Hunter, Olho Geass, Cosmo de Bronze 7 (épico); Aura Super Saiyajin, Asas da Liberdade 10 (lendário). Mais as "animadas" que existirem no banco | Brasão de Veterano (`veteran-crest`, nível 20, lendário) |
| Cores do nome | 8 sólidas: Rosa Sakura, Âmbar, Esmeralda, Céu Azul 500 · Violeta, Carmesim 700 · Ouro, Ciano Elétrico 900 | 6 degradês: Pôr do Sol, Oceano 30 · Neon, Fogo Vivo 40 · Galáxia, Ouro Real 60 | Prestígio (`lvl-prestige`, nível 25) |
| Emblemas de nick | 9: Brilho, Estrela, Coração, Folha, Floco 300 · Sol, Lua, Gatinho, Fantasminha 400 | 9: Chama, Raio, Espada 20 · Caveira, Escudo, Foguete 30 · Varinha 40 · Gema 50 · Coroa 60 | Lenda (`lvl-legend`, nível 30) |
| Emblemas personalizados | — (nunca foram vendidos; dados pelo painel, eventos e o marco de 365 dias) | — | — |

Ritmo de ganho para dar escala: o check-in paga 60 a 350 AP por dia (cerca de 6.000 por ciclo de 30 dias, sem baú nem níveis).
Uma cor custa 1 a 3 dias; um emblema 1 a 2 dias; uma moldura de 2,5 a 4 ciclos.

## Decisões deste plano (recomendadas; as do dono estão em "Perguntas")

| Ponto | Decisão | Por quê |
|---|---|---|
| Visibilidade dos AP Coins | Saldo de AP aparece se **Check-in, Figurinhas ou Loja** estiver visível; Rubis seguem **Premium** | AP se ganha no check-in desde já; esconder o saldo enquanto a Loja não abre não faz sentido |
| Destino do chip de AP | Loja visível → `/loja`; senão Figurinhas → `/figurinhas`; senão `/check-in` | Leva ao lugar onde dá para gastar (ou ganhar) |
| Catálogo de cores e emblemas | Tabela nova `cosmetic_items` (migration 035), semeada com as 34 do antigo (mesmos ids) | "Todo valor vem do banco, editável no painel" (regra da etapa 2); os ids já estão na posse importada |
| Molduras | Continuam em `profile_frames` (já tem tudo) | Nada a migrar |
| O que se vende agora | Só itens com `currency = 'coins'`, ativos, sem `level_required`, categoria ≠ `evento`, dentro do período e (molduras) com imagem em `/media/` | Rubis e Premium ficam para a etapa do pagamento |
| Itens em Rubis que a pessoa já tem | Aparecem em "Meus itens" e podem ser usados | São dela (comprados no antigo) |
| Desconto Premium | Mantido (10/25/50%), valores em `economy_config` | Quem pagou Premium no antigo ainda tem prazo; mesma regra do antigo |
| Comprar | `operacao` com chave `loja:<user>:<pedido>`; preço do banco; `precoVisto` diferente → 409; já tem → não cobra; caixa "Usar agora" marcada por padrão equipa na mesma transação | Atômico, sem cobrança dupla, um clique a menos |
| Equipar | Fora da carteira (não mexe em saldo), transação curta que confere a posse no servidor | Nada vem do cliente além do id |
| Slots | 1 moldura · 1 cor · 1 emblema de nick · até 3 emblemas especiais | Como o antigo (nick + lista de especiais) |
| Onde equipar | **Na própria `/loja`** (cartão "Seu visual" + filtro "Meus itens"); Editar perfil e a faixa do dono só levam até lá | Um lugar só, igual ao antigo; provar e usar na mesma tela |
| Onde o visual aparece | Perfil público (moldura, cor, emblemas), comentários (cor e emblemas, sem moldura), cartão da conta no menu (cor). Topo de 32 px: sem moldura | Moldura em avatar pequeno fica ilegível |
| Exibição atrelada à Loja | O visual equipado só aparece no site quando o sistema Loja está aberto (para todos; o admin vê na prévia) | Abre em etapas, como o resto; nada muda no ar antes da hora |
| `/pagamentos` e `/rubi` | Passam do sistema Loja para o **Premium** | Abrir a Loja para todos não pode abrir páginas "volta em breve" de Rubis |
| Avatar | "Avatar" vendável = **roupas e acessórios do boneco** do Quarto Otaku (fatia 8, depois). A foto do perfil continua grátis | É o único "avatar" com itens; já tem preço, kit grátis e inventário |
| Painel | Molduras e Emblemas viram telas simples de preço/ativo/ordem (e encaixe das molduras); Receita fica em construção | Precisa ajustar preço sem migration; Receita é de Rubis |

## Arquivos afetados

**Novos**
- `db/migrations/035_loja.sql`
- `app/lib/loja/regras.ts` (puro: `aVenda`, `precoFinal`, `estadoItem`, `descontoPremium`, `TIPOS`)
- `app/lib/visual.ts` (puro: `estiloCor`, `estiloMoldura`, `sobraMoldura`, `ICONES_EMBLEMA`)
- `app/lib/economia/visibilidade.ts` (puro: `apVisivel`, `destinoAp`)
- `app/server/loja/catalogo.server.ts` (`catalogoLoja()` com cache de 60 s, `limparCatalogo()`)
- `app/server/loja/loja.server.ts` (`estadoLoja`, `comprarItem`, `equipar`)
- `app/server/loja/visual.server.ts` (`visuaisDe(userIds)` com cache de 60 s por conta, `limparVisual(userId)`)
- `app/routes/loja.tsx` (loader + action)
- `app/components/visual/AvatarMoldura.tsx`, `NomeVisual.tsx`, `EmblemaNick.tsx`
- `app/components/loja/CartaoItem.tsx`, `PainelVisual.tsx`, `ConfirmarCompra.tsx`, `FiltrosLoja.tsx`, `EmblemasEspeciais.tsx`
- `app/routes/admin/molduras.tsx`, `app/routes/admin/emblemas.tsx`, `app/server/loja/admin-loja.server.ts`
- `tests/loja-regras.test.ts`, `tests/loja-db.test.ts`, `tests/visibilidade-ap.test.ts`

**Alterados**
- `app/components/layout/EconomiaTopo.tsx`, `app/components/perfil/FaixaDono.tsx` (fatia 0)
- `app/lib/economia/config-chaves.ts` (chaves `loja.*`) e `tests/economia-config.test.ts` (ler 029 **e** 035)
- `app/routes.ts` (tirar `loja` de `FEATURE_SOON`; rota `loja`; rotas do painel), `server-app.js` linha 54 (`loja` na regex `no-store`)
- `app/lib/sistemas.ts` (Loja: `rotas: ["/loja"]`, `arquivos: ["routes/loja.tsx"]`, `telaExiste: true`, desc; Premium ganha `/pagamentos`, `/rubi`), `app/lib/nav.ts` (USER_MENU "Pagamentos" → `sistema: "premium"`), `tests/sistemas.test.ts`
- `app/server/sistemas/sistemas.server.ts` (`sistemaAbertoPara`)
- `app/server/perfil/perfil.server.ts` + `app/components/perfil/CabecalhoPerfil.tsx` + `app/routes/perfil-publico.tsx`
- `app/server/comentarios/leitura.server.ts` + `app/components/comentarios/ItemComentario.tsx`
- `app/routes/api.eu.ts` + `app/components/layout/UserMenu.tsx` (cartão da conta)
- `app/routes/configuracoes.tsx` (ou o arquivo da aba Perfil) — seção "Visual" com link
- `app/lib/admin-nav.ts` (Molduras e Emblemas `pronto: true`), `app/server/admin/usuarios.server.ts` (rótulo "Loja" no extrato)
- Docs: `README.md`, `decisoes.md`, `banco-de-dados.md` (035), `design.md` (Loja e visual)

## Migration 035 (fatia 1)

```sql
-- 035: loja de perfil (docs/plano-loja-coins.md). Catálogo de cores do nome e emblemas de nick (no antigo eram fixos no
-- código; mesmos ids que a posse importada usa). Molduras continuam em profile_frames. Valores da loja em economy_config.
CREATE TABLE IF NOT EXISTS cosmetic_items (
  kind VARCHAR(8) CHARACTER SET ascii NOT NULL,          -- cor | emblema
  id VARCHAR(64) CHARACTER SET ascii NOT NULL,
  label VARCHAR(80) NOT NULL,
  category VARCHAR(10) NOT NULL,                         -- comum | especial | evento
  price INT UNSIGNED NOT NULL DEFAULT 0,
  currency VARCHAR(6) CHARACTER SET ascii NOT NULL DEFAULT 'coins', -- coins | rubis
  level_required INT NULL,                               -- item de nível: não é vendido
  value VARCHAR(200) NOT NULL,                           -- cor: CSS (#hex ou linear-gradient(...)); emblema: chave do ícone
  value_light VARCHAR(200) NULL,                         -- cor no tema claro (contraste); null = usa value
  tint VARCHAR(7) CHARACTER SET ascii NULL,              -- emblema: cor do ícone (#hex)
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  promo_price INT UNSIGNED NULL,
  promo_until DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (kind, id),
  KEY cosmetic_items_lista (kind, active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('cor','rose','Rosa Sakura','comum',500,'coins',NULL,'#ec4899','#be185d',NULL,10),
  ('cor','amber','Âmbar','comum',500,'coins',NULL,'#f59e0b','#b45309',NULL,20),
  ('cor','emerald','Esmeralda','comum',500,'coins',NULL,'#10b981','#047857',NULL,30),
  ('cor','sky','Céu Azul','comum',500,'coins',NULL,'#3b82f6','#1d4ed8',NULL,40),
  ('cor','violet','Violeta','comum',700,'coins',NULL,'#a855f7','#7e22ce',NULL,50),
  ('cor','crimson','Carmesim','comum',700,'coins',NULL,'#ef4444','#b91c1c',NULL,60),
  ('cor','gold','Ouro','comum',900,'coins',NULL,'#eab308','#a16207',NULL,70),
  ('cor','cyan','Ciano Elétrico','comum',900,'coins',NULL,'#06b6d4','#0e7490',NULL,80),
  ('cor','grad-sunset','Pôr do Sol','especial',30,'rubis',NULL,'linear-gradient(90deg,#f59e0b,#ef4444,#ec4899)','linear-gradient(90deg,#b45309,#b91c1c,#be185d)',NULL,110),
  ('cor','grad-ocean','Oceano','especial',30,'rubis',NULL,'linear-gradient(90deg,#06b6d4,#3b82f6,#a855f7)','linear-gradient(90deg,#0e7490,#1d4ed8,#7e22ce)',NULL,120),
  ('cor','grad-neon','Neon','especial',40,'rubis',NULL,'linear-gradient(90deg,#22d3ee,#a855f7,#ec4899)','linear-gradient(90deg,#0e7490,#7e22ce,#be185d)',NULL,130),
  ('cor','grad-fire','Fogo Vivo','especial',40,'rubis',NULL,'linear-gradient(90deg,#fde047,#f97316,#dc2626)','linear-gradient(90deg,#a16207,#c2410c,#b91c1c)',NULL,140),
  ('cor','grad-galaxy','Galáxia','especial',60,'rubis',NULL,'linear-gradient(90deg,#8b5cf6,#ec4899,#3b82f6)','linear-gradient(90deg,#6d28d9,#be185d,#1d4ed8)',NULL,150),
  ('cor','grad-gold','Ouro Real','especial',60,'rubis',NULL,'linear-gradient(90deg,#fef08a,#eab308,#ca8a04)','linear-gradient(90deg,#a16207,#ca8a04,#854d0e)',NULL,160),
  ('cor','lvl-prestige','Prestígio','evento',0,'coins',25,'linear-gradient(90deg,#38bdf8,#e2e8f0,#38bdf8)','linear-gradient(90deg,#0369a1,#475569,#0369a1)',NULL,200),
  ('emblema','sparkles','Brilho','comum',300,'coins',NULL,'sparkles',NULL,'#e879f9',10),
  ('emblema','star','Estrela','comum',300,'coins',NULL,'star',NULL,'#facc15',20),
  ('emblema','heart','Coração','comum',300,'coins',NULL,'heart',NULL,'#ec4899',30),
  ('emblema','leaf','Folha','comum',300,'coins',NULL,'leaf',NULL,'#34d399',40),
  ('emblema','snow','Floco','comum',300,'coins',NULL,'snowflake',NULL,'#7dd3fc',50),
  ('emblema','sun','Sol','comum',400,'coins',NULL,'sun',NULL,'#fbbf24',60),
  ('emblema','moon','Lua','comum',400,'coins',NULL,'moon',NULL,'#a5b4fc',70),
  ('emblema','cat','Gatinho','comum',400,'coins',NULL,'cat',NULL,'#fdba74',80),
  ('emblema','ghost','Fantasminha','comum',400,'coins',NULL,'ghost',NULL,'#cbd5e1',90),
  ('emblema','flame','Chama','especial',20,'rubis',NULL,'flame',NULL,'#f97316',110),
  ('emblema','zap','Raio','especial',20,'rubis',NULL,'zap',NULL,'#fde047',120),
  ('emblema','sword','Espada','especial',20,'rubis',NULL,'sword',NULL,'#e2e8f0',130),
  ('emblema','skull','Caveira','especial',30,'rubis',NULL,'skull',NULL,'#f1f5f9',140),
  ('emblema','shield','Escudo','especial',30,'rubis',NULL,'shield',NULL,'#67e8f9',150),
  ('emblema','rocket','Foguete','especial',30,'rubis',NULL,'rocket',NULL,'#38bdf8',160),
  ('emblema','wand','Varinha','especial',40,'rubis',NULL,'wand',NULL,'#a78bfa',170),
  ('emblema','gem','Gema','especial',50,'rubis',NULL,'gem',NULL,'#f0abfc',180),
  ('emblema','crown','Coroa','especial',60,'rubis',NULL,'crown',NULL,'#facc15',190),
  ('emblema','lvl-legend','Lenda','evento',0,'coins',30,'medal',NULL,'#fcd34d',200);

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('loja.desconto_bronze_pct', 10), ('loja.desconto_prata_pct', 25), ('loja.desconto_ouro_pct', 50),
  ('loja.limite_minuto', 20), ('loja.max_emblemas_especiais', 3);
```

- Não mexe em `profile_frames`, posse nem `user_equipped`. `wallet_ledger.source` recebe `loja`; `economy_ops.kind` recebe `loja`
  (cabem nas colunas de 30 e 24 caracteres).
- Se o passo 1.1 mostrar preços de molduras diferentes do código antigo, **vale o banco** (não mexer). Se o dono decidir outros
  preços de cores/emblemas antes do deploy, trocar os números do `INSERT` antes de a migration ir ao ar; depois, só pelo painel.

## Regras (servidor; puras em `app/lib/loja/regras.ts`)

```ts
export type TipoLoja = "moldura" | "cor" | "emblema";
export type ItemLoja = { tipo: TipoLoja; id: string; nome: string; sub: string; categoria: "comum" | "especial" | "animada" | "evento";
  raridade?: "raro" | "epico" | "lendario"; preco: number; precoCheio?: number; moeda: "coins" | "rubis"; nivel?: number;
  ativo: boolean; deAte?: { de: string | null; ate: string | null }; promoAte?: string | null;
  visual: { imagem?: string; encaixe?: { scale: number; x: number; y: number; rot: number }; cor?: string; corClara?: string | null; icone?: string; tom?: string } };
export type EstadoItem = "em_uso" | "tem" | "nivel_bloqueado" | "nivel_alcancado" | "entrar" | "cabe" | "falta" | "fora";
```
- `precoAtual(item, agora)`: promoção vale se `promo_price > 0 && promo_price < price && promo_until > agora`.
- `descontoPremium(plano, ate, agora, cfg)`: 0 sem Premium ativo; `cfg["loja.desconto_<plano>_pct"]`.
- `precoFinal = max(0, floor(precoAtual × (100 − desconto) / 100))`.
- `aVenda(item, agora)`: `ativo && moeda === "coins" && nivel == null && categoria !== "evento" && dentro do período && (tipo !== "moldura" || imagem começa com "/media/")`.
- `estadoItem(item, ctx)`: tem e equipado → `em_uso`; tem → `tem`; `nivel` definido → `nivel_alcancado` se `ctx.nivel ≥ nivel`, senão `nivel_bloqueado`;
  não está à venda → `fora` (não aparece na vitrine; só em "Meus itens" se tem); sem sessão → `entrar`; saldo ≥ `precoFinal` → `cabe`; senão `falta`.

**Comprar** (`comprarItem(userId, { tipo, id, pedido, precoVisto, usar })`):
1. `zod`: `tipo` em `TIPOS`, `id` `^[a-z0-9-]{1,64}$`, `pedido` UUID, `precoVisto` inteiro ≥ 0, `usar` booleano.
2. Limite: mais de `loja.limite_minuto` operações `kind = 'loja'` da conta no último minuto → `ErroEconomia("limite", "Muitas compras seguidas. Espere um minuto.", 429)`.
3. `operacao(userId, "loja", \`loja:${userId}:${pedido}\`, regra)`. Dentro da regra (a carteira já está travada, então duas compras da mesma conta são em fila):
   - lê o item no catálogo com `ctx.conn`; não existe → `ErroEconomia("nao_existe", "Este item não existe mais.", 404)`;
   - `!aVenda` → `ErroEconomia("nao_vende", "Este item não está à venda.", 409)`;
   - posse: `SELECT 1 FROM <tabela> WHERE user_id = ? AND <col> = ? FOR UPDATE` → se já tem, não cobra; devolve `{ jaTinha: true }` (e equipa se `usar`);
   - `preco = precoFinal(...)`; `preco !== precoVisto` → `ErroEconomia("preco_mudou", \`O preço mudou para ${preco} AP Coins. Confira e confirme de novo.\`, 409)` com `preco` no corpo;
   - `ctx.debitar("ap", preco, "loja")` (sem saldo → `SaldoInsuficiente`, vira 409 "Faltam N AP Coins.");
   - `INSERT INTO <tabela> (user_id, <col>, price_paid) VALUES (?, ?, ?)`;
   - se `usar`, `equiparNaConexao(conn, userId, tipo, id)`;
   - devolve `{ tipo, id, pago: preco, saldo: ctx.carteira.ap_coins, usando: usar }`.
4. Depois do `COMMIT`: `limparVisual(userId)`.

Tabelas: moldura → `user_profile_frames.frame_id`; cor → `user_name_colors.color_id`; emblema → `user_nick_emblems.emblem_id`.

**Equipar** (`equipar(userId, { slot, id | null })`), `slot` em `moldura | cor | emblema | especiais`:
- `id = null` → tira (grava `NULL`; para `especiais`, `[]`).
- Com id: confere a posse na tabela do slot (não importa se o item está ativo, à venda ou é de Rubis/nível: é da pessoa). Sem posse →
  `{ ok: false, erro: "Você não tem este item." }` (403).
- `especiais` recebe `ids: string[]` (máximo `loja.max_emblemas_especiais`, sem repetidos, todos em `user_custom_emblems` da conta).
- `INSERT INTO user_equipped (user_id, <coluna>, edited_at) VALUES (...) ON DUPLICATE KEY UPDATE <coluna> = VALUES(<coluna>), edited_at = NOW(3)`.
  Especiais: gravar o JSON como **texto** (`JSON.stringify`), nunca `CAST(? AS JSON)`; também zerar `equipped_custom_emblem_id` (legado).
- `limparVisual(userId)`.

**Visual público** (`visuaisDe(ids)`): uma consulta com `user_equipped` + catálogo + **posse** (só mostra o que a conta tem:
os "equipados sem ter" da importação somem sozinhos). Devolve por conta `{ moldura?: { imagem, encaixe }, cor?: { cor, corClara },
emblema?: { icone, tom, nome }, especiais: { nome, imagem }[] }`. Cache de 60 s por conta (`cached("visual:" + id, ...)`).

**Quando aparece:** `sistemaAbertoPara(request, "loja")` (novo em `sistemas.server.ts`, não lança): Loja "para todos" → `true` sem ler
cookie; "só admin" → `true` só com o cookie `__ap_admin` válido (pedido já é `no-store`); senão `false`. Página pública (perfil,
matéria) só busca o visual quando for `true`.

## Fatias (na ordem; uma por commit)

Cada fatia: `npm run typecheck`, testes dos arquivos tocados a partir de `C:\` maiúsculo, `npm run build`, commit e push. Migration
roda no deploy; o Claude confere `schema_migrations` e o log do Coolify.

### Fatia 0 — AP Coins visíveis sem a Loja (P, Sonnet, sem migration)
1. Criar `app/lib/economia/visibilidade.ts`:
   `apVisivel(v: (id: SistemaId) => boolean) = v("checkin") || v("figurinhas") || v("loja")`;
   `destinoAp(v) = v("loja") ? "/loja" : v("figurinhas") ? "/figurinhas" : "/check-in"`.
2. `EconomiaTopo.tsx`: `vCoins = apVisivel(...)`; o `Link` do chip de AP usa `destinoAp(...)`. O chip de Rubis continua com `premium`
   e passa a levar a `/premium` (a Loja não vende Rubis). Atualizar o comentário da linha 15.
3. `FaixaDono.tsx`: o mesmo (`apVisivel`, `destinoAp`); hoje o chip de AP leva a `/figurinhas` e o de Rubis a `/loja`: trocar para
   `destinoAp` e `/premium`.
4. `tests/visibilidade-ap.test.ts`: as 8 combinações dos 3 sistemas.
*Pronto:* com Loja e Premium desligados e Check-in ligado, o topo (≥ 1280 px, logado) mostra a chama e o chip de AP levando a
`/figurinhas` (se Figurinhas aberto) ou `/check-in`; nenhum chip de Rubis.

### Fatia 1 — Conferência do catálogo, migration 035 e regras puras (M, Sonnet)
1.1. **Conferir na produção** (SSH, `mysql` do Coolify; só leitura) e colar o resultado no fim deste plano, seção "Conferência":
   - `SELECT id, label, category, tier, price, currency, level_required, active, image_url, promo_price, available_until FROM profile_frames ORDER BY sort_order;`
   - quantas pessoas têm cada item: `SELECT frame_id, COUNT(*) FROM user_profile_frames GROUP BY 1;` (e o mesmo para `user_name_colors`, `user_nick_emblems`, `user_custom_emblems`);
   - ids de posse que **não** estão no seed da 035: `SELECT DISTINCT color_id FROM user_name_colors;` e `SELECT DISTINCT emblem_id FROM user_nick_emblems;` (se aparecer id fora da lista, acrescentar ao `INSERT` antes do deploy, com `active = 0`);
   - molduras com `image_url` fora de `/media/` (ficam fora da venda até a imagem ser enviada no painel, fatia 6);
   - `SELECT COUNT(*) FROM user_equipped WHERE equipped_frame_id IS NOT NULL OR equipped_name_color IS NOT NULL OR equipped_nick_emblem IS NOT NULL;`
1.2. `db/migrations/035_loja.sql` (acima).
1.3. `app/lib/economia/config-chaves.ts`: grupo novo **"Loja"** com as 5 chaves (`pct` 0–90 para os descontos; `qtd` 1–120 para o
   limite; `qtd` 1–5 para emblemas). `tests/economia-config.test.ts`: o teste que confere o `INSERT` passa a ler 029 **e** 035.
1.4. `app/lib/loja/regras.ts` e `app/lib/visual.ts`:
   - `estiloCor(cor, corClara)` devolve `{ style, className }` com variáveis CSS: `style = { "--nome": cor, "--nome-claro": corClara ?? cor }`;
     sólida → `className = "text-[var(--nome-claro)] dark:text-[var(--nome)]"`; degradê → `className = "bg-clip-text text-transparent
     [background-image:var(--nome-claro)] dark:[background-image:var(--nome)] font-bold"`. Nada depende de saber o tema no servidor.
   - `estiloMoldura(e)` = porte de `frameOverlayStyle` do antigo (`width/height: scale%`, `left: 50+x%`, `top: 50+y%`, `translate(-50%,-50%) rotate()`).
   - `sobraMoldura(e, tamanho)` = porte de `frameOverhangPx` (margem para a arte não ser cortada).
   - `ICONES_EMBLEMA: Record<string, LucideIcon>` com as 19 chaves do seed (`sparkles, star, heart, leaf, snowflake, sun, moon, cat, ghost,
     flame, zap, sword, skull, shield, rocket, wand, gem, crown, medal`); chave desconhecida → nada.
1.5. `tests/loja-regras.test.ts`: promoção (antes/depois do prazo, promo ≥ preço não vale), desconto (bronze 10% de 15.000 = 13.500; ouro
   de 501 = 250, floor), `aVenda` (rubis, nível, evento, inativo, fora do período, moldura sem `/media/` → falso), todos os `EstadoItem`.
*Pronto:* migration no ar com 34 linhas em `cosmetic_items` e as 5 chaves; nada muda na tela.

### Fatia 2 — Servidor da loja e do visual (M, Sonnet)
1. `app/server/loja/catalogo.server.ts`: `catalogoLoja()` lê `profile_frames` + `cosmetic_items` e monta `ItemLoja[]` (molduras: `sub` =
   `anime`, `raridade` = `tier`; cores: `sub` = "Cor sólida" ou "Degradê"; emblemas: `sub` = "Ao lado do seu nome"). Ordem: `sort_order`, nome.
   Cache 60 s (`cached("loja:catalogo", 60_000, ...)`), `limparCatalogo()` para o painel.
2. `app/server/loja/loja.server.ts`: `estadoLoja(userId)` (saldo AP, nível por `levelForXp`, plano e desconto, posse dos 3 tipos + especiais
   com nome e imagem, equipados) e `comprarItem`, `equipar` (regras acima).
3. `app/server/loja/visual.server.ts`: `visuaisDe`, `limparVisual`.
4. `app/server/sistemas/sistemas.server.ts`: `sistemaAbertoPara(request, id)`.
5. `tests/loja-db.test.ts` (banco de verdade, padrão de `tests/economia-db.test.ts`): compra debita, cria posse com `price_paid`, linha
   `wallet_ledger` `source = 'loja'`; mesmo `pedido` 2× = 1 cobrança (`repetido`); 2 pedidos diferentes do mesmo item **ao mesmo tempo**
   (`Promise.all`) = 1 cobrança e 1 `jaTinha`; sem saldo → `SaldoInsuficiente` e nada muda; `precoVisto` errado → `preco_mudou`, nada
   cobrado; item de Rubis, de nível, inativo → `nao_vende`; desconto Ouro aplicado; `usar` equipa; equipar sem posse → erro; equipar item de
   nível que tem → ok; tirar → `NULL`; 4 especiais → erro; `visuaisDe` não mostra equipado sem posse.
*Pronto:* testes passam; nada muda na tela.

### Fatia 3 — Peças do visual (P, Sonnet)
`app/components/visual/`:
- `AvatarMoldura({ src, nome, tamanho, moldura?, className })`: contêiner `relative shrink-0` com `margin` = `sobraMoldura` (só quando há
  moldura); foto redonda `rounded-full object-cover` (sem foto: inicial em `bg-brand text-brand-ink font-extrabold`); arte por cima
  `<img aria-hidden alt="" loading="lazy" class="pointer-events-none absolute z-10 max-w-none select-none" style={estiloMoldura}>`.
- `NomeVisual({ nome, cor?, emblema?, especiais?, className, tamanhoEmblema = 18 })`: `<span class="inline-flex min-w-0 items-center gap-1.5">`
  com o nome (`truncate`, `estiloCor`) e, depois, `EmblemaNick` e os especiais (imagens `size-[18px] rounded` com `title`).
- `EmblemaNick({ icone, tom, nome, tamanho })`: disco `grid shrink-0 place-items-center rounded-full bg-night ring-1 ring-white/10`
  (`size` = tamanho + 6 px) com o ícone do `ICONES_EMBLEMA` em `tom` (tamanho em px), `title={nome}`, `aria-label={"Emblema " + nome}`,
  `role="img"`. O disco escuro garante contraste das cores claras (Caveira, Espada) no tema claro.
*Pronto:* nenhuma tela usa ainda; typecheck e build.

### Fatia 4 — Tela `/loja` (G; seguir o design abaixo à risca; Sonnet dá conta com este plano)
1. `app/routes.ts`: tirar `"loja"` de `FEATURE_SOON`; `route("loja", "routes/loja.tsx")`. `server-app.js` linha 54: acrescentar `loja`
   à regex `no-store` **no mesmo commit**.
2. `app/lib/sistemas.ts`: Loja → `desc: "Molduras, cores do nome e emblemas com AP Coins."`, `rotas: ["/loja"]`, `arquivos: ["routes/loja.tsx"]`,
   `telaExiste: true` (o padrão continua desligado); Premium → `rotas: ["/premium", "/pagamentos", "/rubi"]`. `app/lib/nav.ts`: "Pagamentos"
   com `sistema: "premium"`. `tests/sistemas.test.ts` atualizado (casos `/pagamentos` → premium, `/loja/x` → loja).
3. `app/routes/loja.tsx`:
   - `loader`: `await portaoSistema(request, "loja")` na 1ª linha; depois `obterUsuarioLogado`; devolve `{ catalogo, estado | null, aba,
     filtro, sistemas: { checkin } }`. `meta`: título "Loja | Anime Profile", `robots noindex`.
   - `action`: portão, sessão (401), `sameOrigin` (403), `zod` com `intent: "comprar" | "equipar"`; `ErroEconomia`/`SaldoInsuficiente` →
     `{ erro, codigo, preco? }` com o status; sucesso → `{ ok, resultado, estado }` (estado novo, para a tela não recarregar tudo).
   - `?aba=molduras|cores|emblemas` (padrão `molduras`); `?ver=tudo|cabe|meus` (padrão `tudo`). Valores inválidos caem no padrão.
4. Componentes `app/components/loja/*` conforme o design. Depois de comprar/equipar com sucesso: `recarregarViewer()` (topo e faixa).
*Pronto:* ver "Critério de pronto" do design; com Loja desligada, `/loja` dá 404 comum; com "Para mim", o admin vê a tela com a faixa de prévia.

### Fatia 5 — O visual no site (M, Sonnet)
1. `perfil.server.ts`: `perfilPublico` não muda; `perfil-publico.tsx` (loader) chama `sistemaAbertoPara(request, "loja")` **depois** do
   portão do perfil e, se `true`, `visuaisDe([id])` → `visual` no loaderData.
2. `CabecalhoPerfil.tsx`: a foto vira `AvatarMoldura` (tamanho 104 / `sm` 128, o anel `ring-4 ring-surface` fica na foto; o selo "Nv." com
   `z-20` por cima da arte); o `h1` usa `NomeVisual` (emblema 22 px). Sem `visual`, tudo exatamente como hoje.
3. Comentários: `leitura.server.ts` junta `visuaisDe(ids dos autores)` quando `sistemaAbertoPara` (na matéria, só se for "todos", já que a
   página é pública e em cache; no `GET /api/comentarios`, a mesma função). `ItemComentario.tsx`: nome com `NomeVisual` (emblema 14 px),
   **sem moldura**. Conta excluída nunca recebe visual.
4. `/api/eu`: `visual: { cor, emblema }` da própria conta quando a Loja estiver visível para ela; `UserMenu.tsx`: o nome no cartão da conta
   (menu e gaveta) com `NomeVisual`. O avatar de 32 px do topo fica sem moldura.
5. Editar perfil, aba Perfil: uma `Secao` "Visual" (só com Loja visível): linha com a prévia pequena (`AvatarMoldura` 48 px + `NomeVisual`)
   e o texto "Moldura, cor do nome e emblemas" + link `BOTAO_SECUNDARIO` "Personalizar na Loja" → `/loja?ver=meus`.
6. `FaixaDono.tsx`: atalho "Personalizar" → `/loja?ver=meus` (com `sistema: "loja"`), depois de "Editar perfil".
*Pronto:* com Loja "para mim", o admin vê a moldura/cor no próprio perfil e nos comentários; numa janela anônima, nada muda.

### Fatia 6 — Painel Molduras e Emblemas (M, Sonnet)
> Feita em 2026-12-13 pelo [plano-painel-molduras-emblemas-receita.md](plano-painel-molduras-emblemas-receita.md), que substitui o texto abaixo.
> **Substituída (2026-12-13)** por [plano-painel-molduras-emblemas-receita.md](plano-painel-molduras-emblemas-receita.md), que vale no lugar do texto abaixo.

Kit `app/components/admin/ui.tsx` (`Cabecalho`, `Cartao`, `Tabela`, `Selo`, `Interruptor`, `BarraAcoes`, `Aviso`, `Confirmar`), `requireAdmin` em
todo `loader`/`action`, `admin_log` (`action = 'loja_item'`, `detail` com de → para), `limparCatalogo()` e limpar o cache de visual ao salvar.
1. `/admin/molduras`: 4 números (molduras, à venda em AP, só Rubis, de nível); `Abas` Comuns · Especiais · Animadas · Evento · Nível; linha
   por moldura com prévia (`AvatarMoldura` 56 px numa foto de exemplo), nome, raridade, preço + moeda, "N têm · M usam", `Interruptor` "À venda"
   (`active`). Editar (painel lateral): nome, anime, descrição, raridade, categoria, preço, moeda, nível, ordem, período, promoção e **encaixe**
   (`scale` 80–200, `x`/`y` −30–30, rotação −180–180, com prévia ao vivo em 3 tamanhos: 40, 104 e 128 px). Envio de imagem nova: PNG/WebP/GIF
   até 1 MB para `/media/cosmeticos/frames/<id>.<ext>` (mesmo padrão de `importarCosmetico`). Nova moldura: id em `[a-z0-9-]`.
   Não apagar moldura com dono (só "À venda" desligado).
2. `/admin/emblemas`: abas "Cores do nome" · "Emblemas de nick" · "Especiais". As duas primeiras: tabela de `cosmetic_items` (prévia com
   `NomeVisual`, preço, moeda, ativo, ordem, nível; editar os mesmos campos; cor e cor clara com campo `#hex`/degradê e aviso de contraste
   se `corClara` tiver contraste < 4,5 com `#ffffff`). "Especiais": lista de `custom_emblem_templates` (nome, imagem, quantos têm) só leitura
   nesta etapa (dar emblema a alguém fica na ficha do usuário, depois).
3. `admin-nav.ts`: Molduras e Emblemas `pronto: true`. Receita continua em construção.
*Pronto:* mudar o preço de uma cor no painel → em até 60 s a `/loja` mostra o novo preço; quem estava com o diálogo aberto recebe "O preço mudou".

### Fatia 7 — Abertura em etapas e docs (P)
1. `/admin/sistemas` → Loja → **"Para mim"**. O dono testa com a própria conta: comprar uma cor, usar, tirar, comprar com saldo curto, ver o
   perfil e um comentário.
2. Com o login em **"Só a lista"**: Loja **"Para todos"** (só as contas liberadas alcançam). Conferir o extrato de 2 compras na ficha do usuário.
3. Quando o login for para **"Todos"**, nada a fazer (a Loja já está "para todos").
4. Docs: `README.md`, `decisoes.md`, `banco-de-dados.md` (035), `design.md` (seção "Loja e visual").

### Fatia 8 — Aba "Avatar" (depois; M; só com a pergunta 5 respondida)
- Aba nova **Avatar** na `/loja`, só com o sistema **Quarto Otaku** visível: `world_items` com `kind = 'vestivel'`, `status = 'active'`,
  `starter = 0`, `currency = 'coins'`, `price > 0`, agrupados por `slot` (Cabelo, Cabeça, Rosto, Cima, Baixo, Inteiro, Calçado, Pescoço,
  Costas, Mão). Prévia: `thumb_url` (se faltar, botão "Gerar miniaturas" no painel do quarto, que tira a foto do item no provador).
- Comprar: mesma `operacao` com `tipo: "roupa"`, posse em `world_inventory` (`qty = 1`, `source = 'loja'`; já tem → não cobra). Vestir
  continua em `/quarto/avatar` (a regra de posse de `app/lib/mundo/posse.ts` já aceita o item); o botão do cartão vira "Vestir" → link.
- Móveis (aba **Quarto**) seguem o mesmo molde com `qty + 1` por compra; fica para quando o dono quiser.

## Design da tela `/loja`

### Direção visual

Uma vitrine calma, no padrão atual do site: `PageHeader` + cartões `CARTAO`, **só texto** na casca (sem ícones decorativos, sem
degradês novos, sem ilustrações). Os únicos elementos "coloridos" da tela são **os próprios itens** (a arte da moldura, a cor do nome, o
emblema): o produto é o destaque. Referência: a loja do antigo com provador, mais enxuta. Evitar: um botão vermelho em cada cartão (o
único `BotaoMarca` da tela fica no diálogo de compra), selos demais, texto de regra no corpo da página.

**Hierarquia:** (1) o cartão "Seu visual" (a própria pessoa com o que usa ou prova) e o saldo; (2) a grade de itens da aba; (3) filtros e
avisos discretos.

### Estrutura

1. `PageHeader` `label="Loja"`, `title="Personalize seu"`, `destaque="perfil"`, `intro="Molduras, cores do nome e emblemas. Aparecem no seu
   perfil e nos seus comentários."`. Dentro (`children`), linha `mt-5 flex flex-wrap items-center gap-2`: `Pilula tom="coin"` "12.450 AP Coins"
   (número `tabular-nums`), `Pilula` neutra "Nível 12" e, se Premium ativo, `Pilula tom="coin"` "Premium Prata · 25% de desconto". Sem sessão:
   a linha vira o texto `text-sm text-ink-soft` "Entre para comprar e usar." com o link "Entrar" (`text-link font-semibold`) se o sistema Perfil
   estiver visível, senão "As contas abrem em breve.".
2. Contêiner `PAGINA_SEM_TOPO` (`~/lib/layout`). Grade `grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start`.
   - **Direita (no HTML vem primeiro; `lg:order-2`)**: `PainelVisual`, `lg:sticky lg:top-[calc(var(--altura-topo)+16px)]`.
   - **Esquerda (`lg:order-1 min-w-0`)**: `Abas` (Molduras · Cores do nome · Emblemas, links `?aba=`), `mt-4` `FiltrosLoja`, `mt-4` grade
     de cartões; na aba Emblemas, abaixo da grade, `EmblemasEspeciais`.
3. Celular (< 1024 px): `PainelVisual` compacto em cima (uma linha), abas com rolagem horizontal, grade em 2 colunas.

Grade: `grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 sm:gap-4`.

### Tokens (os de `app/app.css`; escuro é o padrão)

| Uso | Claro | Escuro | Classe |
|---|---|---|---|
| Página / cartão / afundado | `#fcfafa` / `#ffffff` / `#f3f0f0` | `#0d0d0d` / `#181818` / `#262626` | `bg-paper` / `bg-surface` / `bg-sunken` |
| Texto / fraco / borda | `#1a1314` / `#5f5354` / `#e5dede` | `#f5f5f5` / `#a4a4a4` / `rgb(46 46 46/.6)` | `text-ink` / `text-ink-soft` / `border-line` |
| Preço e saldo (AP) | `#946200` sobre `#fdf3dc` | `#ffb330` sobre `rgb(255 179 48/.1)` | `text-coin`, `bg-coin-soft` |
| Em uso / comprado | `#1f7a4d` / `#e8f5ee` | `#4cc98f` / `#15291f` | `text-ok`, `bg-ok-soft` |
| Falta saldo | `#8a5a00` | `#f0b04a` | `text-warn` |
| Raridade Raro | `#2558b8` / `#e9f0fc` | `#6f9cf0` / `#18233a` | `bg-info-soft text-info` |
| Raridade Épico | `#c2352b` / `#fbedec` | `#ff9a90` / `#2c1917` | `bg-brand-soft text-brand dark:text-glow` |
| Raridade Lendário | `#946200` / `#fdf3dc` | `#ffb330` | `bg-coin-soft text-coin` |
| Ação principal (só no diálogo) | `bg-gradient-brand` | igual | `BotaoMarca` |

- **Fontes:** nomes de item `text-sm font-semibold`; preço `font-display text-base font-bold tabular-nums`; título do `PainelVisual`
  `font-display text-xl font-bold`; rótulos `text-[11px] font-bold uppercase tracking-[0.18em] text-ink-soft`.
- **Espaços:** cartões de item `p-3 sm:p-4`; `PainelVisual` `p-5`; entre blocos `mt-4` / `lg:mt-6`.
- **Raios:** `CARTAO` (`rounded-2xl`); área de prévia `rounded-xl`; botões pílula. **Sombras:** só a do `CARTAO` (`shadow-card`).
- **Transições:** cartão `transition-colors duration-150 motion-reduce:transition-none`; nenhuma animação além do `ap-pop` (150 ms) no selo
  "Em uso" ao equipar.

### Componentes

**`PainelVisual`** (`CARTAO p-5`)
- Computador: rótulo "Seu visual" (ou "Provando", em `text-brand dark:text-glow`, quando há item em prova). `AvatarMoldura` 104 px centralizado
  com a foto (`avatar` do `/api/eu`; sem foto, a inicial); abaixo `NomeVisual` `font-display text-xl` centralizado e `@user` `text-sm text-ink-soft`.
- Lista `mt-4 divide-y divide-line text-sm` com 3 linhas (Moldura · Cor do nome · Emblema): rótulo `text-ink-soft` à esquerda, nome do item
  `font-semibold truncate` e, se houver, botão de texto "Tirar" (`text-link text-xs font-semibold`, `min-h-11` de toque). Sem item: "Nenhuma".
- Em prova: no lugar da lista, o cartão do item provado (nome, preço, botão do estado: "Comprar…", "Usar" ou o motivo de não poder) e o botão de
  texto "Voltar ao meu visual".
- Rodapé `mt-4 border-t border-line pt-3 text-xs text-ink-soft`: "Ganhe AP Coins no check-in diário e subindo de nível." com "check-in" como link
  para `/check-in` (só se o Check-in estiver visível).
- Celular: uma linha só `flex items-center gap-3` (`AvatarMoldura` 48 px + `NomeVisual` + `@user`), sem a lista; em prova, abaixo da linha, o
  nome do item e o botão do estado em largura total, e "Voltar ao meu visual".
- Sem sessão: foto de exemplo (círculo `bg-sunken` com "?" `text-ink-soft`) e o nome "Seu nome"; provar continua funcionando.

**`CartaoItem`** (`CARTAO p-3 sm:p-4 flex flex-col`; o item em uso ganha `ring-2 ring-ok/60`)
- **Prévia** (botão `type="button"`, `aria-pressed` = está provando, `aria-label` "Provar <nome>"): `grid h-28 sm:h-32 place-items-center
  rounded-xl bg-sunken`, hover `bg-line/40`, foco com o contorno global. Conteúdo:
  - moldura: `AvatarMoldura` 64 px (sm 72) com a foto da pessoa;
  - cor: o nome da pessoa em `font-display text-xl sm:text-2xl font-bold` com `estiloCor`, `px-2 text-center break-words`;
  - emblema: `EmblemaNick` 28 px e, abaixo, o nome da pessoa `text-xs font-bold` com o `EmblemaNick` 12 px ao lado.
  - Provando: `ring-2 ring-brand/50` na área e o rótulo pequeno "Provando" `absolute top-2 left-2 text-[10px] font-bold uppercase text-brand dark:text-glow`.
- **Texto** `mt-3`: nome `text-sm font-semibold line-clamp-1`; sub `text-xs text-ink-soft line-clamp-1`; moldura com `Selo` da raridade
  (`className` da tabela de tokens) `mt-1.5`.
- **Rodapé** `mt-auto pt-3 flex items-end justify-between gap-2`:
  - preço (estados `cabe`, `falta`, `entrar`): "15.000" + " AP" `text-xs text-coin` em `font-display font-bold text-coin tabular-nums`; com promoção,
    o preço cheio riscado acima `text-xs text-ink-soft line-through`; com desconto Premium, a linha `text-[11px] text-ink-soft` "com Premium −25%".
  - botão por estado (todos `min-h-11`, `text-sm`):

| Estado | O que aparece |
|---|---|
| `cabe` | `BOTAO_SECUNDARIO` compacto `px-4 py-2` "Comprar" → abre `ConfirmarCompra` |
| `falta` | texto `text-xs font-semibold text-warn` "Faltam 3.200 AP" (sem botão); `title` "Ganhe no check-in" |
| `entrar` | link `text-sm font-semibold text-link` "Entrar" (ou nada, se o login estiver fechado) |
| `tem` | `BOTAO_SECUNDARIO` compacto "Usar"; durante o envio, `aria-busy` e "Usando…" |
| `em_uso` | `Pilula` `bg-ok-soft text-ok` "Em uso" + botão de texto "Tirar" |
| `nivel_bloqueado` | no lugar do preço, `text-xs text-ink-soft` "Prêmio do nível 20" e `font-semibold` "Você está no 12" |
| `nivel_alcancado` sem posse (raro: a recompensa ainda não foi paga) | `text-xs text-ink-soft` "Chega com a recompensa do nível 20" |

- Os itens de Rubis e os fora de venda **não aparecem** em "Tudo" nem "Cabe no saldo"; em "Meus itens" aparecem com o estado `tem`/`em_uso`
  e a linha `text-xs text-ink-soft` "Comprado no site antigo" no lugar do preço.

**`FiltrosLoja`**: à esquerda, a contagem `text-sm text-ink-soft` "12 molduras · você tem 3"; à direita, controle segmentado
`inline-flex rounded-full border border-line bg-surface p-1 text-sm font-semibold` com 3 links `?ver=` "Tudo · Cabe no saldo · Meus itens"
(ativo `bg-sunken text-ink`, os outros `text-ink-soft hover:text-ink`, cada um `min-h-10 px-3 rounded-full`). Sem sessão, só a contagem.
Categorias do antigo (Comuns/Especiais/Animadas) **não** viram filtro agora (com só os itens de AP, quase tudo é "comum").

**`ConfirmarCompra`** (`<dialog>` nativo, como `app/components/comentarios/DialogoReportar.tsx`; `CARTAO p-6 max-w-sm w-[calc(100%-2rem)]`, fundo `backdrop:bg-black/60`)
- Título `font-display text-xl font-bold` "Comprar <nome>?"; prévia pequena (a mesma da `CartaoItem`, `h-24`).
- Tabela `mt-4 space-y-1 text-sm`: "Preço" → "15.000 AP Coins" (`text-coin font-bold`; com desconto, o cheio riscado ao lado); "Seu saldo depois"
  → "2.340 AP Coins".
- Caixa `mt-4 flex items-center gap-2 text-sm` "Usar agora" (marcada; `accent-[var(--brand)] size-4`).
- Botões `mt-6 flex gap-2 justify-end`: `BOTAO_SECUNDARIO` "Cancelar" e `BotaoMarca` "Comprar" (`carregando` durante o envio; o rótulo vira "Comprando…").
- `pedido`: UUID novo (`crypto.randomUUID()`) a cada abertura do diálogo; o mesmo nas tentativas dentro dele.
- Erros (dentro do diálogo, `role="alert"`, `rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-sm`): `preco_mudou` → "O preço mudou para
  X AP Coins. Confira e confirme de novo." e o preço da tabela troca; `SaldoInsuficiente` → "Faltam N AP Coins."; `nao_vende`/`nao_existe` → o texto
  do servidor e o botão "Comprar" some; 429 → o texto do limite; outro → "Não foi possível comprar. Tente de novo."
- Sucesso: fecha o diálogo; o cartão passa a `em_uso` (ou `tem`) com o `ap-pop` no selo; o `PainelVisual` mostra o item; uma linha `role="status"`
  `text-sm text-ok` no topo da grade por 6 s: "Comprado. Pode levar alguns minutos para aparecer no seu perfil." `Esc` e clique fora fecham (exceto durante o envio).

**`EmblemasEspeciais`** (só se a pessoa tem algum `user_custom_emblems`): `CARTAO p-5 mt-6`; título `font-display text-lg font-bold` "Seus emblemas
especiais"; `text-sm text-ink-soft` "Ganhos em eventos e marcos. Use até 3 ao lado do nome."; lista de caixas de seleção em grade `grid-cols-2 sm:grid-cols-3`
(imagem 28 px `rounded`, nome); marcar o 4º fica desativado com `title` "Máximo de 3"; botão `BOTAO_SECUNDARIO` "Salvar" só quando mudou.

**Estados da tela**
- Carregando: a tela vem pronta do loader (sem esqueleto). Enviando: só o botão/cartão envolvido fica ocupado.
- Vazio: "Meus itens" sem nada → `Vazio` "Você ainda não tem itens aqui. Prove um item tocando na prévia." ; "Cabe no saldo" sem nada →
  `Vazio` "Nada cabe no seu saldo agora. O check-in paga AP Coins todo dia." (link "check-in" se visível); aba sem itens à venda → `Vazio` "Novidades em breve."
- Erro de equipar: linha `role="alert"` acima da grade "Não foi possível salvar. Tente de novo."
- Prévia do admin (Loja "só para mim"): a `FaixaPrevia` da raiz já aparece; nada a fazer na tela.

### Reuso
- `app/components/base.tsx`: `CARTAO`, `BotaoMarca`, `BOTAO_SECUNDARIO`, `Pilula`, `Selo`, `Abas`, `Vazio`; `app/components/PageHeader.tsx`;
  `PAGINA_SEM_TOPO` de `~/lib/layout`; `useViewer`, `useSistemas`, `recarregarViewer` de `~/components/layout/UserMenu`.
- Padrão de rota com `loader` + `action` + `useFetcher`: `app/routes/check-in.tsx`. Padrão de erro de economia: `app/routes/api.eu-pacotes.ts`.
- Diálogo nativo: `app/components/comentarios/DialogoReportar.tsx`.

### Critério de pronto (o executor confere)
- 1440 px, escuro: 2 colunas; "Seu visual" fixo à direita ao rolar; grade de 3 colunas; um único elemento com degradê da marca (o botão do
  diálogo, só quando aberto) além da aba ativa; nenhum ícone fora dos emblemas e das artes.
- 390 px, escuro e claro: painel compacto em cima; grade de 2 colunas; nenhuma rolagem lateral; botões com 44 px de altura; o nome em "Ouro" e
  "Caveira" legíveis no claro (cor clara e disco escuro).
- Comprar uma cor com saldo: diálogo → "Comprar" → cartão "Em uso", saldo no `PageHeader` e no topo descem pelo preço; recarregar a página
  mantém. Duplo clique no "Comprar" cobra uma vez só (conferir no extrato da ficha).
- Moldura provada aparece no "Seu visual" sem comprar; "Voltar ao meu visual" volta.

## Riscos e cuidados

- **Cache público:** `/loja` lê sessão → entra na regex `no-store` do `server-app.js` no mesmo commit da rota. O perfil e a matéria são públicos:
  só leem o visual quando a Loja é "para todos" (sem cookie) ou pelo cookie do admin (pedido já `no-store`). Nunca chamar `obterUsuarioLogado`
  em página pública.
- **Atraso:** o perfil público leva até ~3 min para mostrar o visual novo (cache de 60 s do visual + CDN). A mensagem de sucesso avisa.
- **Dinheiro falha fechado:** chave `loja.*` ausente → a compra não roda. Preço sempre do banco; `precoVisto` só para avisar mudança.
- **MariaDB/MySQL:** JSON como texto (`JSON.stringify`), nada de `CAST(? AS JSON)`.
- **Ids importados fora do seed** (passo 1.1): se a migration for ao ar sem eles, a posse continua, mas o item não aparece; acrescentar no
  painel (fatia 6) ou numa migration nova.
- **Moldura sem imagem:** não vende e não aparece no perfil (o `visuaisDe` ignora `image_url` fora de `/media/`).
- **Contraste:** cores claras no tema claro usam `value_light`; o painel avisa contraste baixo.
- **Teste de configuração:** o teste que exige toda chave no `INSERT` da 029 quebra se não ler também a 035.
- **React Router:** `npm run build` antes de cada push; loaders usam `routePath(request)` se precisarem do caminho (`.data` ao clicar).
- **Vitest:** rodar a partir de `C:\` maiúsculo.
- **Nada de e-mail real** em testes ou docs (repo público).

## Como verificar

- Por fatia: `npm run typecheck`, testes (`tests/loja-regras.test.ts`, `tests/loja-db.test.ts`, `tests/visibilidade-ap.test.ts`, `tests/sistemas.test.ts`,
  `tests/economia-config.test.ts`) a partir de `C:\`, `npm run build`.
- Produção depois da fatia 1: `schema_migrations` com 035; `SELECT kind, COUNT(*) FROM cosmetic_items GROUP BY kind;` → cor 15, emblema 19;
  `SELECT * FROM economy_config WHERE 1=1 AND economy_config.key LIKE 'loja.%';` → 5 linhas.
- Depois da fatia 4: `curl -sI https://animeprofile.com.br/loja` → 404 com a Loja desligada; com "Para mim", logado como admin, a tela abre;
  `curl -sI` com cookie qualquer → `Cache-Control: no-store`.
- Depois de uma compra: `SELECT source, delta, balance_after FROM wallet_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 3;` com `loja`, e a
  ficha `/admin/users/:id` mostrando o item na coleção.
- Navegador: 1440 e 390 px, claro e escuro, conforme o "Critério de pronto".

## Cabe no Sonnet?

| Fatia | Tamanho | Modelo |
|---|---|---|
| 0 Visibilidade | P | Sonnet |
| 1 Conferência + 035 + regras | M | Sonnet |
| 2 Servidor + testes de banco | M | Sonnet |
| 3 Peças do visual | P | Sonnet |
| 4 Tela `/loja` | G | Sonnet com este plano (o design está fechado); Opus se o dono pedir mudanças de layout |
| 5 Visual no site | M | Sonnet |
| 6 Painel | M | Sonnet |
| 7 Abertura e docs | P | Sonnet |
| 8 Avatar | M | Opus para planejar a prévia das roupas; Sonnet para executar |

## Perguntas ao dono (nenhuma bloqueia as fatias 0 a 3; sem resposta, vale a recomendada)

1. **Preços em AP Coins.** Os do antigo: cores 500–900, emblemas 300–400, molduras 15.000–25.000 (o check-in rende ~6.000 por ciclo de 30 dias).
   **Recomendado: manter** (cor e emblema em poucos dias, moldura como meta de 2 a 4 meses). Alternativa: baixar as molduras para 6.000–10.000.
2. **Itens que eram só de Rubis** (12 molduras de anime, 6 cores em degradê, 9 emblemas): **recomendado: ficam fora até o Premium/Rubis voltar**
   (quem já tem continua usando). Alternativa: vender alguns em AP agora (ex.: 1 Rubi = 2.000 AP), o que esvazia o Premium depois.
3. **Desconto Premium na Loja** (Bronze 10%, Prata 25%, Ouro 50%): **recomendado: manter** para quem ainda tem Premium ativo do antigo.
   Alternativa: sem desconto até o Premium voltar.
4. **Mostrar o visual de quem já tinha** (molduras e cores equipadas no antigo): **recomendado: só quando a Loja abrir** (fatia 5 atrelada ao
   sistema Loja). Alternativa: mostrar já, assim que a fatia 5 for ao ar.
5. **"Avatar" na Loja:** **recomendado: vender roupas e acessórios do boneco do Quarto Otaku (fatia 8), depois das 3 abas de perfil**, com os
   preços que você define no painel do quarto. Alternativa: deixar o avatar sempre grátis e a Loja só com molduras, cores e emblemas.
6. **Comprar já equipa** ("Usar agora" marcado no diálogo): **recomendado: sim**. Alternativa: comprar e usar em dois passos, como no antigo.

## Conferência (preencher no passo 1.1)

_(vazio até a fatia 1)_

## Grupos da vitrine (2026-12-08, pedido do dono)
Cada aba tem três grupos, sem aba "Todos": abre em Simples (filtro `?grupo=simples|destaque|recompensa`, vem junto de `?aba=` e `?ver=`):
- **Molduras:** Simples · Animadas (categoria `animada` ou imagem GIF/APNG) · De recompensa (nível ou evento).
- **Cores do nome:** Simples (sólida) · Coloridas (degradê) · De recompensa.
- **Emblemas:** Simples · Animados (categoria `animada`, pulso em CSS; respeita "reduzir movimento") · De recompensa.
Regra em `grupoDe()` (`app/lib/loja/regras.ts`). Migration 036 renomeia a categoria dos emblemas `especial` para `animada`.
Hoje os emblemas animados são os que só se compram em Rubis (fora de venda); para vender em AP Coins falta decidir preço/moeda.

## Decisão (2026-12-08): itens em Rubis ficam fora da Loja até os Rubis voltarem
O dono decidiu deixar como está: a vitrine vende só em AP Coins; cores em degradê, emblemas animados e molduras em Rubis aparecem só para quem já os tem.
**Quando os Rubis voltarem:** atualizar a Loja (mostrar esses itens com preço em Rubis e compra por Rubis; ver opções 1 e 2 da conversa). Os grupos Coloridas/Animados já existem e passam a se encher sozinhos.
