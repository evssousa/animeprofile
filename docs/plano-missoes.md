# Plano: Missões (temporário, 2026-12-10)

## Objetivo

Abrir o sistema **Missões**: tarefas diárias, semanais e únicas que dão AP Coins e XP pelo que já dá para fazer no site
hoje, com um catálogo orientado a dados em que **cada recurso novo ganha missões com uma linha no catálogo e uma chamada
`registrarEvento`**. As missões complementam o check-in, sem substituí-lo, e têm teto diário.

## Contexto

- **Pedido do dono (2026-12-10):** "vamos dar uma pausa nas personalizações e continuar a criar mais sistemas. Para que os
  usuários consigam mais coins, vamos incluir as Missões. Por enquanto, só com o que dá para fazer no site no momento, e a
  cada coisa que adicionarmos ao site, adicionamos também mais missões."
- **O que já existe:**
  - Sistema `missoes` no catálogo (`app/lib/sistemas.ts`): grupo Recompensas, `requer: ["checkin"]`, rotas `/missoes` e
    `/conquistas`, `telaExiste: false`, **desligado**. Hoje as duas rotas caem em `routes/contas-em-breve.tsx` (lista
    `FEATURE_SOON` em `app/routes.ts`).
  - Item "Missões" no menu lateral (`app/lib/nav.ts`, `soon: true`).
  - Porta única da carteira: `operacao(userId, kind, idemKey, regra)` em `app/server/economia/carteira.server.ts`, com
    `ctx.creditar("ap"|"xp")` e `ctx.notificar` dentro da transação. `economy_ops.kind` tem até 24 caracteres;
    `wallet_ledger.source`, até 30; `idem_key`, até 160.
  - Configuração editável `economy_config` (catálogo em `app/lib/economia/config-chaves.ts`; a tela Custos,
    `/admin/configuracoes`, monta uma aba por `GRUPOS`). O teste `tests/economia-config.test.ts` confere que as chaves do
    catálogo e as do `INSERT` das migrations são as mesmas.
  - Virada do dia lógico: `diaCheckin(agora, cfg["checkin.virada_hora"])` e `proximaVirada` em `app/lib/economia/regras.ts`
    (padrão 12 h, Brasília).
  - Check-in: 60 AP no dia 1 e 350 AP no dia 30 do ciclo (média de cerca de 205 AP), mais o baú. Pacote geral: 300 AP.
  - Sino: tabela `notifications` (`type`, `message`, `link`), `notificar(conn, userId, …)`.
  - Próxima migration livre: **050** (a última é `049_p_comentario_variedade.sql`).
- **O que veio do site antigo (migration 020, espelhos importados):** `quest_catalog` (76 missões), `user_quest_slots`
  (2.008 linhas), `quest_progress` (o "resgatado" das épicas, `quest_id = '<código>:<chave lifetime>'`). O painel já lê
  `user_quest_slots.claimed` na ficha do usuário ("Missões concluídas").

### Como eram as Missões no antigo (extraído de `animeprofile-old`)

- Catálogo `quest_catalog` (código, período `daily|weekly|monthly|lifetime`, meta, coins, xp, rota, `is_mandatory`, `weight`,
  `min_level`, `requires_feature`, `is_active`).
- Cada pessoa recebia, por período, as obrigatórias e mais 2 sorteadas pelo peso (`user_quest_slots`).
- **O progresso não era gravado.** Era recalculado a cada leitura por uma cadeia de funções SQL `_quest_current_counter`,
  que contava linhas de outras tabelas (`quiz_plays`, `gacha_pulls`…).
- Viradas: a diária ao meio-dia de São Paulo, a semanal na segunda e a mensal no dia 1.
- Épicas sem reset escritas direto na função `get_user_quests`: nível 5 (800 AP), nível 10 (2.000 AP), sequência de 30 dias
  (3.000 AP e 1.500 XP), 10 seguidores e seguir 10 membros.
- Valores típicos: diárias de 40 a 50 AP e semanais de 220 a 240 AP. O "Dia perfeito" (todas as diárias resgatadas) dava
  150 AP.
- Resgate manual, com "Resgatar todas". Premium multiplicava os coins. Trocar uma missão custava Rubis.
- Sistema desligado pausava as missões dele e tirava das listas quem ainda não tinha resgatado.

**O que não vale mais:**

| Do antigo | Agora | Por quê |
|---|---|---|
| Contagem recalculada por SQL a cada leitura | Progresso **gravado** por evento (`registrarEvento`) | O banco é MySQL/MariaDB, sem funções em cadeia; contar no momento do evento é barato e testável |
| Sorteio de 2 missões por período | Todas as ativas aparecem | Hoje são poucas missões; o sorteio volta quando houver 8 ou mais diárias (pergunta 3) |
| Mensais | Não existem | Ninguém completava; a semana já cobre o ritmo |
| Trocar missão com Rubis | Fora | Rubis só se compram, e o Premium está desligado |
| Premium multiplica os coins | Fora por agora | O Premium está desligado (pergunta 8) |
| Épicas escritas no código | Missões **únicas** no catálogo, com `legacy_code` para não pagar duas vezes | Catálogo único e editável |
| Valores de 40 a 240 AP e 150 do Dia perfeito | Valores menores (tabela abaixo) e teto diário | A economia nova paga menos no check-in; missões são complemento |
| Missões de raid, clã, fórum, feed, seguidores e jogo da memória | Fora | Esses recursos não existem no site novo |

## Decisões de desenho

1. **Duas camadas, separadas de propósito:**
   - **Tipos de evento** ficam no **código** (`app/lib/missoes/eventos.ts`). Cada linha diz o sistema dono, o modo de
     contar, a regra de repetição, o limite por dia e o ícone. Um tipo novo pede código, porque é preciso chamar
     `registrarEvento` em algum lugar.
   - **Missões** ficam no **banco** (`missions`): código, tipo de evento, período, meta, AP, XP, textos, link e ativa.
     Missão nova de um tipo que já existe = uma linha (migration ou "Nova missão" no `/admin/missoes`).
2. **Progresso gravado** em `mission_progress` (uma linha por pessoa, missão e período). Missão de período que já passou
   simplesmente não aparece: a chave do período muda.
3. **Repetição e anti-abuso** em `mission_events` (chave de repetição única + limite por dia + cronômetro no servidor).
4. **Resgate manual** ("Resgatar" e "Resgatar todas") pela porta única, chave `missao:<userId>:<code>:<periodo>`. O sino
   avisa quando há missões prontas, com no máximo 1 aviso não lido, que se atualiza. Recomendado na pergunta 1.
5. **Sistema fechado:** a missão não aparece **e não conta** (`registrarEvento` sai cedo). Missões de sistemas hoje
   fechados nascem com `is_active = 0` ("preparadas"); o dono liga em `/admin/missoes` quando abrir o sistema.
6. **Teto diário de AP e XP** para diárias + bônus e **teto semanal de AP** para semanais. O painel não deixa salvar um
   catálogo que passe do teto, e o resgate corta no teto por segurança.
7. **As tabelas do antigo ficam como histórico, só leitura.** Servem para três coisas:
   - as únicas com `legacy_code` já resgatadas no antigo (`quest_progress.claimed_at`) aparecem como "Resgatada no site
     antigo" e não pagam de novo;
   - a tela mostra "No site antigo você resgatou N missões" (de `user_quest_slots.claimed = 1`);
   - a ficha do usuário no painel soma antigo + novo.

   Nada é apagado nem migrado: os códigos antigos dependem de contadores que não existem mais.
8. **Virada:** a diária é a mesma do check-in (`checkin.virada_hora`, meio-dia). A semanal vira **na segunda-feira, na
   mesma hora**: a semana é a segunda-feira do **dia lógico**. Domingo às 11h59 ainda é a semana anterior.

## Tipos de evento (registro no código)

`app/lib/missoes/eventos.ts` (puro, pode ir para o navegador):

```ts
export type ModoEvento = "soma" | "valor";              // soma: +qtd; valor: progresso = valor atual (nível, sequência, perfil)
export type Repeticao = "livre" | "ref_dia" | "ref_sempre"; // livre: toda chamada conta; ref_dia: 1 vez por ref por dia lógico; ref_sempre: 1 vez por ref para sempre
export type TipoEventoDef = {
  tipo: string; rotulo: string; sistema: SistemaId | null; modo: ModoEvento; repeticao: Repeticao;
  limiteDia: number;              // eventos contados por conta por dia lógico (0 = sem limite; "valor" ignora)
  cronometro?: string;            // chave de economy_config com os segundos mínimos (ex.: "missoes.leitura_min_seg")
  icone: string;                  // nome do ícone lucide (mapa em app/components/missoes/icones.ts)
};
export const EVENTOS = [ ... ] as const satisfies readonly TipoEventoDef[];
export type TipoEvento = (typeof EVENTOS)[number]["tipo"];
```

| tipo | Sistema | Modo | Repetição | Limite/dia | Onde chamar | Hoje |
|---|---|---|---|---|---|---|
| `check_in` | `checkin` | soma | livre | 1 | `fazerCheckin` (checkin.server.ts), quando `!repetido` | ✅ funciona |
| `ler_materia` | null (News sempre no ar) | soma | ref_dia (ref = `posts.id`) | 20 | `/api/eu/missoes` `inicio`/`fim`, cronômetro `missoes.leitura_min_seg` | ✅ |
| `fazer_quiz` | `quiz` | soma | ref_dia (ref = slug) | 10 | action de `routes/quiz.tsx`, intent `finalizar`, com sessão e sem robô | ✅ |
| `abrir_pacote` | `figurinhas` | soma (1 por pacote) | livre | 50 | `abrirPacote` (pacotes.server.ts), quando `!repetido` | ✅ |
| `curtir_blog` | `blog` | soma | ref_sempre (ref = post do blog) | 20 | `alternar` (blog/leitor.server.ts), só com `acao === "curtir"` e `ligar` | ✅ |
| `publicar_blog` | `blog` | soma | ref_sempre (ref = post) | 3 | `publicar` (blog/autoria.server.ts), quando ok | ✅ |
| `completar_perfil` | `perfil` | valor (0 a 3: foto, capa, "Sobre você") | — | — | `salvarPerfil` e `salvarFoto` (perfil.server.ts) + reconciliação ao abrir `/missoes` | ✅ |
| `fixar_figurinha` | `figurinhas` | soma | ref_sempre (ref = `"vitrine"`) | 1 | `fixarFigurinha` com `fixar === true` | ✅ |
| `salvar_quarto` | `quarto` | soma | ref_sempre (ref = `"quarto"`) | 1 | `salvarQuartoDoUsuario` (mundo/usuario.server.ts), quando ok | ✅ |
| `nivel` | null | valor (nível pelo XP) | — | — | reconciliação ao abrir `/missoes` e `/api/eu/missoes` | ✅ |
| `sequencia` | `checkin` | valor (`wallets.max_streak_days`) | — | — | `fazerCheckin` + reconciliação | ✅ |
| `comentar` | `comentarios` | soma | ref_sempre (ref = id do comentário) | 10 | `comentar` (comentarios/escrita.server.ts), quando ok | ⏸ sistema fechado |
| `comprar_loja` | `loja` | soma | ref_sempre (ref = pedido) | 5 | `comprarItem` (loja.server.ts), quando `!repetido` | ⏸ sistema fechado |
| `equipar_item` | `loja` | soma | ref_dia (ref = item) | 5 | `equipar` (loja.server.ts), quando ok | ⏸ sistema fechado |

Tipos `valor` têm um leitor no servidor (`app/server/missoes/valores.server.ts`, `LEITORES: Record<tipo, (userId) => Promise<number>>`).
A reconciliação roda ao montar o estado da tela: lê o valor atual e grava `progress = GREATEST(progress, LEAST(target, valor))`.

## Catálogo inicial (seed da migration 050)

O orçamento abaixo usa os padrões `missoes.teto_diario_ap = 150`, `missoes.teto_diario_xp = 120` e
`missoes.teto_semanal_ap = 400`.

**Diárias** (viram ao meio-dia)

| code | Missão | tipo | Meta | AP | XP | Link | Ativa |
|---|---|---|---|---|---|---|---|
| `d_checkin` | Faça o check-in do dia | check_in | 1 | 10 | 10 | /check-in | sim |
| `d_ler_2` | Leia 2 matérias | ler_materia | 2 | 25 | 20 | /noticias | sim |
| `d_quiz_1` | Termine 1 quiz | fazer_quiz | 1 | 25 | 20 | /quiz | sim |
| `d_comentar_1` | Comente em 1 matéria | comentar | 1 | 20 | 15 | /noticias | sim (Comentários/Loja abertos) |

**Bônus "Dia completo"** (todas as diárias visíveis resgatadas): `missoes.bonus_dia_coins = 35`, `missoes.bonus_dia_xp = 20`.
Diárias ativas + bônus: 60 + 35 = **95 AP** e 50 + 20 = 70 XP. Com a de comentar: 115 AP e 85 XP, ainda dentro dos tetos. (A missão da Otaku TV foi retirada a pedido do dono em 2026-12-10.)

**Semanais** (viram segunda ao meio-dia)

| code | Missão | tipo | Meta | AP | XP | Link | Ativa |
|---|---|---|---|---|---|---|---|
| `s_checkin_5` | Check-in em 5 dias da semana | check_in | 5 | 90 | 60 | /check-in | sim |
| `s_ler_10` | Leia 10 matérias na semana | ler_materia | 10 | 70 | 50 | /noticias | sim |
| `s_quiz_3` | Termine 3 quizzes na semana | fazer_quiz | 3 | 50 | 40 | /quiz | sim |
| `s_pacote_3` | Abra 3 pacotes de figurinhas | abrir_pacote | 3 | 50 | 40 | /figurinhas | sim |
| `s_curtir_3` | Curta 3 posts do blog | curtir_blog | 3 | 40 | 25 | /blog | sim |
| `s_comentar_5` | Comente em 5 matérias na semana | comentar | 5 | 60 | 40 | /noticias | sim (Comentários/Loja abertos) |

Semanais ativas: **300 AP**. Com a de comentar: 360 AP, ainda dentro do teto de 400.

**Únicas** (uma vez por conta)

| code | Missão | tipo | Meta | AP | XP | Link | legacy_code | Ativa |
|---|---|---|---|---|---|---|---|---|
| `u_perfil` | Complete seu perfil (foto, capa e "Sobre você") | completar_perfil | 3 | 100 | 50 | /configuracoes | — | sim |
| `u_blog_post` | Publique seu primeiro post no blog | publicar_blog | 1 | 100 | 60 | /blog/editor | — | sim |
| `u_vitrine` | Fixe uma figurinha no seu perfil | fixar_figurinha | 1 | 50 | 25 | /figurinhas | — | sim |
| `u_quarto` | Monte e salve seu quarto otaku | salvar_quarto | 1 | 80 | 40 | /quarto | — | sim |
| `u_nivel_5` | Chegue ao nível 5 | nivel | 5 | 200 | 0 | /check-in | `epic_level_5` | sim |
| `u_seq_30` | Faça uma sequência de 30 dias | sequencia | 30 | 300 | 0 | /check-in | `epic_streak_30` | sim |
| `u_nivel_10` | Chegue ao nível 10 | nivel | 10 | 500 | 0 | /check-in | `epic_level_10` | sim |
| `u_loja_compra` | Compre seu primeiro item na Loja | comprar_loja | 1 | 50 | 25 | /loja | — | sim (Comentários/Loja abertos) |
| `u_loja_equipar` | Equipe um item no seu visual | equipar_item | 1 | 30 | 15 | /loja | — | sim (Comentários/Loja abertos) |

As únicas de nível e sequência dão **0 XP** para não haver laço entre XP de missão e prêmio de nível.

**Equilíbrio:** quem faz tudo ganha em média cerca de 110 AP por dia nas diárias e 300 / 7 ≈ 43 AP nas semanais, ou seja,
**~150 AP/dia**. O check-in rende cerca de 205 AP/dia mais o baú. As missões ficam em torno de 40% da renda, com um pacote
(300 AP) a cada ~2 dias só com missões: complemento, não substituto. As únicas somam 1.330 AP de uma vez (boas-vindas
espalhadas).

## Dados: migration `db/migrations/050_missoes.sql`

```sql
-- 050: Missões (docs/plano-missoes.md). Catálogo novo orientado a dados; progresso gravado por evento.
-- As tabelas do site antigo (quest_catalog, user_quest_slots, quest_progress) ficam como histórico, só leitura.
CREATE TABLE IF NOT EXISTS missions (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) CHARACTER SET ascii NOT NULL,          -- estável: entra na chave de idempotência; nunca muda
  event VARCHAR(32) CHARACTER SET ascii NOT NULL,         -- tipo em app/lib/missoes/eventos.ts
  period VARCHAR(8) CHARACTER SET ascii NOT NULL,         -- diaria | semanal | unica
  target INT UNSIGNED NOT NULL DEFAULT 1,
  coins INT UNSIGNED NOT NULL DEFAULT 0,
  xp INT UNSIGNED NOT NULL DEFAULT 0,
  title VARCHAR(80) NOT NULL,
  description VARCHAR(200) NOT NULL DEFAULT '',
  route VARCHAR(120) NULL,
  sort_order SMALLINT NOT NULL DEFAULT 100,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  legacy_code VARCHAR(60) NULL,                           -- única do antigo já resgatada (quest_progress) não paga de novo
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  updated_by VARCHAR(40) NULL,
  UNIQUE KEY missions_code (code),
  KEY missions_event (event, is_active),
  CONSTRAINT missions_period_chk CHECK (period IN ('diaria','semanal','unica'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mission_progress (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  mission_id SMALLINT UNSIGNED NOT NULL,
  period_key VARCHAR(12) CHARACTER SET ascii NOT NULL,    -- AAAA-MM-DD | S-AAAA-MM-DD (segunda) | unica
  progress INT UNSIGNED NOT NULL DEFAULT 0,
  target INT UNSIGNED NOT NULL,                           -- meta no 1º evento do período (mudar a meta vale no próximo período)
  completed_at DATETIME(3) NULL,
  claimed_at DATETIME(3) NULL,
  coins_paid INT UNSIGNED NOT NULL DEFAULT 0,
  xp_paid INT UNSIGNED NOT NULL DEFAULT 0,
  op_id BIGINT UNSIGNED NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, mission_id, period_key),
  KEY mission_progress_stats (mission_id, period_key),
  KEY mission_progress_user (user_id, period_key),
  CONSTRAINT mission_progress_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT mission_progress_mission_fk FOREIGN KEY (mission_id) REFERENCES missions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cada evento contado (ou começado, no cronômetro). dedupe_key: 'd:<dia>:<ref>' (ref_dia), 's:<ref>' (ref_sempre), NULL (livre).
CREATE TABLE IF NOT EXISTS mission_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  event VARCHAR(32) CHARACTER SET ascii NOT NULL,
  ref VARCHAR(64) CHARACTER SET ascii NULL,
  dedupe_key VARCHAR(80) CHARACTER SET ascii NULL,
  day_key CHAR(10) CHARACTER SET ascii NOT NULL,          -- dia lógico (virada do check-in)
  started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  counted_at DATETIME(3) NULL,                            -- NULL = cronômetro começado e ainda não concluído
  UNIQUE KEY mission_events_dedupe (user_id, event, dedupe_key),
  KEY mission_events_dia (user_id, event, day_key),
  KEY mission_events_limpeza (day_key),
  CONSTRAINT mission_events_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mission_bonus (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  period_key CHAR(10) CHARACTER SET ascii NOT NULL,       -- dia lógico
  coins INT UNSIGNED NOT NULL,
  xp INT UNSIGNED NOT NULL,
  op_id BIGINT UNSIGNED NULL,
  claimed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, period_key),
  CONSTRAINT mission_bonus_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('missoes.teto_diario_ap', 150), ('missoes.teto_diario_xp', 120), ('missoes.teto_semanal_ap', 400),
  ('missoes.bonus_dia_coins', 35), ('missoes.bonus_dia_xp', 20),
  ('missoes.leitura_min_seg', 40), ('missoes.limite_minuto', 30);

INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('d_checkin', 'check_in', 'diaria', 1, 10, 10, 'Faça o check-in do dia', 'Resgate o check-in diário.', '/check-in', 10, 1, NULL),
  ('d_ler_2', 'ler_materia', 'diaria', 2, 25, 20, 'Leia 2 matérias', 'Notícias ou artigos; conta depois de 40 segundos na matéria.', '/noticias', 20, 1, NULL),
  ('d_quiz_1', 'fazer_quiz', 'diaria', 1, 25, 20, 'Termine 1 quiz', 'Responda um quiz até o resultado.', '/quiz', 30, 1, NULL),
  ('d_comentar_1', 'comentar', 'diaria', 1, 20, 15, 'Comente em 1 matéria', 'Deixe um comentário em uma notícia ou artigo.', '/noticias', 50, 1, NULL),
  ('s_checkin_5', 'check_in', 'semanal', 5, 90, 60, 'Check-in em 5 dias da semana', 'Perdeu um dia? Ainda dá.', '/check-in', 10, 1, NULL),
  ('s_ler_10', 'ler_materia', 'semanal', 10, 70, 50, 'Leia 10 matérias na semana', 'Cada matéria conta uma vez por dia.', '/noticias', 20, 1, NULL),
  ('s_quiz_3', 'fazer_quiz', 'semanal', 3, 50, 40, 'Termine 3 quizzes na semana', 'Cada quiz conta uma vez por dia.', '/quiz', 30, 1, NULL),
  ('s_pacote_3', 'abrir_pacote', 'semanal', 3, 50, 40, 'Abra 3 pacotes de figurinhas', 'Qualquer pacote vale.', '/figurinhas', 40, 1, NULL),
  ('s_curtir_3', 'curtir_blog', 'semanal', 3, 40, 25, 'Curta 3 posts do blog', 'Apoie quem escreve na comunidade.', '/blog', 50, 1, NULL),
  ('s_comentar_5', 'comentar', 'semanal', 5, 60, 40, 'Comente em 5 matérias na semana', 'Comentários em notícias e artigos.', '/noticias', 60, 1, NULL),
  ('u_perfil', 'completar_perfil', 'unica', 3, 100, 50, 'Complete seu perfil', 'Foto, capa e "Sobre você".', '/configuracoes', 10, 1, NULL),
  ('u_blog_post', 'publicar_blog', 'unica', 1, 100, 60, 'Publique seu primeiro post no blog', 'Escreva sobre o que você está assistindo.', '/blog/editor', 20, 1, NULL),
  ('u_vitrine', 'fixar_figurinha', 'unica', 1, 50, 25, 'Fixe uma figurinha no seu perfil', 'Escolha a figurinha da sua vitrine.', '/figurinhas', 30, 1, NULL),
  ('u_quarto', 'salvar_quarto', 'unica', 1, 80, 40, 'Monte e salve seu quarto otaku', 'Arrume os móveis e salve.', '/quarto', 40, 1, NULL),
  ('u_nivel_5', 'nivel', 'unica', 5, 200, 0, 'Chegue ao nível 5', 'XP vem do check-in, das missões e das figurinhas.', '/check-in', 50, 1, 'epic_level_5'),
  ('u_seq_30', 'sequencia', 'unica', 30, 300, 0, 'Faça uma sequência de 30 dias', 'Vale o seu recorde de check-in.', '/check-in', 60, 1, 'epic_streak_30'),
  ('u_nivel_10', 'nivel', 'unica', 10, 500, 0, 'Chegue ao nível 10', 'Para quem está sempre por aqui.', '/check-in', 70, 1, 'epic_level_10'),
  ('u_loja_compra', 'comprar_loja', 'unica', 1, 50, 25, 'Compre seu primeiro item na Loja', 'Molduras, cores do nome e emblemas.', '/loja', 80, 1, NULL),
  ('u_loja_equipar', 'equipar_item', 'unica', 1, 30, 15, 'Equipe um item no seu visual', 'Use algo que você tem.', '/loja', 90, 1, NULL);
```

Observações para o executor:
- Banco de produção é MariaDB: nada de `CAST(? AS JSON)`. `CHECK` funciona (o 029 já usa).
- O regex do teste de configuração (`\('([a-z0-9_.]+)',\s*(\d+)\)`) não pega as linhas de `missions`, porque o 2º valor é
  texto. Conferir assim mesmo depois de incluir a 050 no teste.
- `economy_ops.kind` novos: `missao` e `missao_bonus`. `wallet_ledger.source` novos: `missao` e `missao_bonus`. Atualizar
  os comentários em `docs/banco-de-dados.md`, sem alterar a 029.

## Servidor

Pastas: `app/lib/missoes/` (puro) e `app/server/missoes/`.

### `app/lib/missoes/regras.ts` (puro)
- `chaveDia(agora, hora)` = `diaCheckin(agora, hora)`.
- `chaveSemana(agora, hora)` = `"S-" + segunda-feira do dia lógico` (calcular a partir de `diaCheckin`, não de `inicioSemana`, que usa o
  dia civil).
- `chavePeriodo(periodo, agora, hora)` devolve a chave do dia, a da semana ou `"unica"`.
- `proximaViradaSemana(agora, hora)`: a próxima segunda às `hora`, Brasília (UTC−3 fixo, como `proximaVirada`).
- `chaveRepeticao(repeticao, dia, ref)` devolve `d:<dia>:<ref>`, `s:<ref>` ou `null`. A ref é validada com `^[A-Za-z0-9_.:-]{1,64}$`.
- `estadoDaMissao({ progresso, meta, concluida, resgatada, bloqueio })` devolve `"andamento" | "pronta" | "resgatada" | "bloqueada"`.
- `ordenar(lista)`: prontas, depois em andamento, depois bloqueadas e por último resgatadas; dentro de cada grupo, por `sort_order`.
- `validarOrcamento(missoes, cfg)` devolve `string[]`: soma de AP e XP das diárias ativas + bônus ≤ tetos diários e soma de
  AP das semanais ativas ≤ teto semanal. Meta ≥ 1. Código com `^[a-z0-9_]{3,40}$`. Evento existe em `EVENTOS`. Tipo `valor` só em
  período `unica`.

### `app/lib/economia/config-chaves.ts`
Acrescentar `"Missões"` em `GRUPOS` e as 7 chaves:

| chave | rótulo | unidade | min | max |
|---|---|---|---|---|
| `missoes.teto_diario_ap` | Teto de AP por dia (diárias + bônus) | ap | 0 | 100000 |
| `missoes.teto_diario_xp` | Teto de XP por dia (diárias + bônus) | xp | 0 | 100000 |
| `missoes.teto_semanal_ap` | Teto de AP das semanais | ap | 0 | 1000000 |
| `missoes.bonus_dia_coins` | Bônus "Dia completo": AP | ap | 0 | 10000 |
| `missoes.bonus_dia_xp` | Bônus "Dia completo": XP | xp | 0 | 10000 |
| `missoes.leitura_min_seg` | Segundos na matéria para contar a leitura | qtd | 10 | 600 |
| `missoes.limite_minuto` | Pedidos de missões por minuto, por conta | qtd | 5 | 600 |

Em `validarMudancas`, acrescentar uma regra: se o bônus mudar, o novo valor somado às diárias ativas não pode passar do teto. Como a função é
pura e não conhece o catálogo, essa conferência fica em `salvarConfig` para as chaves `missoes.*`: chamar `validarOrcamento` com o catálogo lido.

### `app/server/missoes/catalogo.server.ts`
- `missoesAtivas()`: `SELECT * FROM missions WHERE is_active = 1`, com `cached("missoes", 30_000, …)`. `limparCacheMissoes()`
  chama `clearCache()` depois de qualquer edição.
- `abertoParaConta(userId, sistema)` não lança. `lerSistemas()[id].todos`, ou `admin` ligado e `userId === (await contaDoAdmin())?.userId`.
  Vale para `missoes` e para o sistema do evento. É assim que o "Para mim" do dono conta só para a conta dele.

### `app/server/missoes/progresso.server.ts`
```ts
/** Registra um evento das missões. Nunca lança e nunca bloqueia a ação principal: chamar DEPOIS do sucesso, fora da transação dela. */
export async function registrarEvento(userId: string, tipo: TipoEvento, o: { ref?: string; qtd?: number; valor?: number; agora?: Date } = {}): Promise<{ completas: string[] }>
```
1. Sai cedo, devolvendo `{ completas: [] }`, quando: não há banco; o `userId` é `"admin"` (o admin das variáveis não tem carteira);
   `missoes` não está aberto para a conta; o sistema do evento está fechado; não há missão ativa com esse `event`.
2. Lê `cfg` (`lerConfig`) e calcula `dia = chaveDia`.
3. Para modo `soma`:
   - `dedupe = chaveRepeticao(...)`;
   - `INSERT IGNORE INTO mission_events (user_id, event, ref, dedupe_key, day_key, counted_at) VALUES (…, UTC_TIMESTAMP(3))`;
   - se `affected = 0` (repetido), sai;
   - conta `COUNT(*) WHERE user_id, event, day_key AND counted_at IS NOT NULL`; se passar de `limiteDia`, apaga a linha recém-criada e sai.
4. Chama `aplicarProgresso(userId, tipo, { qtd | valor }, agora)`, dentro de `tx`:
   - para cada missão ativa do evento, `chave = chavePeriodo`;
   - `SELECT … FROM mission_progress WHERE … FOR UPDATE`;
   - se não existe, `INSERT` com `target = missão.target`;
   - `soma`: `progress = LEAST(target, progress + qtd)`; `valor`: `progress = GREATEST(progress, LEAST(target, valor))`;
   - se chegou a `target` e `completed_at IS NULL`, grava `completed_at` e acrescenta o título em `completas`.
5. Se `completas` não está vazio, chama `avisarProntas(conn, userId)`:
   - `n` = número de missões completas e não resgatadas nos períodos atuais;
   - mensagem: `Você tem ${n} ${n === 1 ? "missão pronta" : "missões prontas"} para resgatar.`;
   - `UPDATE notifications SET message = ?, created_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND type = 'missao_pronta' AND read_at IS NULL`;
   - se `affected = 0`, chama `notificar(conn, userId, { type: "missao_pronta", message, link: "/missoes" })`;
   - resultado: no máximo 1 aviso não lido.
6. Qualquer erro: `console.error("[missoes] …")` (sem dados pessoais) e devolve `{ completas: [] }`.

Cronômetro (só leitura):
- `iniciarCronometro(userId, tipo, ref, agora)`: confere tipo com `cronometro` e ref válida. Para `ler_materia`, confere
  `SELECT 1 FROM posts WHERE id = ? AND status = 'published'` (usar a mesma condição de publicado do `posts.server.ts`).
  Depois `INSERT IGNORE INTO mission_events (…, counted_at NULL)`, que guarda o primeiro `started_at` do dia.
- `concluirCronometro(userId, tipo, ref, agora)`:
  - `UPDATE mission_events SET counted_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND event = ? AND dedupe_key = ? AND counted_at IS NULL AND started_at <= UTC_TIMESTAMP(3) - INTERVAL ? SECOND`;
  - se `affected = 1`, confere o limite do dia (passou: volta `counted_at` para NULL e sai) e chama `aplicarProgresso`.
- Os dois passam pelos mesmos portões do passo 1.

### `app/server/missoes/valores.server.ts`
- `LEITORES`:
  - `nivel`: `levelForXp(wallets.xp)`;
  - `sequencia`: `wallets.max_streak_days`;
  - `completar_perfil`: soma de `avatar_url` não vazio, capa não vazia e bio com texto (os mesmos 3 itens de `itensFaltando` em
    `FaixaDono.tsx`, lidos de `profiles`; conferir os nomes das colunas em `perfil.server.ts`).
- `reconciliar(userId, agora)`: para cada tipo `valor` com missão ativa e sistema aberto, lê o valor e chama `aplicarProgresso`
  com `valor`.

### `app/server/missoes/estado.server.ts`
- `estadoMissoes(userId, agora)`:
  1. `reconciliar`.
  2. Lê as missões ativas com o sistema aberto para a conta e os `mission_progress` das chaves atuais.
  3. Calcula o legado (abaixo) e os bloqueios.
  4. Devolve:
```ts
type MissaoVista = { code: string; titulo: string; descricao: string; rota: string | null; evento: TipoEvento; icone: string;
  periodo: "diaria" | "semanal" | "unica"; meta: number; progresso: number; coins: number; xp: number;
  estado: "andamento" | "pronta" | "resgatada" | "bloqueada"; bloqueio?: string; legado?: boolean; pago?: { coins: number; xp: number } };
type EstadoMissoes = {
  diarias: MissaoVista[]; semanais: MissaoVista[]; unicas: MissaoVista[];   // já ordenadas
  viradaDia: string; viradaSemana: string;                                   // ISO
  bonus: { coins: number; xp: number; feitas: number; total: number; resgatado: boolean; disponivel: boolean };
  hoje: { ap: number; xp: number; tetoAp: number; tetoXp: number };          // AP/XP de missões já pagos hoje (diárias + bônus)
  prontas: number; antigoResgatadas: number;
};
```
- **Legado:** para únicas com `legacy_code`, `SELECT 1 FROM quest_progress WHERE user_id = ? AND quest_id LIKE CONCAT(?, ':%') AND claimed_at IS NOT NULL`.
  Se achar, a missão fica `resgatada` com `legado: true`, sem pagar.
- **Bloqueio:**
  - teto do dia já atingido (`hoje.ap >= tetoAp`) e a diária está pronta: "Teto de hoje atingido. Volta amanhã.";
  - `comentar` com `podeComentar(userId)` negado: o motivo devolvido pela função.
- `previaMissoes()` (sem sessão): só missões ativas com sistema aberto **para todos**, todas em `andamento` com progresso 0,
  `bonus` e viradas.
- `resumoMissoes(userId)` (para atalhos e para o cronômetro): `{ diariasFeitas, diariasTotal, prontas, leituraSeg }`,
  consulta leve sem reconciliar.

### `app/server/missoes/resgate.server.ts`
- `resgatarMissao(userId, code, agora)`:
  1. Lê a missão (ativa, sistema aberto) e `chave = chavePeriodo`.
  2. Chama `operacao(userId, "missao", \`missao:${userId}:${code}:${chave}\`, regra)`.
  3. A `regra`:
     - `SELECT … FROM mission_progress WHERE user_id, mission_id, period_key FOR UPDATE` usando `ctx.conn`;
     - lança `ErroEconomia("nao_pronta", "Esta missão ainda não foi completada.")` se `completed_at IS NULL`;
     - lança `ErroEconomia("ja_resgatada", "Você já resgatou esta missão.")` se `claimed_at` já existe;
     - lança `ErroEconomia("ja_resgatada", "Você já resgatou esta missão no site antigo.")` se é única com legado;
     - diária: `pagoHoje` = soma de `coins_paid`/`xp_paid` de `mission_progress` (diárias com `period_key = dia`) + `mission_bonus`
       do dia; `coins = min(missão.coins, max(0, teto_ap - pagoHoje.ap))`, e o mesmo para o XP;
     - semanal: corta pelo teto semanal do mesmo jeito; única: sem teto;
     - `ctx.creditar("ap", coins, "missao")` e `ctx.creditar("xp", xp, "missao")`;
     - `UPDATE mission_progress SET claimed_at, coins_paid, xp_paid, op_id = ctx.opId`;
     - devolve `{ code, coins, xp, cortado: coins < missão.coins || xp < missão.xp }`.
- `resgatarTodas(userId, agora)`: lista as prontas dos períodos atuais e resgata uma a uma, cada uma com a sua chave. É idempotente por
  missão; até 30 por pedido. Devolve a soma.
- `resgatarBonus(userId, agora)`:
  - chave `missao_bonus:${userId}:${dia}`, kind `missao_bonus`;
  - a regra confere que toda diária **ativa e visível** do dia está com `claimed_at` (mínimo de 1 diária);
  - aplica o mesmo teto diário;
  - `INSERT INTO mission_bonus`;
  - credita com source `missao_bonus`.
- Depois de qualquer resgate: `avisarProntas` (atualiza ou marca como lido o aviso quando `n = 0`:
  `UPDATE notifications SET read_at = UTC_TIMESTAMP(3) WHERE type = 'missao_pronta' AND read_at IS NULL AND user_id = ?`).

### Admin: `app/server/missoes/admin.server.ts`
- `listarMissoesAdmin(agora)`: todas as missões, com:
  - `stats` por missão no período atual (`completaram`, `resgataram`); nas únicas, total geral;
  - `aviso` quando o sistema do evento está fechado para todos;
  - orçamento atual (`validarOrcamento` + somas);
  - `bonusHoje` (quantas pessoas resgataram o bônus hoje).
- `salvarMissao(dados, adminId)`:
  - valida com Zod;
  - código e evento **não mudam** depois de criados;
  - roda `validarOrcamento` sobre o catálogo com a mudança aplicada;
  - grava, chama `log(null, "missao", { code, de, para })` e `limparCacheMissoes()`.
- `criarMissao(dados, adminId)`:
  - o código é gerado como `${periodo[0]}_${slug(titulo)}` com no máximo 40 caracteres e sufixo `_2`, `_3` se já existir;
  - nasce ativa só se o orçamento couber, senão volta o erro.
- Não existe apagar: só desligar. O histórico e as chaves de idempotência dependem do código.

### Limpeza (tarefa `limpeza` já existente em `app/server/cron/jobs.server.ts`)
- `DELETE FROM mission_events WHERE day_key < ? AND (dedupe_key IS NULL OR dedupe_key LIKE 'd:%')`, com corte de 35 dias.
- `DELETE FROM mission_progress WHERE period_key < ? AND period_key REGEXP '^[0-9]{4}-'`, com corte de 180 dias (diárias antigas; semanais e
  únicas ficam).
- Somar as contagens no resumo da tarefa.

## Pontos de chamada no código (fatia 3)

Sempre **depois** do sucesso, fora da transação da ação, com `await` (não atrasa de forma perceptível) e sem `try` em volta
(`registrarEvento` não lança):

| Arquivo | Função | Chamada |
|---|---|---|
| `app/server/economia/checkin.server.ts` | `fazerCheckin` | `if (!r.repetido) { await registrarEvento(userId, "check_in", { agora }); await registrarEvento(userId, "sequencia", { valor: r.resultado.sequencia, agora }); }` |
| `app/server/stickers/pacotes.server.ts` | `abrirPacote` | `if (!r.repetido) await registrarEvento(userId, "abrir_pacote", { agora })` |
| `app/routes/quiz.tsx` | `action`, intent `finalizar` | `const u = !bot ? await obterUsuarioLogado(request) : null; if (u) missao = await registrarEvento(u.userId, "fazer_quiz", { ref: params.slug })`; devolver `{ finish, missao }` |
| `app/server/blog/leitor.server.ts` | `alternar` | `if (acao === "curtir" && ligar && ok) await registrarEvento(userId, "curtir_blog", { ref: postId })` |
| `app/server/blog/autoria.server.ts` | `publicar` | quando ok: `registrarEvento(userId, "publicar_blog", { ref: id })` |
| `app/server/perfil/perfil.server.ts` | `salvarPerfil`, `salvarFoto` | quando ok: `registrarEvento(userId, "completar_perfil", { valor: await LEITORES.completar_perfil(userId) })` |
| `app/server/perfil/perfil.server.ts` | `fixarFigurinha` | `if (fixar && ok) registrarEvento(userId, "fixar_figurinha", { ref: "vitrine" })` |
| `app/server/mundo/usuario.server.ts` | `salvarQuartoDoUsuario` | quando ok: `registrarEvento(userId, "salvar_quarto", { ref: "quarto" })` |
| `app/server/comentarios/escrita.server.ts` | `comentar` | quando ok: `registrarEvento(userId, "comentar", { ref: item.id })` |
| `app/server/loja/loja.server.ts` | `comprarItem`, `equipar` | `comprar_loja` (ref = pedido, só `!repetido`); `equipar_item` (ref = item) |

Cuidado com import circular: `progresso.server.ts` importa `config.server`, `sistemas.server`, `db.server` e
`notificacoes.server`. Ele **não** importa `checkin.server` nem `pacotes.server`.

## API `app/routes/api.eu-missoes.ts` → `/api/eu/missoes`

- 1ª linha de `loader` e `action`: `await exigirSistemaApi(request, "missoes");`. Depois `exigirUsuario(request)`, que dá 403 sem sessão e
  confere a origem no POST.
- `GET ?resumo=1` → `resumoMissoes`; `GET` sem parâmetro → `estadoMissoes`. Resposta `no-store` (o `server-app.js` já marca `/api/*`).
- `POST` com corpo `FormData`, validado com Zod:
  - `intent: "inicio" | "fim"`, `tipo: "ler_materia"`, `ref`;
  - `inicio` chama `iniciarCronometro`; `fim` chama `concluirCronometro` e devolve `{ completas }`.
- Limite: `missoes.limite_minuto` pedidos por minuto por conta, num `Map` em memória com janela de 60 s, no mesmo estilo do
  `pacote.limite_minuto` (conferir como `api.eu-pacotes.ts` faz e copiar). Acima do limite: 429.
- Os resgates **não** passam por aqui: vão pela action da página `/missoes`, como o check-in.

### No navegador
- `app/lib/missoes/use-cronometro-missao.ts`: `useCronometroMissao(tipo, ref, ativo)`.
  - Só roda se `document.documentElement.dataset.logado` existe e `useSistemas()("missoes").visivel`.
  - Manda `inicio` uma vez por `ref`.
  - Conta só os segundos com `document.visibilityState === "visible"` (no `ler_materia`, também exige rolar pelo menos 30% do
    artigo, com um `IntersectionObserver` num marcador no meio do texto).
  - Ao passar `segundos + 2`, manda `fim` uma vez.
  - Se a resposta trouxer `completas`, mostra o `AvisoMissao` (abaixo).
  - Usa `fetch` com `keepalive`. Erros são ignorados.
- `app/routes/post.tsx`: `useCronometroMissao("ler_materia", post.id, true)`. Os segundos **não** vêm do loader (o loader da
  matéria é público e fica em cache): o próprio hook busca `GET /api/eu/missoes?resumo=1` uma vez por sessão do navegador, guarda
  em memória e usa `resumo.leituraSeg`. Por isso o `resumoMissoes` também devolve `leituraSeg`.

## Telas

### Direção visual

Mesma família do check-in v2 (paridade Lovable, **escuro padrão**): cartões `surface` sobre `paper`, ouro (`coin`) para AP e
azul (`info`) para XP, o vermelho da marca só no botão principal. O clima é de "quadro de tarefas de jogo", limpo, sem
confete nem ícones demais.

Hierarquia: (1) quantas diárias faltam e o botão de resgatar, no cartão do topo; (2) as missões prontas, que brilham em ouro;
(3) as em andamento, com barra; (4) as resgatadas, apagadas no fim de cada bloco. **Evitar:** abas para só 3 grupos (vai tudo
numa página), selos coloridos em excesso e textos longos nos cartões.

### Tokens (de `app/app.css`; não criar cores novas)

| Uso | Claro | Escuro (padrão) |
|---|---|---|
| Fundo da página `paper` | `#fcfafa` | `#0d0d0d` |
| Cartão `surface` | `#ffffff` | `#181818` |
| Trilho de barra, ícone em andamento `sunken` | `#f3f0f0` | `#262626` |
| Texto `ink` / `ink-soft` | `#1a1314` / `#5f5354` | `#f5f5f5` / `#a4a4a4` |
| AP `coin` / `coin-soft` | `#946200` / `#fdf3dc` | `#ffb330` / `rgb(255 179 48 / .1)` |
| XP `info` / `info-soft` | `#2558b8` / `#e9f0fc` | `#6f9cf0` / `#18233a` |
| Resgatada `ok` / `ok-soft` | `#1f7a4d` / `#e8f5ee` | `#4cc98f` / `#15291f` |
| Botão principal | `bg-gradient-brand` + `shadow-glow` | idem |

- Fontes: títulos em `font-display` (Outfit) e texto em Inter (`font-sans`).
- Raios: cartões `rounded-2xl` (`CARTAO`), ícones `rounded-xl` e pílulas e botões `rounded-full`.
- Sombra: `shadow-card` nos cartões e `shadow-glow` só no botão principal.
- Espaços: `p-4` nos cartões de missão; `p-5 sm:p-6` no cartão do topo; `gap-3` na grade; `mt-8` entre blocos.

### Reuso
- `PageHeader` (`app/components/PageHeader.tsx`) e `PAGINA_SEM_TOPO` (`app/lib/layout.ts`), como em `CheckinTela.tsx`.
- `CARTAO`, `BotaoMarca`, `BOTAO_SECUNDARIO`, `Eyebrow`, `Barra`, `Vazio`, `Esqueleto` e `CartaoDestaque` de `app/components/base.tsx`.
- `BarraMeta` (`app/components/economia/checkin/BarraMeta.tsx`) para o "AP de missões hoje", com `tom="coin"`.
- `useContagem`/`useReduzirMovimento` (`app/components/economia/checkin/useContagem.ts`) para animar o "+N AP".
- `recarregarViewer()` (`app/components/layout/UserMenu.tsx`) depois de cada resgate, para atualizar os saldos do topo.
- `useSistemas()` para esconder atalhos.
- Animação `ap-pop`, que já existe em `app.css`.

### `/missoes` (`app/routes/missoes.tsx` + `app/components/missoes/`)

**Rota:**
- `loader`: `await portaoSistema(request, "missoes")`; depois `obterUsuarioLogado`; sem sessão devolve `{ sessao: false, previa: await previaMissoes() }`;
  com sessão, `{ sessao: true, estado: await estadoMissoes(u.userId) }`.
- `action` no modelo de `check-in.tsx`: `portaoSistema`, usuário, `sameOrigin`, Zod
  `intent: "resgatar" | "resgatar-todas" | "bonus"` com `code` opcional (`^[a-z0-9_]{3,40}$`). Devolve `{ ok, intent, resultado, estado }`.
  Para `ErroEconomia`, devolve `data({ erro }, { status })`.
- `meta`: título `Missões | Anime Profile` e `noindex, nofollow`.

**Estrutura, de cima para baixo:**

1. **`PageHeader`**: label "Recompensas", título "Missões", intro "Complete tarefas do site e ganhe AP Coins e XP. As diárias
   viram ao meio-dia e as semanais na segunda ao meio-dia (horário de Brasília)." Montar a frase com `viradaHora`, como no check-in.

2. **`ResumoHoje`**, um cartão do topo (`${CARTAO} p-5 sm:p-6`):
   - **Celular (< 640 px):** em coluna. 1ª linha com o anel e o texto lado a lado; 2ª linha com a barra; 3ª com o relógio; e o botão em
     largura total.
   - **≥ 640 px:** `grid grid-cols-[auto_1fr_auto] items-center gap-6`.
   - **Anel**: SVG de 72×72, `stroke-width` 8, trilho `stroke-[var(--sunken)]`, progresso `stroke-[var(--coin)]` com
     `stroke-linecap="round"` e `transition: stroke-dashoffset 500ms` (sem transição com `motion-reduce`). No centro,
     `feitas/total` em `font-display text-xl font-bold tabular-nums` e, embaixo, "diárias" em
     `text-[0.68rem] font-semibold uppercase tracking-wide text-ink-soft`. Conta como feita a diária **resgatada**.
   - **Meio**:
     - `Eyebrow` "Hoje";
     - frase `text-[0.95rem]`: "Você ganhou **{ap} AP** e **{xp} XP** em missões", com AP em `text-coin font-bold` e XP em
       `text-info font-bold`;
     - `BarraMeta valor={ap} max={tetoAp} tom="coin" rotulo="AP de missões hoje"`;
     - legenda `text-[0.75rem] text-ink-soft`: "Teto do dia: {tetoAp} AP".
   - **Direita**:
     - pílula do relógio `inline-flex h-9 items-center gap-1.5 rounded-full bg-sunken px-3 text-[0.8rem] font-semibold tabular-nums`,
       com ícone `Clock` `size-4`: "Novas diárias em 3 h 42 min";
     - abaixo, `mt-3`, o botão:
       - `prontas ≥ 1`: `BotaoMarca` "Resgatar todas ({n})" (com `n = 1`, "Resgatar");
       - `bonus.disponivel`: `BotaoMarca` "Resgatar bônus +{coins} AP";
       - nos outros casos, nada.
   - **Faixa do bônus** dentro do cartão (`mt-5 border-t border-line pt-4 flex items-center gap-3`):
     - à esquerda, ícone `Gift` num quadrado `size-10 rounded-xl bg-coin-soft text-coin`;
     - no meio, "Dia completo" (`font-display font-semibold`) e, embaixo, "Resgate todas as diárias e ganhe" com as pílulas
       `+35 AP` e `+20 XP`;
     - à direita: "{feitas} de {total}" (`text-ink-soft tabular-nums`), ou o botão pequeno "Resgatar" (estilo do cartão "pronta",
       abaixo), ou "Recebido" com `CheckCircle2` `text-ok`.

3. **Bloco "Diárias"**:
   - cabeçalho `mt-8 mb-3 flex items-end justify-between gap-3`, com `h2` `font-display text-lg font-bold` e, à direita,
     "vira em 3 h 42 min" (`text-[0.8rem] text-ink-soft tabular-nums`);
   - grade `grid gap-3 md:grid-cols-2`.

4. **Bloco "Semanais"**: mesmo formato. À direita, "vira segunda às 12 h · em 4 d 3 h".

5. **Bloco "Únicas"**:
   - subtítulo "Uma vez por conta";
   - grade `grid gap-3 md:grid-cols-2 xl:grid-cols-3`;
   - no fim, se `antigoResgatadas > 0`, uma linha `mt-4 text-[0.8rem] text-ink-soft`: "No site antigo você resgatou {n} missões. Elas
     ficam no seu histórico."

6. **"Como funciona"**: um `<details>` em `${CARTAO} mt-8 p-5`, fechado por padrão, com `summary` em `font-display font-semibold`. Uma
   lista curta:
   - as diárias viram ao meio-dia e as semanais na segunda ao meio-dia;
   - **missão completa e não resgatada até a virada se perde** (ou o texto da opção escolhida na pergunta 2);
   - a leitura conta depois de {leituraSeg} s na matéria, uma vez por matéria por dia;
   - há um teto de AP por dia;
   - missões de partes do site em manutenção somem até voltarem.

**Cartão de missão (`MissaoCartao`)**, base `${CARTAO} flex items-start gap-4 p-4`:

| Estado | Cartão | Quadrado do ícone (`grid size-11 shrink-0 place-items-center rounded-xl`) | Barra | Ação (canto inferior direito) |
|---|---|---|---|---|
| andamento | normal | `bg-sunken text-ink-soft`, ícone do evento `size-5` | `Barra` fina, cor da marca | link `h-9 rounded-full border border-line px-3.5 text-[0.82rem] font-semibold hover:bg-sunken` "Ir" + `ArrowRight size-4` (sem `rota`, sem botão) |
| pronta | `border-coin/50 ring-1 ring-coin/25` | `bg-coin-soft text-coin` + `motion-safe:animate-[ap-pop_200ms_ease-out]` ao aparecer | cheia, `bg-coin` | botão `h-9 rounded-full bg-gradient-brand px-4 text-[0.82rem] font-bold text-brand-ink shadow-glow` "Resgatar" |
| resgatada | `opacity-70` | `bg-ok-soft text-ok`, ícone `CheckCircle2` | cheia, `bg-ok` | texto `text-[0.8rem] font-semibold text-ok` "Resgatada" (legado: "Resgatada no site antigo"); pílulas mostram o pago |
| bloqueada | `bg-sunken/40` | `bg-sunken text-ink-soft`, ícone `Lock` | normal | texto `text-[0.78rem] text-ink-soft` com o `bloqueio` |
| carregando (botão) | igual | igual | igual | botão `disabled` com `Loader2 animate-spin size-4` + "Resgatando…" |
| erro (resgate) | igual | igual | igual | abaixo, `mt-2 text-[0.8rem] text-brand dark:text-glow`: a mensagem de `erro` (`role="alert"`) |

- **Corpo do cartão:**
  - título `font-display text-[1rem] font-semibold leading-snug`;
  - descrição `mt-0.5 text-[0.85rem] text-ink-soft line-clamp-2`;
  - linha da barra `mt-3 flex items-center gap-3`, com a barra em `flex-1` e o contador `text-[0.8rem] font-semibold tabular-nums text-ink-soft`
    "1/2";
  - rodapé `mt-3 flex flex-wrap items-center justify-between gap-2`: pílulas à esquerda e ação à direita.
- **Pílulas de prêmio:** `inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[0.78rem] font-bold tabular-nums`.
  - AP: `bg-coin-soft text-coin`, ícone `Coins size-3.5`, texto "+25 AP".
  - XP: `bg-info-soft text-info`, ícone `Sparkles size-3.5`, texto "+20 XP". Com 0, a pílula não aparece.
- **Missão "valor"** (perfil, nível, sequência): o contador mostra "2/3", "Nível 3 de 5" ou "12 de 30 dias" (texto por tipo, num mapa
  em `app/components/missoes/textos.ts`).
- **Resgate bem-sucedido:**
  - o cartão passa a "resgatada" na hora, com o estado devolvido pela action;
  - um "+25 AP" sobe do botão: `span absolute -top-2 right-4 text-[0.85rem] font-bold text-coin` com a keyframe nova `ap-sobe`
    (`translateY(0)` → `translateY(-18px)`, `opacity` 1 → 0, 700 ms, `ease-out`), que some no fim;
  - os números do `ResumoHoje` contam até o novo valor com `useContagem`;
  - chama `recarregarViewer()`;
  - com `motion-reduce`, nada se mexe: só troca o estado.
- **Corte pelo teto:** se a resposta trouxer `cortado: true`, aviso `mt-2 text-[0.78rem] text-warn`: "Pago até o teto de hoje."
- **Foco:** botões e links usam o foco visível global de `app.css`. O botão "Resgatar" tem
  `aria-label="Resgatar {título}: {coins} AP e {xp} XP"`.
- **Ícones** (`app/components/missoes/icones.ts`, nome → componente lucide):

| Tipo | Ícone |
|---|---|
| check_in | `CalendarCheck` |
| ler_materia | `Newspaper` |
| fazer_quiz | `Puzzle` |
| abrir_pacote | `Sparkles` |
| curtir_blog | `Heart` |
| publicar_blog | `PenSquare` |
| completar_perfil | `UserRoundCheck` |
| fixar_figurinha | `Pin` |
| salvar_quarto | `Sofa` |
| nivel | `Star` |
| sequencia | `Flame` |
| comentar | `MessageSquareText` |
| comprar_loja | `ShoppingBag` |
| equipar_item | `Shirt` |

**Outros estados da página:**
- **Sem sessão (prévia):**
  - no lugar do `ResumoHoje`, um `CartaoDestaque` com o ícone `Award`, "Entre para fazer missões", a frase "Ganhe AP Coins e XP lendo,
    jogando quizzes e completando o perfil." e `BotaoMarca` (link) "Entrar" → `/login?redirect=/missoes`;
  - os blocos aparecem com os cartões em "andamento", progresso 0 e **sem** botão de ação.
- **Bloco vazio** (nenhuma missão ativa no período): `Vazio` "Nenhuma missão {semanal} agora. Novas missões chegam com as próximas
  novidades do site."
- **Carregando** (navegação por clique, `useNavigation().state === "loading"` vindo de outra página): 1 `Esqueleto` de `h-36` para o
  resumo e 4 de `h-32` na grade.
- **Virada com a página aberta:** o relógio usa `useRegressiva(iso)`, um hook novo em `app/components/missoes/useRegressiva.ts`. Ele
  atualiza a cada 30 s com mais de 1 h restante e a cada 1 s abaixo de 1 h. Ao chegar a 0, chama `useRevalidator().revalidate()`.
  Formatos: "2 d 4 h", "3 h 42 min", "12 min 05 s".

### Atalhos (fatia 6)
- **Menu lateral:** em `app/lib/nav.ts`, tirar `soon: true` do item "Missões".
- **Faixa do dono** (`FaixaDono.tsx`):
  - novo atalho `{ label: "Missões", to: "/missoes", icon: Award, sistema: "missoes" }` depois do check-in;
  - quando `economia.missoesProntas > 0`, o atalho ganha um contador `ml-0.5 grid size-5 place-items-center rounded-full bg-coin text-[0.7rem] font-bold text-black`
    com o número.
- **Topo:** `EconomiaTopo` (`app/server/economia-topo.server.ts`) ganha `missoesProntas: number`, uma consulta leve com `COUNT` nas chaves
  atuais, só se `missoes` estiver aberto para a conta. Não mostrar no topo agora; serve à faixa e ao check-in.
- **Check-in:** em `CheckinTela.tsx`, entre o `HeroHoje` e o cartão de baixo, um `AtalhoMissoes`
  (`app/components/missoes/AtalhoMissoes.tsx`). Só aparece com `useSistemas()("missoes").visivel` e sessão. Busca
  `/api/eu/missoes?resumo=1` no navegador. É uma linha `${CARTAO} mt-4 flex items-center gap-3 p-4`:
  - ícone `Award` em `bg-coin-soft text-coin` `size-10 rounded-xl`;
  - "Missões de hoje" (`font-display font-semibold`) e "{feitas} de {total} feitas · {prontas} para resgatar" (`text-[0.85rem] text-ink-soft`);
  - à direita, o link "Ver missões" + `ArrowRight`.
  - Enquanto carrega, `Esqueleto h-[72px]`; com erro, não mostra nada.
- **`AvisoMissao`** (`app/components/missoes/AvisoMissao.tsx`): faixa flutuante pequena, em que o clique leva a `/missoes`.
  - Formato: `fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex h-11 items-center gap-2 rounded-full border border-coin/40 bg-surface px-4 shadow-card text-[0.85rem] font-semibold`.
  - Ícone `Award text-coin` e o texto "Missão completa: {título} · Resgatar".
  - Fica 5 s; entra com `ap-pop`; tem `role="status"`.
  - Aparece no fim do quiz (resposta da action com `missao.completas`) e na leitura (resposta do `fim`).
- **Sino:** o aviso `missao_pronta` usa o link `/missoes`. Se a lista de avisos tiver ícones por tipo, mapear `missao_pronta` para
  `Award`.

### `/admin/missoes` (`app/routes/admin/missoes.tsx`)

- **Entradas:**
  - `admin-nav.ts`, grupo Economia, depois de "Níveis": `{ label: "Missões", href: "/admin/missoes", icon: Award, desc: "Catálogo de missões, valores, liga/desliga e quem completou.", papeis: ADMIN, pronto: true }`;
  - `app/routes.ts`, junto das rotas do admin.
  - `loader` e `action` com `requireAdmin`.
- **Topo:** 3 cartões em `grid gap-3 md:grid-cols-3`:
  1. "Orçamento diário": `{diárias} + {bônus} = {total} de {teto} AP` com `BarraMeta tom="coin"`, e a mesma linha para o XP;
     fica vermelha (`text-brand`) se passar do teto, o que não deveria acontecer.
  2. "Orçamento semanal": `{soma} de {teto} AP`.
  3. "Hoje": "{n} pessoas completaram ao menos 1 diária · {m} resgataram o bônus".
  - Abaixo, o link "Tetos, bônus e tempos ficam em Custos → Missões" → `/admin/configuracoes?grupo=Missões`.
- **Botão "Nova missão"** (`BOTAO_SECUNDARIO`, com ícone `Plus`). Abre um cartão-formulário em cima da lista com:
  - Evento (`select` com os `EVENTOS`, mostrando `rotulo · sistema`);
  - Período (`select`; os tipos `valor` só permitem "Única");
  - Meta, AP e XP (números);
  - Título (até 80), Descrição (até 200) e Link (começa com `/`);
  - "Criar".
  - O erro do servidor (orçamento, por exemplo) aparece em `text-brand` acima do botão.
- **Lista por período** (Diárias, Semanais, Únicas), cada uma em `${CARTAO}`:
  - **≥ 1024 px, tabela:** colunas Ativa (componente `Interruptor` de `app/components/Interruptor.tsx`) · Missão (título; embaixo
    `code` em `font-mono text-[0.75rem] text-ink-soft` e a pílula do evento; se o sistema estiver fechado, a pílula `warn`
    "Sistema {nome} fechado") · Meta · AP · XP (`input type=number` de `w-20`, `h-9`, `rounded-lg border-line bg-surface`,
    `tabular-nums`) · Período atual (`{completaram} completaram · {resgataram} resgataram`) · Ações ("Textos" abre a linha de
    baixo com título, descrição e link; "Salvar", que só aparece com mudança e usa um `useFetcher` por linha).
  - **< 1024 px:** um cartão por missão, com os mesmos campos em coluna e o `Interruptor` no canto superior direito.
- **Ligar e desligar:** salva na hora pelo `fetcher`. Se a mudança estourar o orçamento, o servidor recusa e a linha mostra o erro.
- **Histórico:** reaproveitar `admin_log` (`action = 'missao'`) numa lista curta no fim, como em `/admin/sistemas`.

### Critério de pronto (o que conferir na tela)
- **1440 px, escuro:**
  - o cartão do topo fica em 3 colunas com o anel, a barra ouro e o relógio;
  - as diárias e as semanais ficam em 2 colunas, e as únicas em 3;
  - as prontas aparecem primeiro, com borda ouro;
  - as resgatadas ficam apagadas no fim de cada bloco.
- **390 px, escuro e claro:**
  - o cartão do topo fica em coluna, com o botão em largura total;
  - os cartões ficam em 1 coluna, sem nada cortado;
  - o "+25 AP" sobe sem deslocar o layout.
- **Resgate:**
  - "Resgatar" muda o cartão para resgatada, o anel avança e o saldo do topo sobe;
  - clicar duas vezes rápido não paga duas vezes (conferir no extrato da ficha do usuário);
  - "Resgatar todas" com 2 prontas paga as 2.
- **Bônus:** só aparece como botão quando todas as diárias foram resgatadas.
- **Sem sessão:** a prévia com "Entrar". **Sistema fechado:** 404 com noindex.
- **`/admin/missoes`:** subir o AP de uma diária acima do orçamento mostra o erro e não salva; desligar uma missão a tira da tela
  `/missoes` em até 30 s.

## Segurança e anti-abuso

- **Tudo contado no servidor.** O navegador só manda intenções (`inicio`/`fim`, `resgatar`). Prêmios, metas e cronômetro saem
  do banco e do relógio do servidor.
- **Leitura:**
  - a ref precisa existir (a matéria publicada);
  - o tempo mínimo é medido entre `started_at` e o `fim`, no servidor;
  - 1 vez por ref por dia;
  - limite diário por tipo (20);
  - limite de pedidos por minuto.
- **Curtir/descurtir em laço:** `ref_sempre` por post. Publicar, voltar a rascunho e publicar de novo: `ref_sempre` por post.
- **Resgate:**
  - porta única com chave `missao:<user>:<code>:<periodo>` (idempotente);
  - `FOR UPDATE` na linha do progresso;
  - só no período atual;
  - teto diário e semanal no servidor.
- **Sistemas:** fechado = não aparece, não conta e não resgata. As APIs começam com `exigirSistemaApi` e as páginas com `portaoSistema`.
  A prévia do admin conta só para a conta do `ADMIN_EMAIL`.
- **Sem Rubis** em nenhuma missão: `missions` não tem coluna de Rubis, e `validarOrcamento` não aceita nada além de AP e XP.
- **Cache:** acrescentar `missoes` à lista de no-store no `server-app.js` (regex da linha 54). `/missoes` lê a sessão e **não pode**
  entrar no cache público da CDN.
- **Contas falsas** para farmar: o teto diário limita o ganho a cerca de 110 AP por dia por conta. Exigir e-mail confirmado fica na
  pergunta 6.
- **Erros** nunca vazam dados: logs com o prefixo `[missoes]`, sem e-mail nem IP.

## Arquivos afetados

- **Novos:**
  - `db/migrations/050_missoes.sql`;
  - `app/lib/missoes/eventos.ts`, `app/lib/missoes/regras.ts`, `app/lib/missoes/use-cronometro-missao.ts`;
  - `app/server/missoes/catalogo.server.ts`, `progresso.server.ts`, `valores.server.ts`, `estado.server.ts`, `resgate.server.ts`,
    `admin.server.ts`;
  - `app/routes/missoes.tsx`, `app/routes/api.eu-missoes.ts`, `app/routes/admin/missoes.tsx`;
  - `app/components/missoes/` (`MissoesTela.tsx`, `ResumoHoje.tsx`, `MissaoCartao.tsx`, `BlocoMissoes.tsx`, `AtalhoMissoes.tsx`,
    `AvisoMissao.tsx`, `icones.ts`, `textos.ts`, `useRegressiva.ts`);
  - `tests/missoes-regras.test.ts`, `tests/missoes-db.test.ts`, `tests/missoes-chamadas.test.ts`.
- **Alterados:**
  - `app/lib/economia/config-chaves.ts`, `app/lib/sistemas.ts`, `app/lib/nav.ts`, `app/lib/admin-nav.ts`, `app/routes.ts`, `server-app.js`;
  - `app/server/economia/checkin.server.ts`, `app/server/stickers/pacotes.server.ts`, `app/routes/quiz.tsx`,
    `app/server/blog/leitor.server.ts`, `app/server/blog/autoria.server.ts`, `app/server/perfil/perfil.server.ts`,
    `app/server/mundo/usuario.server.ts`, `app/server/comentarios/escrita.server.ts`, `app/server/loja/loja.server.ts`;
  - `app/routes/post.tsx`, `app/server/economia-topo.server.ts`, `app/components/perfil/FaixaDono.tsx`,
    `app/components/economia/CheckinTela.tsx`, `app/server/cron/jobs.server.ts`, `app/server/admin/usuarios.server.ts`
    (somar as missões novas em "Missões concluídas");
  - `app/app.css` (keyframe `ap-sobe`), `tests/economia-config.test.ts` (ler também a 050), `tests/sistemas.test.ts`
    (se algo depender de `telaExiste`);
  - docs: este plano, `README.md`, `decisoes.md`, `banco-de-dados.md`, `arquitetura.md`.

## Fatias (uma por commit; em cada uma: `npm run typecheck`, testes dos arquivos tocados rodando de `C:\` maiúsculo, `npm run build` antes do push, commit e push)

**Fatia 0: conferir a produção (sem código).**
1. Por SSH no MySQL da VPS (ver `docs/deploy-vps.md`):
   - `SELECT COUNT(*) FROM quest_progress WHERE claimed_at IS NOT NULL AND (quest_id LIKE 'epic_level_5:%' OR quest_id LIKE 'epic_level_10:%' OR quest_id LIKE 'epic_streak_30:%')`
     e um exemplo de `quest_id`, para confirmar o formato `código:chave`;
   - `SELECT COUNT(*) FROM user_quest_slots WHERE claimed = 1`;
   - `SELECT name, value FROM system_config WHERE name LIKE 'sistema.%'`, para ver o estado atual dos sistemas.
2. Anotar os números neste plano (seção "Notas da fatia 0"). Se o formato do `quest_id` for outro, ajustar a consulta do legado.

**Fatia 1: dados e regras puras.**
3. `db/migrations/050_missoes.sql` (texto acima).
4. `app/lib/missoes/eventos.ts` (tabela de tipos) e `app/lib/missoes/regras.ts`.
5. Grupo "Missões" e as 7 chaves em `config-chaves.ts`; `tests/economia-config.test.ts` passa a ler a 050.
6. `tests/missoes-regras.test.ts`:
   - virada diária e semanal (domingo 11h59 ainda é a semana anterior; segunda 12h00 é a nova);
   - `proximaViradaSemana`;
   - `chaveRepeticao`;
   - `ordenar`;
   - `validarOrcamento` (o seed da 050 passa; +1 AP acima do teto falha; tipo `valor` em diária falha);
   - todo `event` do `INSERT` da 050 existe em `EVENTOS`;
   - toda missão de tipo cujo sistema é `DESLIGADO` por padrão em `sistemas.ts` nasce `is_active = 0`;
   - códigos `^[a-z0-9_]{3,40}$`.

**Fatia 2: servidor e testes de banco.**
7. `catalogo.server.ts`, `progresso.server.ts`, `valores.server.ts`, `estado.server.ts`, `resgate.server.ts`.
8. `tests/missoes-db.test.ts` (padrão de `tests/economia-db.test.ts`: `mysql-memory-server` + `migrate`, 2 usuários). Os casos:
   - com `missoes` fechado, `registrarEvento` não grava nada;
   - ligado (gravar `system_config` `sistema.missoes = {"admin":true,"todos":true}` e limpar o cache), conta e completa `d_checkin`;
   - `ref_dia`: a mesma matéria 2 vezes no dia conta 1; no dia seguinte (`agora` + 24 h), conta de novo;
   - `ref_sempre`: curtir o mesmo post 2 vezes conta 1;
   - limite diário: o 21º `ler_materia` não conta;
   - cronômetro: `fim` antes de 40 s não conta; depois conta 1 vez; um segundo `fim` não conta;
   - resgatar paga AP e XP, grava `wallet_ledger` com source `missao`, e repetir não paga de novo (`repetido`); 2 resgates em
     paralelo pagam 1;
   - resgatar incompleta dá `nao_pronta`; resgatar a de ontem (mudando `agora`) não acha a missão no período;
   - teto: baixar `missoes.teto_diario_ap` para 20, resgatar 2 diárias de 25 → paga 20 + 0 e `cortado: true`;
   - bônus: recusado com 1 diária faltando; pago com todas; repetir não paga;
   - legado: com `quest_progress` `epic_level_5:x` `claimed_at`, `u_nivel_5` fica `resgatada`/`legado` e o resgate é recusado;
   - aviso: 2 missões completas geram 1 aviso não lido com "2 missões prontas"; depois de resgatar tudo, ele fica lido;
   - prévia do admin: `{"admin":true,"todos":false}` conta só para a conta do `ADMIN_EMAIL` (simular `contaDoAdmin`, se preciso
     com um `vi.mock` do módulo);
   - `valor`: nível reconciliado ao montar o estado.

**Fatia 3: ligar os eventos.**
9. Chamadas da tabela "Pontos de chamada no código".
10. `tests/missoes-chamadas.test.ts`: para cada `tipo` de `EVENTOS`, procurar em `app/**/*.ts(x)` (fora de `app/lib/missoes` e
    `app/server/missoes`) o texto `registrarEvento(` com `"<tipo>"` na mesma chamada; os tipos de cronômetro valem pelo
    `useCronometroMissao("<tipo>"`. Os tipos `valor` também contam pela presença em `LEITORES`. **Este teste é a regra
    permanente em código.**
11. Rodar de novo os testes de banco do check-in, dos pacotes, do blog, dos comentários e da loja (com `missoes` fechado, nada muda).

**Fatia 4: API e cronômetros no navegador.**
12. `app/routes/api.eu-missoes.ts` + rota em `app/routes.ts` (`route("api/eu/missoes", "routes/api.eu-missoes.ts")`).
13. `use-cronometro-missao.ts`; ligar em `post.tsx`; `AvisoMissao`.

**Fatia 5: tela `/missoes`.**
14. `app/routes.ts`: tirar `"missoes"` de `FEATURE_SOON` e acrescentar `route("missoes", "routes/missoes.tsx")`. `/conquistas` continua
    "em breve".
15. `app/lib/sistemas.ts`, no sistema `missoes`:
    - `rotas: ["/missoes", "/conquistas", "/api/eu/missoes"]`;
    - `arquivos: ["routes/missoes.tsx", "routes/api.eu-missoes.ts", "routes/contas-em-breve.tsx"]`;
    - `telaExiste: true`;
    - continua `DESLIGADO`.
16. `server-app.js`: incluir `missoes` no regex de no-store/noindex.
17. Componentes da tela (design acima) e a keyframe `ap-sobe` em `app.css`.

**Fatia 6: atalhos.**
18. `nav.ts` sem `soon`; `EconomiaTopo.missoesProntas`; atalho e contador na `FaixaDono`; `AtalhoMissoes` no check-in; ícone do aviso no
    sino.

**Fatia 7: painel `/admin/missoes`.**
19. `admin.server.ts`, rota, `admin-nav.ts`, a regra extra de orçamento em `salvarConfig` para as chaves `missoes.*`, e "Missões
    concluídas" na ficha do usuário somando antigo + novo.
20. Tarefa `limpeza` com as duas limpezas novas.

**Fatia 8: abrir e documentar.**
21. Deploy e log do Coolify com a migration 050 aplicada (pela própria pipeline; conferir `SELECT COUNT(*) FROM missions` = 20).
22. Ligar Missões "Para mim" em `/admin/sistemas` e, com a conta do dono, seguir o roteiro:
    - check-in;
    - ler 2 matérias;
    - 1 quiz;
    - 1 vídeo;
    - resgatar todas;
    - bônus;
    - conferir o extrato na ficha `/admin/users/:id`.
23. Docs:
    - `README.md`: status, próximos passos e a regra permanente;
    - `banco-de-dados.md`: tabela da 050, `kind`/`source` novos;
    - `arquitetura.md`: `app/server/missoes/`;
    - `decisoes.md`.
24. "Para todos" quando o dono aprovar (pendência dele).

## Como verificar

- `npm run typecheck`.
- Testes rodando de `C:\` maiúsculo (com `c:\`, todos falham com "reading 'config'"):
  `npx vitest run tests/missoes-regras.test.ts tests/missoes-db.test.ts tests/missoes-chamadas.test.ts tests/economia-config.test.ts tests/sistemas.test.ts tests/economia-db.test.ts`.
- `npm run build` antes de cada push.
- Na produção, depois da fatia 5, com "Para mim" ligado:
  - `curl -sI https://animeprofile.com.br/missoes` sem cookie devolve 404 com `X-Robots-Tag: noindex`;
  - logado como admin, devolve 200 com `Cache-Control: no-store`.
- Banco:
  - `SELECT kind, COUNT(*) FROM economy_ops WHERE kind LIKE 'missao%' GROUP BY kind`;
  - `SELECT source, SUM(delta) FROM wallet_ledger WHERE source LIKE 'missao%' AND created_at > CURDATE() GROUP BY source`
    (a soma por conta nunca passa do teto).

## Riscos e cuidados

- **Loaders usam `routePath(request)`** se precisarem do caminho (o clique pede `.data`). Os novos não precisam.
- **Não quebrar o cache público:** a matéria continua com o mesmo HTML para todos. O cronômetro roda só no
  navegador, depois de ver o marcador de sessão, e o resumo vem do `/api/eu/missoes`.
- **`registrarEvento` nunca pode derrubar a ação principal** (check-in, pacote, quiz…). Ele tem `try/catch` interno e roda depois
  do sucesso. Teste: forçar o erro (tabela renomeada) e conferir que o check-in passa.
- **Import circular** entre `missoes/*` e `checkin.server`/`pacotes.server`: o módulo de missões não importa nenhum deles.
- **Mudar a meta** de uma missão vale no próximo período (`target` gravado no 1º evento). Avisar isso no painel, numa linha abaixo
  da tabela.
- **Código de missão nunca muda e missão nunca se apaga** (as chaves de idempotência e o histórico dependem dele).
- **Migration:** quem aplica é a pipeline de deploy, conferida no log do Coolify. Nada de SQL à mão pelo dono.
- **MariaDB na produção:** sem `CAST AS JSON`; `CHECK` e `INSERT IGNORE` funcionam.
- **Teste de banco** sempre de `C:\` maiúsculo.

## Regra permanente (vai para o `README.md`)

> **A cada recurso novo, novas missões.**
> 1. Se a ação for nova, acrescentar uma linha em `EVENTOS` (`app/lib/missoes/eventos.ts`): tipo, sistema, modo, repetição,
>    limite por dia e ícone (+ leitor em `valores.server.ts` se for "valor").
> 2. Chamar `registrarEvento(userId, "<tipo>", { ref })` no servidor, **depois** do sucesso da ação (o teste
>    `missoes-chamadas` falha se faltar).
> 3. Criar as missões: `INSERT IGNORE INTO missions` na migration do recurso (com `is_active = 0` se o sistema ainda estiver fechado) ou
>    "Nova missão" em `/admin/missoes`.
> 4. Conferir o orçamento (diárias + bônus ≤ teto diário; semanais ≤ teto semanal). Nunca Rubis.
> 5. Ao abrir o sistema "Para todos", ligar as missões dele em `/admin/missoes`.

## Perguntas ao dono (sem resposta, valem as recomendadas)

1. **Resgate manual ou automático?**
   - **Recomendada: manual**, com "Resgatar todas" e aviso no sino. Faz a pessoa voltar à tela e ver as outras missões.
   - Automático: paga ao completar, sem tela; mais simples, mas some a sensação de prêmio.
2. **Missão completa e não resgatada até a virada:**
   - **Recomendada: se perde**, como no antigo, com aviso claro e o sino;
   - ou é paga sozinha na próxima visita.
3. **Sorteio:**
   - **Recomendada: todas as missões ativas aparecem para todos agora.** O sorteio de algumas por dia, como no antigo, volta quando
     houver 8 ou mais diárias.
4. **Valores e tetos:**
   - **Recomendada: os da tabela**: diárias 10 a 25 AP, bônus 35 AP, teto de 150 AP/dia e 400 AP/semana. Dá cerca de 150 AP/dia
     para quem faz tudo, perto de 40% da renda, com o check-in na frente.
   - Alternativa: dobrar tudo para acelerar a Loja quando ela abrir.
5. **Ler posts do blog conta como "ler matéria"?**
   - **Recomendada: não agora** (só notícias e artigos). Uma missão própria de blog vem depois, se quiser.
6. **Exigir e-mail confirmado para resgatar?**
   - **Recomendada: não agora**: o login está em "Só a lista" e contas importadas podem não ter a confirmação. Rever ao abrir o
     login para "Todos".
7. **Missão da Otaku TV:** retirada (decisão do dono em 2026-12-10); não entra no catálogo.
8. **Premium multiplica as missões** (no antigo, multiplicava os coins)?
   - **Recomendada: não agora**: o Premium está desligado. Uma chave `missoes.mult_premium` pode entrar quando ele voltar.
9. **Únicas de nível 5, nível 10 e sequência de 30 dias:**
   - **Recomendada: manter, com o legado** (quem resgatou no antigo não recebe de novo) e valores menores que no antigo
     (200, 500 e 300 AP).

## Notas da fatia 0

Conferido em 2026-12-10 por SSH no MariaDB da produção (só `SELECT`):

- **Formato do `quest_id` confirmado: `<código>:<chave>`.** Diárias são `daily_checkin:2026-07-31` e as épicas `epic_level_5:lifetime`. A consulta do legado (`quest_id LIKE '<código>:%'`) está certa, sem ajuste.
- **Já resgatadas no antigo** (`claimed_at` preenchido): `epic_level_5` 20 contas, `epic_level_10` 16, `epic_streak_30` 6. Essas contas não recebem de novo as únicas `u_nivel_5`, `u_nivel_10` e `u_seq_30`.
- `user_quest_slots` com `claimed = 1`: 238 linhas (histórico; fica só como leitura).
- **Estado dos sistemas hoje (`system_config`):**
  - Abertos **para todos**: Check-in, Comentários, Loja, Meu Perfil (e os `p-*` de cor, emblema, moldura, título, cartão, comentário).
  - **Missões:** "Para mim" já ligado, "Para todos" desligado.
  - **Fechados até para o admin:** Quiz, Otaku TV, Figurinhas, Blog, Quarto Otaku.
- **Consequências para as missões:**
  - Comentários e Loja estão abertos para todos: `d_comentar_1`, `s_comentar_5`, `u_loja_compra` e `u_loja_equipar` já podem nascer **ligadas** (`is_active = 1`), não "preparadas".
  - Quiz, pacotes, curtir no blog, 1º post, fixar figurinha e salvar quarto dependem de sistemas fechados: ficam no catálogo, mas **só aparecem quando o sistema abrir** (a regra de visibilidade já cobre isso).
  - Hoje, para o usuário, valem de fato: check-in, ler matéria, comentar, completar perfil, loja, nível e sequência.
  - Por isso a missão "Check-in em 5 dias" e a de leitura carregam o começo; o teste de ponta a ponta de quiz/pacotes só depois de abrir esses sistemas.
