# Plano: economia, etapa 2 (check-in, pacotes de figurinhas, painel e notificações)

Plano temporário, escrito em 2026-12-06 pelo planejador. Vem depois do
[plano-fechar-menus-e-abrir-usuarios.md](plano-fechar-menus-e-abrir-usuarios.md) (login atrás da chave, fatias 0 a 10
no ar, migration 028). Próxima migration livre: **029**.

## Objetivo

Devolver aos usuários as duas rotinas que mais os traziam de volta: o **check-in diário** (`/check-in`, com sequência,
baú, marcos, saves, XP e nível) e **abrir pacotes de figurinhas** (com a coleção real em `/figurinhas`). Junto, as
telas do painel que controlam esses números (**Custos**, **Figurinhas**, **Níveis**) e as **notificações** (sino e
`/notificacoes`). Todo valor vem de uma tabela de configuração editável no painel, nunca do código.

## Contexto

- **Hoje:** `wallets` (migration 019) tem os saldos importados de 15/11 (AP Coins, Rubis, XP, nível, sequência, saves,
  Premium). `check_ins`, `level_rewards`, `level_reward_claims`, `user_stickers`, `user_album_completions`,
  `notifications` (só as não lidas) também vieram do antigo. Nada disso se mexe: só é lido (topo em
  `app/server/economia-topo.server.ts`, ficha `/admin/users/:id`, coleção em `/api/eu/colecao`).
- `/check-in`, `/notificacoes` estão em `FEATURE_SOON` (`app/routes.ts`), mostrando "volta em breve". O sino
  (`app/components/layout/AcoesLogado.tsx`) abre um painel vazio. Figurinhas, Custos e Níveis estão "em construção"
  em `app/lib/admin-nav.ts`.
- `app/lib/stickers.ts` tem `RARITY_WEIGHTS` e `GOLD_PULL_PCT` fixos no código; `weeklyFeaturedAlbum()`
  (`app/server/stickers/stickers.server.ts`) calcula o desconto com `10 + hash % 41` fixo. Isso passa a vir da
  configuração.
- `docs/arquitetura.md` já fixou a regra: **uma porta só** para mexer em saldo, transação com `SELECT ... FOR UPDATE`
  na carteira, chave única por movimentação, teste com banco de verdade inclusive com chamadas simultâneas.
- **Decisão antiga que continua valendo:** "ninguém perde a sequência" pelos dias sem contas (inventário §2,
  [plano-virada-parcial.md](plano-virada-parcial.md)).

## Regras extraídas do site antigo

Fontes: `../animeprofile-old/supabase/migrations/` (última versão de cada função: `perform_check_in` em
`20261116120000_rubis_only_paid.sql`, `buy_streak_save` e `get_user_max_streak_saves` em `20260810185620_*.sql`,
`sync_streak_saves_for_user` em `20260810185951_*.sql`, `get_user_premium_multiplier_for` em `20260721213521_*.sql`,
`level_rewards_claim_pending` em `20260801044705_*.sql`, `perform_gacha_pull` e `first_free_pull` em
`20261116190000_figurinhas_v2.sql`, `perform_gacha_pull_album` em `20260925000000_*.sql`, `rubi_gacha_pull` em
`20260923000000_*.sql`, `rubi_gacha_pull_album` em `20261103100000_*.sql`, `evolve_sticker` e
`sticker_evolution_cost` em `20260712191444_*.sql`, `grant_album_completion_reward` em `20261116120000_*.sql`) e
`../animeprofile-old/src/routes/check-in.tsx`, `docs/figurinhas-pulls.md`, `docs/custos-admin.md`,
`docs/niveis-admin.md`, `docs/figurinhas-admin.md`.

**Atenção:** os números abaixo são os **padrões das migrations**. O painel antigo deixava mudar valores, e a tabela
`system_config` do antigo não foi importada. O passo 0.1 confere os valores reais no dump de 15/11 (pergunta 3).

### Check-in

| Regra | Valor / fórmula no antigo | Chave nova |
|---|---|---|
| Dia do check-in | Horário de Brasília **menos 12 h**: o dia vira ao **meio-dia** (`(now() at time zone 'America/Sao_Paulo' - 12h)::date`) | `checkin.virada_hora` = 12 |
| Um por dia | `profiles.last_check_in = hoje` → "já feito"; `check_ins` com `UNIQUE (user_id, check_in_date)` | (estrutura) |
| Sequência | Último check-in ontem → +1; nunca fez → 1; passou de `max` (365) → volta a 1 | `checkin.max_sequencia` = 365 |
| Ciclo | 30 dias: dia do ciclo = `((seq − 1) % 30) + 1` (dia 31 vale como 1) | fixo no código (estrutura da tela) |
| AP Coins do dia | `50 + diaCiclo × 10` (60 no dia 1, 350 no dia 30), **× multiplicador Premium**, arredondado para baixo | `checkin.base_coins` 50, `checkin.coins_por_dia` 10 |
| XP do dia | `25 + diaCiclo × 5` (30 a 175), **sem** multiplicador | `checkin.base_xp` 25, `checkin.xp_por_dia` 5 |
| Marco dias 7, 14, 21 do ciclo | Só texto "Marco de N dias!" e, **se Premium**, +1 save (até o máximo do plano) | (estrutura) |
| Marco dia 30 do ciclo | +500 AP Coins (sem multiplicador) | `checkin.marco30_coins` 500 |
| Marco 365 dias seguidos | +5.000 AP Coins + emblema "Um ano de Anime Profile" (`custom_emblem_templates`) | `checkin.marco365_coins` 5000 |
| Baú do dia | Sorteio em pontos-base (de 10.000): comum 6000 → +20 AP; bom 2500 → +10 XP; incomum 1490 → +15 AP e +8 XP; raro 8 → +200 AP; lendário = o que sobra (2) → +500 AP. Sem multiplicador. Rubis do baú zerados ("Rubi só comprado") | `bau.*_bp`, `bau.*_coins`, `bau.*_xp` |
| Multiplicador Premium | Bronze 1,5×, Prata 2×, Ouro 3× (só se `premium_until > agora`) | `premium.mult_bronze_pct` 150, `_prata_pct` 200, `_ouro_pct` 300 |
| Máximo de saves | `max(1, plano)`: sem plano 1, Bronze 1, Prata 2, Ouro 3 | `premium.saves_sem_plano` 1, `premium.saves_bronze` 1, `_prata` 2, `_ouro` 3 |
| Usar saves | Faltou N dias: precisa de N saves; se tem, gasta N (os grátis antes dos comprados) e a sequência continua (+1); se não tem, perde **todos** os saves e volta ao dia 1 | (estrutura) |
| Comprar save | 1 Rubi (o padrão da migration era 3; baixado para 1 em 2026-09-06); só se ainda não está no máximo | `save.custo_rubis` 1 |
| Rubis do check-in | Nenhum (marcos e baú pagam AP Coins desde 16/11) | — |

### XP e nível

| Regra | Valor / fórmula | Onde |
|---|---|---|
| XP para chegar ao nível L | `ceil(200 × (1,5^(L−1) − 1))` (nível 10 = 7.489 XP) | já em `app/lib/nivel.ts` (`xpForLevel`, `levelForXp`) |
| Recompensa de nível (L = 2 a 30) | Tabela `level_rewards` (importada): AP Coins `50 + (L−1)×25` (+100 AP por Rubi antigo nos múltiplos de 5), 1 save nos múltiplos de 10, moldura no 20 (`veteran-crest`), cor de nome no 25 (`lvl-prestige`), emblema de nick no 30 (`lvl-legend`) | `level_rewards` (o painel Níveis edita) |
| Pagar uma vez | `level_reward_claims UNIQUE (user_id, level)` (importada: quem já recebeu não recebe de novo) | (estrutura) |
| Quando paga | No antigo, ao abrir o site (`level_rewards_claim_pending`) | No novo: **na mesma transação** em que o XP sobe |
| Aviso | Notificação "Nível N alcançado! Você recebeu +X AP Coins · +1 save de sequência." | `notifications` |

### Pacotes de figurinhas

| Regra | Valor / fórmula | Chave nova |
|---|---|---|
| Pacote geral (AP Coins) | 1 figurinha 300 AP; 10 figurinhas 2.700 AP | `pacote.ap1` 300, `pacote.ap10` 2700 |
| Pacote de um álbum (AP Coins) | 1 figurinha 500 AP; 3 figurinhas 1.400 AP | `pacote.album1` 500, `pacote.album3` 1400 |
| Desconto do destaque da semana | Só nos pacotes **do álbum** em destaque: `max(1, round(preço × (100 − desconto) / 100))`; desconto da semana entre 10% e 50% (já calculado por `weeklyFeaturedAlbum`) | `destaque.desconto_min` 10, `destaque.desconto_max` 50 |
| Chance de cada raridade | comum 60, raro 28, épico 10, lendário 2 (de 100) | `sorteio.peso_comum` 60, `_raro` 28, `_epico` 10, `_lendario` 2 |
| Pacote dourado | 0,5% por pacote (AP e álbum): todas as figurinhas do pacote saem lendárias | `sorteio.dourado_bp` 50 (de 10.000) |
| Falta raridade | Se não houver figurinha ativa da raridade sorteada, tenta na ordem: lendário→épico→raro→comum; épico→raro→comum→lendário; raro→comum→épico→lendário; comum→raro→épico→lendário | (estrutura) |
| Figurinha do dia | Uma épica ou lendária ativa e com imagem, fixa no dia de Brasília (`md5(id ‖ dia)` ordenado); no pacote **geral**, quando sai a raridade dela, 20% de chance de ser ela | `sorteio.fig_dia_pct` 20 |
| Só ativas | Figurinha com `sticker_catalog.active = 0` ("fora do sorteio") não sai em pacote | (estrutura) |
| Primeiro pacote grátis | Quem nunca sorteou ganha 1 pacote de 10, uma vez | (estrutura) |
| Pacote com Rubis (geral) | 5 figurinhas, a última garantida rara ou melhor: 2 Rubis; garantida épica ou melhor: 5 Rubis (os de 10 saíram em 11/10) | `pacote.rubi5_raro` 2, `pacote.rubi5_epico` 5 |
| Pacote com Rubis (álbum) | 1 figurinha do álbum, rara ou melhor (raro 70, épico 22, lendário 8): 1 Rubi | `pacote.rubi_album1` 1, `sorteio.rubi_album_raro` 70, `_epico` 22, `_lendario` 8 |
| XP do pacote | Soma do `sticker_catalog.xp` de cada figurinha que saiu (repetida também conta) | — |
| Repetida | `count + 1` e `fragments + 1` | — |
| Nova | linha em `user_stickers` com `count 1, stars 0, fragments 0` | — |
| Evoluir (estrelas) | Gasta fragmentos da própria figurinha: 0→1 ★ 3, 1→2 10, 2→3 25, 3→4 50, 4→5 100; máximo 5 ★ | `evolucao.custo_1` 3 … `evolucao.custo_5` 100 |
| Álbum completo | Quando passa a ter todas as figurinhas do álbum: `150 + total × 10 + 100` AP e `200 + total × 15` XP, uma vez (`user_album_completions UNIQUE`), com notificação | `album.completo_base_coins` 150, `_coins_por_fig` 10, `_bonus_coins` 100, `_base_xp` 200, `_xp_por_fig` 15 |
| Álbum quase completo | Faltando 1 a 3 (álbum com mais de 3), uma notificação por álbum ("Falta só 1 figurinha…") que abre o álbum | `album.quase_max` 3 |
| Limite | Nenhum no antigo | **novo:** `pacote.limite_minuto` 20 pedidos de pacote por minuto por conta |

### O que NÃO vale mais

| Do antigo | Por quê |
|---|---|
| Bônus de esquadrão do clã no check-in (`maybe_award_clan_squad_bonus`) | Clãs saíram |
| Rubis de graça (marcos, baú, níveis) | Já zerados no antigo em 16/11: Rubi é só comprado |
| Caminho "recuperado" do `perform_check_in` (linha em `check_ins` sem a carteira atualizada) | Era sintoma dos gatilhos do Supabase; no novo tudo acontece numa transação só |
| `sync_my_streak_saves` gravando ao abrir a página | No novo nada é gravado ao abrir: o topo mostra a sequência "efetiva" calculada, e só o check-in grava |
| Bônus Premium aplicado por gatilho a **todo** crédito de AP (inclusive recompensa de nível e marcos de visita, por efeito colateral) | No novo o multiplicador vale só onde está escrito: AP Coins do dia do check-in |
| Limite de 3 saves vindo de recompensa de nível, ignorando o plano | No novo o save ganho respeita o máximo do plano (o que passar se perde, com aviso) |
| `profiles.level` gravado à parte (o `perform_check_in` subia o XP sem atualizar o nível) | No novo o nível é sempre `levelForXp(xp)` e é regravado em todo crédito de XP |
| `rubi_gacha_pull` gravando figurinha nova com `stars = 1` | Inconsistência: nova sempre nasce com 0 estrela |
| Sequência de visita automática (`touch_daily_streak`, `user_streaks`, marcos 3/7/15/30/60/100 de `streak_milestones_config`) | Segunda sequência que pagava só por abrir o site, com figurinha de prêmio que nunca foi entregue; o topo já mostrava a do check-in (pergunta 1) |
| Atributos do Fig Battle, mercado, trocas, pedidos de ajuda, janela sazonal de álbuns | Recursos que saíram (inventário) ou já desligados no antigo |
| Conquistas automáticas (figurinhas, madrugador, aniversariante) | Voltam com Missões e Conquistas (etapa 3) |
| Pacote grátis semanal do Premium, "Escolher quantidade" até 500, top sequências na página | Etapa 3 (Premium, Ranking); o "escolher quantidade" fica para depois de ver o uso |
| "Compartilhar minha sequência" com link de indicação | Indicações voltam na etapa 3; aqui só o compartilhar simples (sem código) |
| Push e e-mail de "sequência acabando" | Avisos no celular voltam depois (o `/notificacoes` diz "em breve") |

## Desenho de dados

### Migration `029_economia.sql` (fatia 1)

```sql
-- 029: economia, etapa 2 (docs/plano-economia-etapa2.md). Valores editáveis no painel Custos (nunca no código),
-- operações com chave única (idempotência) e extrato único das carteiras. As tabelas importadas (xp_ledger,
-- rubi_ledger, check_ins...) continuam como histórico; check_ins segue recebendo os check-ins novos.
CREATE TABLE IF NOT EXISTS economy_config (
  `key` VARCHAR(60) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  value_int INT NOT NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  updated_by VARCHAR(40) NULL                       -- 'admin' (variáveis) ou id da conta
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS economy_config_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `key` VARCHAR(60) CHARACTER SET ascii NOT NULL,
  old_value INT NULL,
  new_value INT NOT NULL,
  admin_id VARCHAR(40) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY economy_config_log_key (`key`, created_at),
  KEY economy_config_log_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Uma linha por operação que dá ou tira algo. idem_key repetida = devolve o resultado guardado, não paga de novo.
CREATE TABLE IF NOT EXISTS economy_ops (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(24) NOT NULL,                        -- checkin|save_compra|pacote|evoluir|nivel|album_completo|album_quase|admin
  idem_key VARCHAR(160) CHARACTER SET ascii NOT NULL,
  result TEXT NULL,                                 -- JSON da resposta (texto: MariaDB não aceita CAST AS JSON)
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY economy_ops_idem (idem_key),
  KEY economy_ops_user (user_id, kind, created_at),
  CONSTRAINT economy_ops_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Extrato único: cada linha é uma moeda de uma operação.
CREATE TABLE IF NOT EXISTS wallet_ledger (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  op_id BIGINT UNSIGNED NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  currency VARCHAR(6) CHARACTER SET ascii NOT NULL, -- ap|rubi|xp|save
  delta INT NOT NULL,
  balance_after BIGINT NOT NULL,
  source VARCHAR(30) NOT NULL,                      -- checkin|checkin_bau|checkin_marco|save_compra|save_uso|save_ganho|pacote|album_completo|nivel|admin
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY wallet_ledger_user (user_id, created_at),
  KEY wallet_ledger_op (op_id),
  KEY wallet_ledger_source (source, created_at),
  CONSTRAINT wallet_ledger_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT wallet_ledger_currency_chk CHECK (currency IN ('ap','rubi','xp','save'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE check_ins
  ADD COLUMN milestone_coins INT NOT NULL DEFAULT 0 AFTER chest_rubis,
  ADD COLUMN saves_used INT NOT NULL DEFAULT 0 AFTER milestone_coins,
  ADD COLUMN op_id BIGINT UNSIGNED NULL AFTER saves_used;

ALTER TABLE notifications
  ADD COLUMN link VARCHAR(300) NULL AFTER message,
  ADD KEY notifications_created (created_at);

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('checkin.base_coins', 50), ('checkin.coins_por_dia', 10), ('checkin.base_xp', 25), ('checkin.xp_por_dia', 5),
  ('checkin.max_sequencia', 365), ('checkin.marco30_coins', 500), ('checkin.marco365_coins', 5000),
  ('checkin.virada_hora', 12), ('checkin.corte_importacao', 20261116),
  ('bau.comum_bp', 6000), ('bau.bom_bp', 2500), ('bau.incomum_bp', 1490), ('bau.raro_bp', 8),
  ('bau.comum_coins', 20), ('bau.bom_xp', 10), ('bau.incomum_coins', 15), ('bau.incomum_xp', 8),
  ('bau.raro_coins', 200), ('bau.lendario_coins', 500),
  ('save.custo_rubis', 1),
  ('premium.mult_bronze_pct', 150), ('premium.mult_prata_pct', 200), ('premium.mult_ouro_pct', 300),
  ('premium.saves_sem_plano', 1), ('premium.saves_bronze', 1), ('premium.saves_prata', 2), ('premium.saves_ouro', 3),
  ('pacote.ap1', 300), ('pacote.ap10', 2700), ('pacote.album1', 500), ('pacote.album3', 1400),
  ('pacote.rubi5_raro', 2), ('pacote.rubi5_epico', 5), ('pacote.rubi_album1', 1), ('pacote.limite_minuto', 20),
  ('sorteio.peso_comum', 60), ('sorteio.peso_raro', 28), ('sorteio.peso_epico', 10), ('sorteio.peso_lendario', 2),
  ('sorteio.dourado_bp', 50), ('sorteio.fig_dia_pct', 20),
  ('sorteio.rubi_album_raro', 70), ('sorteio.rubi_album_epico', 22), ('sorteio.rubi_album_lendario', 8),
  ('destaque.desconto_min', 10), ('destaque.desconto_max', 50),
  ('album.completo_base_coins', 150), ('album.completo_coins_por_fig', 10), ('album.completo_bonus_coins', 100),
  ('album.completo_base_xp', 200), ('album.completo_xp_por_fig', 15), ('album.quase_max', 3),
  ('evolucao.custo_1', 3), ('evolucao.custo_2', 10), ('evolucao.custo_3', 25), ('evolucao.custo_4', 50), ('evolucao.custo_5', 100);
```

Se o passo 0.1 trouxer valores reais diferentes, **troque os números do `INSERT` antes de a migration ir ao ar**
(migration aplicada não se corrige; depois disso, só pelo painel).

### Migration `030_pacotes.sql` (fatia 5)

```sql
-- 030: pacotes de figurinhas (docs/plano-economia-etapa2.md). Histórico de cada pacote aberto.
CREATE TABLE IF NOT EXISTS sticker_pulls (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  op_id BIGINT UNSIGNED NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(16) NOT NULL,                        -- ap1|ap10|album1|album3|rubi5_raro|rubi5_epico|rubi_album1|gratis
  album_id CHAR(36) CHARACTER SET ascii NULL,
  n TINYINT UNSIGNED NOT NULL,
  cost_ap INT NOT NULL DEFAULT 0,
  cost_rubis INT NOT NULL DEFAULT 0,
  discount_pct TINYINT UNSIGNED NOT NULL DEFAULT 0,
  gold TINYINT(1) NOT NULL DEFAULT 0,
  xp INT NOT NULL DEFAULT 0,
  drawn TEXT NOT NULL,                              -- JSON [{id, rarity, novo}]
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY sticker_pulls_op (op_id),
  KEY sticker_pulls_user (user_id, created_at),
  KEY sticker_pulls_created (created_at),
  CONSTRAINT sticker_pulls_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Regras do banco que o código segue

- **Uma porta só** (`app/server/economia/carteira.server.ts`, função `operacao`):
  1. `INSERT IGNORE INTO wallets (user_id) VALUES (?)` (conta sem carteira, ex.: cadastro novo no futuro);
  2. `START TRANSACTION`; `SELECT * FROM wallets WHERE user_id = ? FOR UPDATE` (a trava serializa tudo da conta);
  3. `SELECT result FROM economy_ops WHERE idem_key = ? FOR UPDATE`: existindo, `COMMIT` e devolve o resultado guardado
     com `repetido: true`;
  4. roda a regra com `ctx = { conn, carteira, cfg, agora, creditar, debitar, darSave, notificar }`;
  5. grava `economy_ops` (com `result`), as linhas de `wallet_ledger` e o novo saldo em `wallets`; `COMMIT`.
  Erro em qualquer ponto → `ROLLBACK` (nada muda, nem o extrato).
- **Toda leitura de estado dentro da operação é `FOR UPDATE`** (carteira, `economy_ops`, `check_ins` do dia,
  `user_stickers` da figurinha). Em `REPEATABLE READ`, leitura simples usa a foto do começo da transação; a trava lê o
  valor de verdade.
- `debitar` com saldo insuficiente lança `SaldoInsuficiente` (vira resposta 409 com o que falta); nunca deixa saldo
  negativo.
- `creditar('ap')` também soma em `total_coins_earned`, `weekly_coins` e `monthly_coins` (zerando quando muda a semana,
  segunda-feira de Brasília, ou o mês), como o gatilho `tg_track_coins_earned` do antigo, para o Ranking da etapa 3.
  `creditar('xp')` soma em `weekly_xp`/`monthly_xp`, regrava `level = levelForXp(xp)` e, se o nível subiu, chama
  `pagarNiveisPendentes` **na mesma transação**.
- **Chaves de idempotência** (o cliente nunca escolhe a chave inteira):
  - check-in: `checkin:<user_id>:<dia lógico AAAA-MM-DD>`;
  - comprar save, abrir pacote, evoluir: `<kind>:<user_id>:<pedido>`, onde `pedido` é um UUID gerado no navegador ao
    montar o botão (validado com `z.string().uuid()`); clique duplo ou repetição de rede devolve o mesmo resultado;
  - recompensa de nível: `nivel:<user_id>:<L>` (além do `UNIQUE` de `level_reward_claims`);
  - álbum completo / quase: `album_completo:<user_id>:<album_id>`, `album_quase:<user_id>:<album_id>`;
  - primeiro pacote grátis: `gratis:<user_id>`.
- **Sorteio no servidor** com `crypto.randomInt` (nunca `Math.random`); as funções puras recebem um `rng` para os testes.
- **Configuração:** `lerConfig()` lê `economy_config` inteira (cache de 30 s, limpo ao salvar no painel). A lista de
  chaves (rótulo, grupo, unidade, mínimo, máximo, ajuda) fica em `app/lib/economia/config-chaves.ts` **sem valores**.
  Chave do catálogo ausente no banco → erro "Configuração ausente: <chave>" (a operação não roda; dinheiro falha
  fechado). Um teste confere que toda chave do catálogo está no `INSERT` da 029.
- **Preço visto x preço cobrado:** o navegador manda `precoVisto`; se o preço atual for outro (mudou no painel), a
  resposta é 409 "O preço mudou para X. Confirme de novo." e nada é cobrado.

## Servidor (arquivos)

**Novos**
- `app/lib/economia/config-chaves.ts`: `CHAVES` (lista acima, com `grupo`, `rotulo`, `ajuda`, `unidade`
  (`ap|rubis|xp|bp|pct|dias|hora|data|qtd`), `min`, `max`), `GRUPOS` na ordem do painel, `validarMudancas(atual, novas)`
  (mínimo/máximo; pesos do sorteio somam 100; pesos do Rubi-álbum somam 100; baú com `comum+bom+incomum+raro ≤ 10000`;
  `desconto_min ≤ desconto_max`; `virada_hora` 0–23).
- `app/lib/economia/regras.ts` (puro, sem banco): `diaCheckin(agora, viradaHora)` → "AAAA-MM-DD"; `proximaVirada(agora,
  viradaHora)` → ISO; `diaDoCiclo(seq)`; `recompensaDoDia(diaCiclo, cfg)` → `{ coins, xp }`; `multiplicadorPremium(plano,
  ate, agora, cfg)`; `maxSaves(plano, ate, agora, cfg)`; `calcularSequencia({ ultimo, seq, saves, comprados, maxSaves,
  hoje, corte, maxSeq })` → `{ nova, savesDepois, compradosDepois, savesUsados, perdeu }` (com a regra do corte: último
  check-in `≤ corte` e nenhum check-in depois da importação = continua, sem gastar save); `sequenciaVisivel(...)` (para
  o topo: 0 se perdeu e não tem saves que cubram); `sortearBau(roll0a9999, cfg)`; `marcoDoDia(diaCiclo, seq, premium)`.
- `app/lib/economia/sorteio.ts` (puro): `sortearRaridade(rng, pesos)`, `ORDEM_FALLBACK`, `figurinhaDoDia(ids, dia)`
  (md5 de `id + dia`, menor primeiro, igual ao antigo), `precoComDesconto(preco, pct)`, `custoEvolucao(estrelas, cfg)`.
- `app/server/economia/config.server.ts`: `lerConfig()`, `salvarConfig(adminId, mudancas)` (valida, grava, log,
  `admin_log` ação `economia_config`, limpa cache), `historicoConfig(limite)`, `voltarValor(adminId, logId)`.
- `app/server/economia/carteira.server.ts`: `operacao(userId, kind, idemKey, regra)`, `SaldoInsuficiente`,
  `extrato(userId, limite)` (para a ficha do usuário).
- `app/server/economia/niveis.server.ts`: `pagarNiveisPendentes(ctx, nivelNovo)` (para cada `level_rewards.level ≤ nível`
  sem `level_reward_claims`: grava a claim, credita AP/Rubis, `darSave` respeitando o máximo do plano, insere molduras,
  cores e emblemas com `INSERT IGNORE`, e uma notificação só com o total).
- `app/server/economia/checkin.server.ts`: `estadoCheckin(userId, agora)` (tudo que a tela precisa, só leitura),
  `fazerCheckin(userId, agora)`, `comprarSave(userId, pedido)`.
- `app/server/stickers/pacotes.server.ts`: `ofertaPacotes(userId, albumId?)` (preços com desconto, saldo, destaque,
  primeiro grátis disponível, figurinha do dia, chances), `abrirPacote(userId, { tipo, albumId?, pedido, precoVisto },
  rng?)`, `evoluirFigurinha(userId, stickerId, pedido)`, `conferirAlbum(ctx, albumId)` (completo e quase completo).
- `app/server/stickers/admin-figurinhas.server.ts`: resumo, álbuns com alertas, figurinhas do álbum com donos,
  `alternarSorteio(id, ativo)`, `editarFigurinha(id, { name, rarity })`.
- `app/server/economia/niveis-admin.server.ts`: resumo, distribuição por nível, trilha com "quantos chegaram",
  `salvarTrilha(adminId, linhas)`, `adicionarNivel`, `removerUltimo` (só se ninguém chegou).
- `app/server/notificacoes/notificacoes.server.ts`: `notificar(conn, userId, { type, message, link })`, `listar(userId,
  { naoLidas, antesDe, limite })`, `contarNaoLidas(userId)`, `marcarLidas(userId, ids | "todas")`, `linkDe(n)`
  (usa `link`; senão `album_near_complete:<slug>` → `/figurinhas/<slug>`; `post_id` → endereço da matéria; senão nulo),
  `limparAntigas()` (lidas com mais de 90 dias).
- Rotas: `app/routes/check-in.tsx` (loader + action), `app/routes/notificacoes.tsx`, `app/routes/api.eu-pacotes.ts`
  (GET oferta, POST `abrir|evoluir`), `app/routes/api.eu-notificacoes.ts` (GET lista/contagem, POST marcar lidas),
  `app/routes/admin/configuracoes.tsx`, `app/routes/admin/gamificacao.tsx`, `app/routes/admin/figurinhas.tsx`,
  `app/routes/admin/figurinhas-album.tsx`.
- Componentes: `app/components/economia/CartaoHoje.tsx`, `CalendarioCiclo.tsx`, `RegrasCheckin.tsx`;
  `app/components/stickers/LojaPacotes.tsx`, `BarraAlbum.tsx`, `RevelacaoPacote.tsx`, `ChancesDialog.tsx`;
  `app/components/layout/PainelNotificacoes.tsx`.
- Testes: `tests/economia-regras.test.ts`, `tests/sorteio.test.ts`, `tests/economia-config.test.ts`,
  `tests/economia-db.test.ts`, `tests/pacotes-db.test.ts`, `tests/notificacoes-db.test.ts`.

**Alterados**
- `db/migrations/029_economia.sql`, `030_pacotes.sql` (novas).
- `app/routes.ts`: tirar `check-in` e `notificacoes` de `FEATURE_SOON`; rotas novas; rotas do painel.
- `server-app.js` linha 54: acrescentar `check-in|notificacoes` à regex `no-store` **no mesmo commit em que a rota ganha
  loader com sessão**.
- `app/server/economia-topo.server.ts`: nível por `levelForXp(xp)`, sequência por `sequenciaVisivel`, mais
  `checkinDisponivel` e `naoLidas`.
- `app/routes/api.eu.ts` (tipos novos), `app/components/layout/UserMenu.tsx` (exportar `recarregarViewer()`),
  `AcoesLogado.tsx` (ponto no check-in, número no sino, painel de verdade), `EconomiaTopo.tsx`.
- `app/lib/stickers.ts`: remover `RARITY_WEIGHTS` e `GOLD_PULL_PCT` (as chances vêm da oferta).
- `app/server/stickers/stickers.server.ts`: desconto do destaque com `destaque.desconto_min/max`; **`importStickers`
  nunca apaga figurinha ou álbum que alguém tem** (passo 0.2).
- `app/components/stickers.tsx` (estrelas, fragmentos e "Evoluir" no diálogo de quem tem), `app/routes/figurinhas.tsx`,
  `app/routes/figurinha-album.tsx`.
- `app/lib/admin-nav.ts` (`pronto: true` em Figurinhas, Níveis, Custos), `app/lib/nav.ts` (menu: "Notificações").
- `app/server/admin/usuarios.server.ts` + `app/routes/admin/usuario.tsx` (cartão Economia com o extrato novo).
- `app/server/cron/jobs.server.ts` (limpeza de notificações e de `economy_config_log` com mais de 1 ano).
- Docs: `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md` (029 e 030), `docs/arquitetura.md` (a porta
  única passa a existir: nomes reais), `docs/design.md` (check-in e revelação).

## Telas

### Direção visual

O mesmo "Top 10 claro" do site: faixa escura no topo (`PageHeader`), cartões brancos `rounded-[20px]` com borda
`line`, vermelho da marca **só** no botão principal e no "hoje". A emoção vem de **um** momento por tela (abrir o baú,
virar a figurinha), não de enfeite espalhado: nada de degradê novo, confete ou brilho em tudo. Números grandes com
`tabular-nums`. Celular primeiro: o botão de resgatar e o de abrir pacote ficam visíveis sem rolar em 375 px.

### Tokens (os de `app/app.css`, claro / escuro)

| Uso | Claro | Escuro |
|---|---|---|
| Página / cartão / fundo afundado | `paper #faf7f7` / `surface #ffffff` / `sunken #f4eded` | `#121014` / `#1b171a` / `#231e21` |
| Texto / texto fraco / borda | `ink #1c1414` / `ink-soft #6e5f5f` / `line #efe6e6` | `#f4eff0` / `#ab9d9f` / `#2f282b` |
| Marca (ação principal, hoje) | `brand #c2352b`, `brand-soft #fbedec` | `#c2352b`, `#3a1b19` |
| AP Coins | `warn #8a5a00` sobre `warn-soft #fdf3dc` | `#f0b04a` / `#2e2412` |
| XP | `info #2558b8` / `info-soft #e9f0fc` | `#6f9cf0` / `#18233a` |
| Save, novo, sucesso | `ok #1f7a4d` / `ok-soft #e8f5ee` | `#4cc98f` / `#15291f` |
| Baú raro (roxo) | texto `#6d4fd6`, fundo `#efeafe` | `#c8b6ff`, `#2a2140` |
| Na faixa escura | chama `text-orange-400`, moeda `text-amber-300`, save `text-emerald-300` (como `EconomiaTopo`) | igual |
| Raridade das figurinhas | `RARITY_STYLE` de `app/lib/stickers.ts` (sobre fundo escuro) | igual |

Fonte Sora (já global). Tamanhos: número do prêmio `text-[2rem] font-extrabold leading-none` (40 px a partir de `sm`);
títulos de seção `text-[1.15rem] font-bold`; rótulos `text-[0.75rem] font-bold uppercase tracking-[0.12em] text-ink-soft`.
Raios: cartões 20 px, peças do calendário 14 px, botões pílula. Sombra do cartão de hoje:
`shadow-[0_18px_40px_-24px_rgba(60,20,20,.35)]`. Espaço entre seções: `mt-8` (celular) / `mt-10` (≥ 1024 px).
Animações novas em `app/app.css` (`@theme`): `--animate-pop: pop 280ms cubic-bezier(.2,.9,.3,1.3)` (escala .9 → 1.06
→ 1) e `--animate-subir: subir 320ms ease-out both` (translateY 6px + opacidade 0 → 0/1); todas com
`motion-reduce:animate-none`. Foco: o contorno global de 2 px já existente.

### `/check-in`

**Hierarquia:** (1) o cartão **Hoje** com o prêmio e o botão; (2) a sequência e os saves; (3) o calendário do ciclo;
(4) "Como funciona" (recolhido); (5) dois atalhos.

**Estrutura (celular, 375 px):**
1. `PageHeader` com `label="Check-in diário"`, título "Volte todo dia, cresça mais rápido", `intro` "Resgate uma vez
   por dia. O dia vira ao meio-dia (horário de Brasília)." (o horário vem de `checkin.virada_hora`). Dentro (`children`),
   uma linha de 3 pílulas `mt-6 flex flex-wrap gap-2`, cada uma `h-9 rounded-full border border-white/10 bg-white/[0.08]
   px-3 text-[0.85rem] font-bold tabular-nums`: `Flame` laranja "12 dias", `Shield` verde "Saves 1/3", `Trophy` âmbar
   "Recorde 48".
2. **Cartão Hoje** (`CartaoHoje`), `-mt-8 relative mx-4 rounded-[20px] border border-line bg-surface p-5` + sombra:
   - selo `rounded-full bg-brand-soft px-2.5 py-1 text-[0.75rem] font-bold text-brand dark:text-glow`: "Dia 12 de 30";
   - prêmio: ícone `Coins` 22 px `text-warn` + "+170" (`text-[2rem]`) + "AP Coins" (`text-[0.95rem] font-bold
     text-warn`); abaixo "+85 XP" `text-info font-bold`; se Premium, pílula `bg-warn-soft text-warn` "Premium Ouro · 3×";
   - se hoje é marco: faixa `rounded-xl bg-ok-soft text-ok px-3 py-2 text-[0.85rem] font-semibold` ("Dia 30: +500 AP
     Coins de bônus" / "Marco de 7 dias: +1 save (Premium)");
   - **botão** `mt-4 h-12 w-full rounded-full bg-brand text-brand-ink font-bold` com `Gift` 18 px: "Resgatar agora".
   - **Estados:**
     - *disponível*: como acima;
     - *enviando*: botão com `Loader2 animate-spin` "Resgatando…", `aria-busy`, desativado;
     - *resgatado agora* (resposta do servidor): o conteúdo vira o **resultado**: ícone `Gift` 48 px dentro de um círculo
       `size-20 rounded-full bg-sunken` com `animate-pop`; linhas com `animate-subir` em sequência (atraso 80 ms cada):
       "+170 AP Coins · +85 XP"; "Baú **Raro**: +200 AP Coins" num selo com a cor do nível do baú (comum `bg-sunken
       text-ink-soft`, bom `bg-info-soft text-info`, incomum `bg-ok-soft text-ok`, raro roxo, lendário `bg-warn-soft
       text-warn` + `Crown`); marco e save usado, se houver ("1 save usado: sua sequência continua"); nível novo, se
       subiu ("Nível 9! +250 AP Coins"). O topo é atualizado com `recarregarViewer()`;
     - *já resgatado hoje* (ao abrir a página): botão `bg-sunken text-ink-soft` desativado com `Check` "Resgatado hoje" e,
       abaixo, `Clock` "Próximo em 3 h 12 min" (contagem a cada 30 s a partir de `proximaVirada` vinda do servidor; nada
       de calcular o fuso no navegador);
     - *em risco* (faltou dia): acima do botão, `Notice` âmbar: "Você ficou 2 dias fora. Ao resgatar, 2 saves serão usados
       e a sequência continua." ou, sem saves suficientes, "Você ficou 2 dias fora e não tem saves: a sequência recomeça
       do dia 1.";
     - *erro*: `Notice tone="erro"` "Não foi possível registrar o check-in. Tente de novo." e o botão volta;
     - *sem sessão* (login fechado ou visitante): o cartão mostra "Entre para resgatar seu check-in" e o botão vira link
       `/login?volta=/check-in` (`bg-brand`); a página continua `noindex`.
3. **Saves** (dentro do cartão, separados por `border-t border-line pt-4 mt-4`): "Saves 1/3" com 3 escudos
   (`Shield` 18 px; cheio `text-ok fill-ok/20`, vazio `text-line`), texto `text-[0.8rem] text-ink-soft` "Um save cobre um
   dia que você faltou." e botão secundário pílula `h-9 border border-line px-3 text-[0.85rem] font-semibold` "Comprar
   save · 1 Rubi" (`Gem`). Desativado com `title` explicando: "No máximo do seu plano" ou "Faltam N Rubis".
4. **Calendário do ciclo** (`CalendarioCiclo`), título "Ciclo de 30 dias" + "12/30" à direita; barra fina `h-2
   rounded-full bg-sunken` com preenchimento `bg-brand` e marcas nos dias 7, 14, 21 e 30 (`w-0.5 h-3 bg-surface`).
   Grade `grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-10`, peças `rounded-[14px] border p-2 text-center
   min-h-[76px]`:
   - resgatado: `bg-sunken border-line`, `Check` 16 px `text-ok`, número do dia `text-ink-soft`;
   - hoje (a resgatar): `border-2 border-brand bg-brand-soft`, `Sparkles` `text-brand`;
   - futuro: `bg-surface border-line`, `+X` com `Coins` 12 px `text-warn` e "+Y XP" `text-[0.7rem] text-ink-soft`;
   - dias 7/14/21: selo no topo `-mt-4 mx-auto w-fit rounded-full px-1.5 text-[0.6rem] font-bold` "Save" (`bg-ok text-white`
     se Premium) ou "Marco" (`bg-sunken text-ink-soft`); dia 30: selo `bg-warn text-white` "+500".
   - O número mostrado é o dia **absoluto** da sequência (dia 31 aparece como "31" no lugar do 1), como no antigo.
5. **Como funciona** (`RegrasCheckin`): `<details>` em cartão; `summary` "Como funciona e chances do baú" com
   `ChevronDown` que gira 180°. Dentro: lista curta (virada ao meio-dia, ciclo de 30, marcos, saves por plano, bônus
   Premium) e tabela de 5 linhas do baú (nível, chance em %, prêmio), com os números da configuração.
6. **Atalhos:** 2 cartões lado a lado `grid grid-cols-2 gap-3`: "Abrir pacotes" (`Sparkles`, `/figurinhas`) e "Meu
   quarto" (`Sofa`, `/quarto`), `rounded-[14px] border border-line bg-surface p-4`, hover `border-brand/40`.

**Tela larga (≥ 1024 px):** `grid lg:grid-cols-[minmax(0,1fr)_360px] gap-8` dentro de `max-w-[1328px]`: à esquerda
calendário, "Como funciona" e atalhos; à direita o cartão Hoje fixo (`lg:sticky lg:top-[calc(var(--altura-topo)+16px)]`).
A coluna da direita inteira sobe sobre a faixa escura com `lg:-mt-16` (o cartão perde o `mx-4` e o `-mt-8` do celular).
Antes da grade, nada: o cartão Hoje vem primeiro no HTML (ordem do celular) e vai para a direita com `lg:order-2`.

**Topo do site:** o ícone `CalendarCheck` de `HEADER_ACOES` ganha um ponto `absolute top-2 right-2 size-2.5 rounded-full
bg-brand ring-2 ring-night` quando `economia.checkinDisponivel` (o `aria-label` vira "Check-in do dia (disponível)").
A chama do `EconomiaTopo` mostra a sequência visível (0 se perdeu de vez).

### `/figurinhas` e álbum: abrir pacotes

O HTML público não muda (cache da CDN). Tudo de pacote aparece **só no navegador**, com `ap_logado`, lendo
`GET /api/eu/pacotes` (e `?album=<id>` na página do álbum).

**Hierarquia em `/figurinhas`:** (1) a **Loja de pacotes** no alto, (2) os álbuns com o progresso (fatia 9 da
abertura, já feito).

1. **Loja de pacotes** (`LojaPacotes`), cartão `rounded-[20px] border border-line bg-surface p-4 sm:p-5` logo abaixo do
   `PageHeader`:
   - cabeçalho: "Abrir pacotes" + à direita os saldos em pílulas (`Coins` `text-warn` "12.450", `Gem` "3");
   - **primeiro pacote grátis** (se disponível), ocupa o lugar dos cartões: faixa `rounded-2xl bg-brand-soft p-4` com
     `Gift`, "Seu primeiro pacote é por nossa conta: 10 figurinhas." e botão `bg-brand` "Abrir grátis";
   - dois cartões de pacote `grid grid-cols-2 gap-3`: "1 figurinha" / "300 AP" e "Pacote de 10" / "2.700 AP" com a
     etiqueta `bg-ok-soft text-ok` "economize 300"; cada cartão inteiro é o botão (`rounded-2xl border border-line p-4
     text-left`, hover `border-brand/50`, foco com contorno); sem saldo: `opacity-60` e a linha "Faltam 120 AP" `text-warn`
     com link "Ganhe no check-in";
   - **destaque da semana**: linha `mt-3 flex items-center gap-3 rounded-xl bg-sunken p-2.5` com a capa 40×53
     (`rounded-md`), "Destaque da semana: <álbum>" e `bg-brand text-brand-ink` "−35%" → leva ao álbum;
   - "Com Rubis" recolhido (`<details>`): 2 cartões menores "5 figurinhas, 1 rara garantida · 2 Rubis" e "5 figurinhas,
     1 épica garantida · 5 Rubis";
   - rodapé: link "Chances" que abre `ChancesDialog` (tabela 60/28/10/2, pacote dourado 0,5%, figurinha do dia com a
     miniatura e "20% quando sair épica/lendária").
   - Carregando: 2 blocos `h-24 rounded-2xl bg-sunken animate-pulse`. Erro: a loja some (a página continua o catálogo).
2. **Barra do álbum** (`BarraAlbum`, na página do álbum, abaixo do progresso): "Sortear deste álbum" com 2 botões
   pílula "1 · 500 AP" e "3 · 1.400 AP" (com desconto: preço antigo riscado `line-through text-ink-soft` e o novo em
   `text-brand`), e "1 rara+ · 1 Rubi". Álbum sem figurinha no sorteio: botões desativados e "Este álbum não tem
   figurinhas no sorteio agora".
3. **Revelação** (`RevelacaoPacote`), diálogo em tela cheia `fixed inset-0 z-50 bg-night/95 text-night-ink`
   (`role="dialog"`, foco preso, `Esc` fecha só no resumo):
   - contador no topo "3/10" e botão "Pular" (vai ao resumo);
   - figurinha atual no centro, 220×293 px no celular (proporção 3:4), verso `bg-[#1b171a]` com o logo; toque/Enter
     vira (`rotateY` 180° em 420 ms, `motion-reduce`: troca com opacidade); borda e brilho por `RARITY_STYLE`; selo "NOVA"
     `bg-ok text-white` ou "+1 fragmento" `bg-white/10`;
   - pacote dourado: borda `#f2c14e` no diálogo inteiro e o texto "Pacote dourado!" antes da primeira;
   - **resumo**: grade `grid-cols-5` (10 figurinhas em 2 linhas no celular, miniaturas 60 px), novas primeiro e as mais
     raras antes; linhas "+120 XP", "4 novas · 6 repetidas (+6 fragmentos)"; se completou álbum, faixa `bg-warn-soft
     text-warn` "Álbum completo! +650 AP Coins · +800 XP"; botões "Abrir outro" (mesmo tipo, novo `pedido`) e "Fechar".
4. **Diálogo da figurinha** (`StickerDialog`, para quem tem): "Você tem ×3", estrelas `Star` 16 px (cheias `fill-[#f2c14e]
   text-[#f2c14e]`, vazias `text-white/25`), "Fragmentos 7/10" com barra, botão "Evoluir para ★★" (desativado sem
   fragmentos, com "Faltam 3 fragmentos").

### Notificações (sino e `/notificacoes`)

- **Sino** (`AcoesLogado` → `PainelNotificacoes`): número `absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full
  bg-brand px-1 text-[0.65rem] font-bold text-white ring-2 ring-night` ("9+" acima de 9), vindo de `economia.naoLidas`
  no `/api/eu` e atualizado a cada 60 s **só com a aba visível** (`GET /api/eu/notificacoes?contagem=1`) e ao voltar
  para a aba. O painel (o mesmo de hoje, 360 px) lista as 8 últimas: ícone em círculo `size-8 rounded-full bg-sunken`
  (`Coins` álbum/nível, `Flame` sequência, `Sparkles` blog, `MessageCircle` resposta, `Album` quase completo, `Bell`
  resto), texto `text-[0.875rem] line-clamp-2`, "há 2 h" `text-[0.75rem] text-ink-soft`; não lida com ponto `bg-brand`
  à esquerda e fundo `bg-brand-soft/50`. Topo: "Notificações" + botão de texto "Marcar todas como lidas". Rodapé: link
  "Ver todas" → `/notificacoes`. Estados: carregando (3 linhas `animate-pulse`), vazio (o de hoje), erro ("Não deu para
  carregar." + "Tentar de novo"). Abrir o painel **não** marca como lida; clicar num aviso marca aquele e navega.
- **`/notificacoes`** (sessão, `no-store`, `noindex`): `PageHeader` `label="Sua conta"` título "Notificações"; `Abas`
  "Todas · Não lidas (N)"; grupos "Hoje", "Ontem", "Esta semana", "Antes" (`text-[0.75rem] font-bold uppercase
  text-ink-soft`); linhas de 64 px no mínimo, largura total no celular; "Carregar mais" (30 por vez, por `created_at`/`id`);
  no fim, cartão "No celular" com `Smartphone`: "Avisos no celular voltam em breve." Sem sessão: "Entre para ver suas
  notificações" com link para `/login?volta=/notificacoes`.
- Menu do usuário (`USER_MENU`): "App e notificações" vira "Notificações" (pergunta 6).

### Painel

Seguem o kit `app/components/admin/ui.tsx` (`Cabecalho`, `Cartao`, `Numero`, `Selo`, `Abas`, `Tabela`, `Botao`,
`Aviso`, `Confirmar`, `BarraAcoes`, `Vazio`), um só bloco escuro por tela, `requireAdmin` em todo `loader`/`action`.

- **Custos** (`/admin/configuracoes`): `Cabecalho` "Custos e recompensas" ("Valores do check-in, dos pacotes e dos
  prêmios. Mudou aqui, vale na hora."). `Abas` por grupo (Check-in · Baú · Saves e Premium · Pacotes · Sorteio · Álbum ·
  Evolução) + "Histórico". Cada valor numa linha: rótulo e ajuda à esquerda; à direita campo numérico `w-28 text-right
  tabular-nums` (16 px no celular), pílula da unidade com a explicação calculada ("= 60%", "= 1,5×", "12h"), "padrão 50"
  e "mudou em 06/12: 40 → 50". Campo alterado: `border-warn bg-warn-soft`. `BarraAcoes` com "Salvar (N)". Mudança 3×
  maior ou menor, ou zerar, pede `Confirmar`. Regras cruzadas ao vivo: no Baú, o bloco escuro mostra as 5 chances
  somadas ("Lendário fica com 0,02%"); no Sorteio, `Aviso` vermelho se os pesos não somam 100 (e salvar desativa).
  Histórico: `Tabela` das 200 últimas (quando, chave, de → para, quem) com "Voltar" por linha.
- **Figurinhas** (`/admin/figurinhas`): 4 `Numero` (álbuns, figurinhas e quantas fora do sorteio, colecionadores,
  pacotes em 30 dias com AP e Rubis gastos), cartão "Destaque da semana" (álbum e %), lista de álbuns com capa,
  "N figurinhas", `RarityBar`, "completaram: N" e `Selo` de alerta (vazio, nada no sorteio, sem rara no sorteio, sem
  capa, figurinha sem imagem). Álbum (`/admin/figurinhas/:id`): grade com miniatura, nome, raridade (seletor), "N têm",
  interruptor "No sorteio" (`active`). Sem apagar nem enviar imagem nesta etapa.
- **Níveis** (`/admin/gamificacao`): 4 `Numero` (contas, maior nível, subidas em 30 dias, AP pago em 30 dias), barras
  "quantas pessoas em cada nível" (o bloco escuro), `Tabela` da trilha (nível, XP total, chegaram, AP, Rubis com aviso
  "Rubi é moeda paga", saves, moldura/cor/emblema por id, texto extra) editável com um "Salvar" para tudo, "Adicionar
  nível" (sugere `50 + (L−1)×25`), "Remover o último" (só se ninguém chegou) e um simulador "até o nível N: X AP, Y saves,
  Z XP".

## Segurança

- **Nada vem do cliente além da intenção:** quem é (sessão `exigirUsuario`, que também confere a origem), o dia, a
  sequência, o prêmio, o preço, o desconto, o sorteio e o destaque são decididos no servidor. O cliente manda só `intent`,
  `tipo`, `albumId`, `pedido` (UUID) e `precoVisto`, validados com `zod`.
- **Uma ação por dia:** chave `checkin:<user>:<dia>` + `UNIQUE (user_id, check_in_date)` + trava da carteira. Dia lógico
  calculado no servidor com `Intl` em `America/Sao_Paulo` (sem horário de verão desde 2019, mas sem `-03:00` fixo) e a
  virada de `checkin.virada_hora`.
- **Concorrência:** duas abas, clique duplo e repetição de rede caem na trava `FOR UPDATE` da carteira; a segunda vê a
  operação gravada e devolve o mesmo resultado.
- **Saldo nunca negativo:** `debitar` confere antes; teste com duas compras simultâneas para saldo de uma.
- **Limite:** `pacote.limite_minuto` (conta `economy_ops` do tipo `pacote` no último minuto, índice `user_id, kind,
  created_at`); acima → 429 "Calma: muitos pacotes em pouco tempo."
- **Admin das variáveis** (`id "admin"`) não tem carteira: check-in e pacotes mostram "Entre com uma conta de usuário".
- **Cache:** `/check-in` e `/notificacoes` entram na regex `no-store` do `server-app.js` no mesmo commit em que ganham
  loader com sessão; `/figurinhas` continua público e igual para todos (a loja vem de `/api/eu/pacotes`).
- **Painel:** `requireAdmin` em tudo; cada mudança de configuração ou trilha vai para `economy_config_log`/`admin_log`.
- **Login fechado** continua valendo: `obterUsuarioLogado` devolve `null` em "fechado", e as telas mostram "Entre…".

## Testes (banco de verdade)

Mesmo esqueleto de `tests/auth-db.test.ts`: `createDB({ version: "8.4.x" })`, `migrate(config)`, `setPool(...)`, conta
inventada `@example.com`. Rodar o Vitest a partir de `C:\` maiúsculo.

- `tests/economia-regras.test.ts` (puro): 11:59 e 12:00 de Brasília dão dias lógicos diferentes; 23:59 e 00:01 o mesmo;
  dia 30 → 31 vira ciclo 1; prêmio do dia 1 = 60/30 e do dia 30 = 350/175; Ouro 3× arredonda para baixo; faltou 2 com
  2 saves → continua e gasta os grátis antes; faltou 2 com 1 save → perde tudo e volta a 1; corte de importação continua
  sem gastar save; 365 → 1; limites do baú (5999, 6000, 9999).
- `tests/sorteio.test.ts`: pesos com `rng` fixo caem na raridade certa; fallback quando falta raridade; figurinha do dia
  estável no dia e muda no seguinte; desconto arredondado e nunca abaixo de 1.
- `tests/economia-config.test.ts`: toda chave de `CHAVES` está no `INSERT` da `029_economia.sql` (ler o arquivo);
  `validarMudancas` recusa pesos que não somam 100, baú acima de 10000, valor fora do mínimo/máximo.
- `tests/economia-db.test.ts`: check-in paga uma vez; **`Promise.all` de 2 check-ins** = 1 pagamento e 2 respostas iguais;
  `wallet_ledger.balance_after` da última linha = saldo da carteira; subir de nível paga `level_rewards` uma vez (e não
  paga nível já em `level_reward_claims`); comprar save sem Rubis → 409 e nada muda; save acima do máximo do plano se perde;
  configuração ausente → erro e nada gravado.
- `tests/pacotes-db.test.ts` (com `rng` injetado): débito exato; sem saldo → nada muda; **2 pacotes simultâneos com saldo
  para 1** → 1 ok, 1 `SaldoInsuficiente`; mesmo `pedido` 2 vezes = 1 débito; só figurinhas `active = 1`; pacote de álbum
  só daquele álbum; repetida soma `count` e `fragments`; completar álbum paga uma vez; primeiro grátis uma vez e não para
  quem já tem figurinha; desconto só no álbum da semana; `precoVisto` diferente → 409 sem cobrar; evoluir gasta os
  fragmentos certos e para em 5.
- `tests/notificacoes-db.test.ts`: listar, contar, marcar uma/todas, só as da própria conta, limpeza das lidas antigas.

## Passos (fatias pequenas, na ordem)

Marcação: **[C]** Claude, **[D]** dono. Cada fatia: `npm run typecheck`, `npm test` (de `C:\`), `npm run build`, commit e
push. Migration: o Claude acompanha o deploy e o log do Coolify e confere em `schema_migrations`.

### Fatia 0 — Preparação (P)
0.1 **[C]** Conferir os valores reais do antigo: copiar o dump `C:\Users\evsli\animeprofile-backup\animeprofile_261115.backup`
    para uma pasta temporária na VPS, restaurar só `public.system_config`, `public.level_rewards` e
    `public.streak_milestones_config` num PostgreSQL descartável (como `scripts/import/gerar-pacote.sh`), listar
    `key, value_int` das categorias `checkin*`, `figurinhas`, `premium*`, `album*`, apagar container e cópia. Anotar a
    tabela "valor real x padrão" neste plano e ajustar o `INSERT` da 029 (pergunta 3). *Verificar:* nenhuma cópia do dump
    sobra na VPS.
0.2 **[C]** `importStickers`: nunca apagar figurinha que esteja em `user_stickers` nem álbum com figurinha que alguém tem
    (só listar como "fora do antigo"). Teste. *Verificar:* teste com uma figurinha com dono que some do snapshot.
0.3 **[C]** `UserMenu.tsx`: `recarregarViewer()` (zera `iniciou`, refaz o `fetch`, mantém o estado atual até a resposta).

### Fatia 1 — Base da economia (M)
1.1 **[C]** Migration `029_economia.sql` (seção "Desenho de dados").
1.2 **[C]** `config-chaves.ts`, `config.server.ts`, `tests/economia-config.test.ts`.
1.3 **[C]** `carteira.server.ts` (`operacao`, `creditar`, `debitar`, `darSave`, períodos semanal/mensal, nível por XP) e
    `niveis.server.ts`; `notificar` mínimo em `notificacoes.server.ts`. `tests/economia-db.test.ts` (parte da carteira e
    do nível).
1.4 **[C]** `economia-topo.server.ts` com `levelForXp(xp)`; ficha `/admin/users/:id`: cartão Economia mostra as 20
    últimas linhas de `wallet_ledger` (quando, origem, moeda, delta) acima do histórico importado.
*Pronto:* migration no ar; nada muda para o usuário.

### Fatia 2 — Check-in com marco simples (M)
2.1 **[C]** `regras.ts` (dia lógico, ciclo, prêmio, Premium, sequência sem saves, marcos 30 e 365, corte da importação) +
    `tests/economia-regras.test.ts`.
2.2 **[C]** `checkin.server.ts`: `estadoCheckin` e `fazerCheckin` (prêmio do dia × Premium, XP, marco 30/365 com
    notificação, emblema do 365 em `user_custom_emblems` com `is_equipped = 0`, linha em `check_ins` com `op_id`, extrato).
    Testes de banco do check-in (inclusive simultâneo).
2.3 **[C]** Rota `/check-in` (sai de `FEATURE_SOON`; `server-app.js` com `check-in` na regex **no mesmo commit**) com
    `CartaoHoje` (estados disponível, enviando, resgatado, já resgatado, erro, sem sessão), as pílulas do topo e
    `CalendarioCiclo`. Action com `useFetcher`, intent `resgatar`.
2.4 **[C]** Topo: `checkinDisponivel` no `/api/eu`, ponto no ícone, chama com `sequenciaVisivel`, `recarregarViewer()`
    depois do resgate.
*Pronto:* com a conta de teste liberada, resgatar dá o prêmio do dia certo, o segundo clique diz "Resgatado hoje", o
extrato da ficha mostra as linhas e o ponto do topo some.

### Fatia 3 — Baú, saves e níveis (M)
3.1 **[C]** Baú do dia (`sortearBau` com `crypto.randomInt(10000)`), gravado em `check_ins.chest_*`; revelação no
    `CartaoHoje` (animações `pop`/`subir`).
3.2 **[C]** Saves: uso automático no check-in, perda total sem saves suficientes, +1 grátis nos dias 7/14/21 para
    Premium, compra com Rubis (`comprarSave`, intent `comprar_save`, `pedido`), aviso "em risco" no cartão.
3.3 **[C]** Recompensas de nível na subida (já ligadas pela carteira) aparecendo no resultado do check-in.
3.4 **[C]** `RegrasCheckin` ("Como funciona" e chances do baú com os números da configuração) e os atalhos.
*Pronto:* testes de saves e de nível passam; em 375 px o botão aparece sem rolar; em 1440 px o cartão fica fixo à direita.

### Fatia 4 — Notificações (M)
4.1 **[C]** `notificacoes.server.ts` completo, `api.eu-notificacoes.ts`, `naoLidas` no `/api/eu`, testes.
4.2 **[C]** `PainelNotificacoes` no sino (número, lista, marcar lidas, estados) com a consulta de 60 s só com a aba visível.
4.3 **[C]** Rota `/notificacoes` (sai de `FEATURE_SOON`, entra na regex `no-store` no mesmo commit), menu "Notificações".
4.4 **[C]** Limpeza diária (lidas com mais de 90 dias) em `jobs.server.ts`.
*Pronto:* as notificações importadas aparecem com texto e link; marcar todas zera o número do sino.

### Fatia 5 — Pacotes: servidor (M)
5.1 **[C]** Migration `030_pacotes.sql`.
5.2 **[C]** `sorteio.ts` + `tests/sorteio.test.ts`.
5.3 **[C]** `pacotes.server.ts`: `ofertaPacotes`, `abrirPacote` (ap1, ap10, album1, album3 com desconto da semana, dourado,
    figurinha do dia só no geral, só ativas, XP, repetidas → fragmentos, `conferirAlbum` completo/quase com notificação,
    limite por minuto, `precoVisto`), primeiro pacote grátis (`gratis:<user>`; disponível só se a conta não tem nenhuma
    linha em `user_stickers` nem em `sticker_pulls`). `weeklyFeaturedAlbum` com `destaque.desconto_min/max`.
5.4 **[C]** `api.eu-pacotes.ts` (GET oferta, POST `abrir`) + `tests/pacotes-db.test.ts`.
*Pronto:* testes passam; nada aparece no site ainda.

### Fatia 6 — Pacotes: telas (M)
6.1 **[C]** `LojaPacotes` em `/figurinhas` (só no navegador, com `ap_logado`), `ChancesDialog`; tirar `RARITY_WEIGHTS` e
    `GOLD_PULL_PCT` de `app/lib/stickers.ts`.
6.2 **[C]** `RevelacaoPacote` (pilha, virar, pular, resumo, dourado, álbum completo) e atualização da coleção na tela e do
    topo (`recarregarViewer()`).
6.3 **[C]** `BarraAlbum` na página do álbum (com desconto riscado quando é o destaque).
*Pronto:* em 375 px, abrir o pacote de 10 mostra as 10, o resumo e o saldo novo no topo; visitante vê a página igual a hoje
(conferir com `curl` que o HTML de `/figurinhas` não mudou para quem não tem cookie).

### Fatia 7 — Rubis e estrelas (P)
7.1 **[C]** Pacotes com Rubis (`rubi5_raro`, `rubi5_epico`, `rubi_album1`) no servidor e no "Com Rubis" da loja e da barra
    do álbum (pergunta 4).
7.2 **[C]** `evoluirFigurinha` + "Evoluir" no diálogo da figurinha (pergunta 5).

### Fatia 8 — Painel Custos (M)
8.1 **[C]** `admin/configuracoes.tsx`: abas por grupo, campos, confirmação de mudança grande, regras cruzadas ao vivo,
    histórico com "Voltar"; `pronto: true` em Custos.
*Pronto:* mudar `checkin.base_coins` no painel muda o prêmio mostrado em `/check-in` em até 30 s; o histórico registra.

### Fatia 9 — Painel Figurinhas (M)
9.1 **[C]** `admin/figurinhas.tsx` e `admin/figurinhas-album.tsx` (resumo, destaque, alertas, raridade, "No sorteio");
    `pronto: true`.
*Pronto:* tirar uma figurinha do sorteio faz ela parar de sair (teste já cobre) e continuar na coleção de quem tem.

### Fatia 10 — Painel Níveis (M)
10.1 **[C]** `admin/gamificacao.tsx` (resumo, distribuição, trilha editável, adicionar/remover, simulador); `pronto: true`.

### Fatia 11 — Docs (P)
11.1 **[C]** `banco-de-dados.md` (029, 030), `arquitetura.md` (nomes reais da porta única), `design.md` (check-in,
     revelação, sino), status e próximos passos no `README.md`, `decisoes.md`.

## Riscos e cuidados

- **Cache da CDN:** nenhuma página pública lê sessão. `/check-in` e `/notificacoes` entram na regex `no-store` antes (no
  mesmo commit) de ganhar loader com sessão. A loja de pacotes é só cliente.
- **`importStickers` apaga o que sumiu do antigo:** com a coleção real, isso apagaria figurinhas de quem tem. A fatia 0.2
  vem antes de qualquer pacote.
- **`wallets.level` importado pode não bater com o XP** (o `perform_check_in` antigo não atualizava o nível): o topo e a
  carteira usam sempre `levelForXp(xp)`; a primeira subida de nível paga os níveis pendentes de uma vez (é o certo: no
  antigo pagava ao abrir o site).
- **Valores reais x padrões:** a 029 não se corrige depois de aplicada; conferir o dump (0.1) antes.
- **MariaDB:** JSON gravado como texto (nada de `CAST(? AS JSON)`); `CHECK` com nomes únicos.
- **React Router:** loaders usam `routePath` (o clique pede `.data`); `npm run build` antes do push.
- **Vitest:** rodar de `C:\` maiúsculo.
- **Mudar `checkin.virada_hora` com gente usando** pode dar um dia lógico mais curto ou mais longo; o painel pede
  confirmação com esse texto.
- **Premium vencido no meio do dia:** o multiplicador e o máximo de saves são lidos na hora da operação.
- **Figurinhas fora do sorteio** impedem completar o álbum para quem não tem; o painel avisa ("ninguém novo completa").
- **Migrations:** o Claude aplica (deploy + log do Coolify), sem pendência para o dono.

## Como verificar

- `npm run typecheck`, `npm test` (de `C:\`), `npm run build`.
- Local, com a conta de teste liberada: resgatar o check-in, recarregar ("Resgatado hoje"), mudar a hora do sistema para
  depois do meio-dia seguinte (ou o `agora` injetado no teste) e ver o dia 2; abrir pacote de 1 e de 10; completar um álbum
  pequeno de teste; ver as notificações no sino.
- Produção: `curl -sI https://animeprofile.com.br/check-in` com `no-store`; `curl -s https://animeprofile.com.br/figurinhas`
  sem cookie igual ao de antes (sem "Abrir pacotes" no HTML); `/admin/configuracoes`, `/admin/figurinhas`,
  `/admin/gamificacao` abrem em 375 px sem rolagem lateral.
- Conferência de dinheiro (SQL, depois do primeiro dia aberto): para cada conta com linhas novas,
  `wallets.ap_coins` = `balance_after` da última linha `ap` de `wallet_ledger`; nenhuma carteira negativa; nenhum
  `check_ins` repetido por dia.

## O que depende do dono

- **[D]** Responder as perguntas abaixo (todas têm recomendação; sem resposta, o Claude segue a recomendada).
- **[D]** Conferir no celular `/check-in` e a revelação do pacote com a própria conta (liberada em "Só a lista").
- **[D]** Depois da fatia 8, revisar os valores na tela Custos (são os do antigo).

## Perguntas em aberto

1. **Sequência de visita automática** (`touch_daily_streak`, que pagava AP e XP só por abrir o site nos dias 3, 7, 15, 30,
   60 e 100): acabar com ela e ficar só com a sequência do check-in? **Recomendado: sim.** Eram duas sequências com regras
   diferentes, a figurinha de prêmio nunca foi entregue e o topo já mostrava a do check-in.
2. **Virada do dia:** manter ao **meio-dia** de Brasília, como no antigo, ou passar para meia-noite? **Recomendado: meio-dia**
   (é o que os 171 conheciam; fica em `checkin.virada_hora` e dá para mudar no painel).
3. **Valores:** usar os valores reais do dump de 15/11 (quando forem diferentes dos padrões das migrations, ex.: o pacote de 10
   pode estar em 2.500 e não 2.700)? **Recomendado: sim, os reais** (passo 0.1).
4. **Pacotes com Rubis já nesta etapa** (gastar os 860 Rubis que os usuários têm, antes de a compra de Rubis voltar na
   etapa 3)? **Recomendado: sim** (é dinheiro que já pagaram; a fatia é pequena).
5. **Estrelas (evoluir com fragmentos)** sem o Fig Battle, que saiu: manter? **Recomendado: sim**, como enfeite da figurinha:
   os fragmentos já existem na coleção importada e sem isso não servem para nada.
6. **`/notificacoes`:** virar a lista de avisos (com um cartão "No celular: em breve") e o menu passar de "App e
   notificações" para "Notificações"? **Recomendado: sim**; as preferências de push voltam quando o push voltar.
