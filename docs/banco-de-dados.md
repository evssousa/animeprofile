# Banco de dados

O banco é MySQL ou MariaDB, o que estiver na Hostinger. Charset `utf8mb4`, collation `utf8mb4_unicode_ci` (busca sem
acento e sem maiúsculas). Datas em UTC. Engine InnoDB, com transações e chaves estrangeiras.

**Compatibilidade:** o SQL é escrito para rodar nos dois. Os testes usam MySQL 8, e a Hostinger pode ser MariaDB,
que devolve JSON como texto (o helper `json()` trata os dois casos).

## Migrations

| Arquivo | Conteúdo | Rodada na Hostinger? |
|---|---|---|
| `001_sistema.sql` | `system_config` (configurações), `cron_jobs` (agenda: estado e trava de cada tarefa), `cron_runs` (histórico) | ✅ 2026-11-12 (automática no primeiro deploy) |
| `002_contato.sql` | `contact_messages`: mensagens dos formulários de Contato e Faça parte (guarda o hash do IP, não o IP) | automática no deploy |
| `003_conteudo.sql` | `posts` (HTML já limpo, mesmos IDs e slugs do site antigo), `post_authors` (IA e pessoas), `categories`, `tags`, `tag_redirects`, `post_categories`, `post_tags` | automática no deploy |
| `004_imagem_dimensoes.sql` | `posts.image_width` e `image_height`: tamanho real da capa, medido na exportação. A capa grande da home só usa imagens com 1280 px ou mais; as menores aparecem desfocadas como fundo | automática no deploy |
| `005_animes.sql` | `anime_catalog` (ficha do AniList + sinopse em português, streamings, personagens, posição em alta, próximo episódio) e `anime_airing` (horários dos próximos 8 dias) | automática no deploy |
| `006_personagens.sql` | `anime_characters`: ficha pronta de cada personagem (nomes, foto, descrição com spoilers separados, animes, dubladores), guardada por 7 dias | automática no deploy |
| `007_comentarios.sql` | `post_comments`: comentários das matérias (com respostas). Por enquanto vêm do site antigo, só para leitura; autores em `post_authors` (kind `user`) | automática no deploy |
| `008_otaku_tv.sql` | `post_videos`: vídeos do YouTube dentro das matérias (a tarefa `videos-materias` e a importação refazem a tabela) | automática no deploy |
| `011_figurinhas.sql` | `sticker_albums`, `sticker_catalog` (raridade, imagem original e miniatura em `/media/figurinhas`) e `weekly_featured_album` (álbum da semana) | automática no deploy |
| `071_albuns_rascunho.sql` | `sticker_albums.draft`: álbum criado no painel fica em rascunho (fora do site, figurinhas com `active = 0`) até publicar | automática no deploy |
| `010_blog.sql` | `blog_posts` (Markdown + HTML limpo), `blog_categories`, `blog_tags`, ligações e `blog_post_comments` (só leitura; reações e salvos ficam para as contas) | automática no deploy |
| `022_pedidos_ia.sql` | `ai_requests`: fila dos pedidos ao robô feitos no painel (Artigos com IA; depois, quizzes): tipo, assunto, anime, observações, modo (com opinião ou comunidade), status, tentativas, erro e o rascunho gerado (`post_id`) | automática no deploy |
| `009_quiz.sql` | `quizzes` (perguntas/resultados em JSON, gabarito só no servidor), `quiz_result_counts` (contagem por resultado, antiga + nova) e `quiz_plays` (partidas, sem conta, por hash de IP) | automática no deploy |

- **Produção:** são aplicadas automaticamente quando o app inicia (`db/migrate.mjs`), registradas em
  `schema_migrations`. O MySQL da Hostinger só aceita conexão local.
- **Local:** `npm run db:migrate`.
- **No chat:** toda migration nova é colada no chat quando criada (combinado com o dono).
- **Imutáveis:** uma migration já aplicada nunca é editada. Correção é sempre uma migration nova.
- **Sempre em UTC:** toda conexão (app, migrations e testes) roda `SET time_zone = '+00:00'`. Sem isso, o
  `CURRENT_TIMESTAMP` das colunas sai no fuso do servidor MySQL. O teste de contato pegou esse erro com o MySQL no
  fuso de Brasília.

## Do PostgreSQL para o MySQL

| PostgreSQL (antigo) | MySQL (novo) |
|---|---|
| `uuid` | `CHAR(36) CHARACTER SET ascii`. Os IDs antigos são mantidos; os novos são UUID v7 (ordenáveis, bons para o InnoDB) |
| `timestamptz` | `DATETIME(3)` em UTC (o pool usa `timezone: "Z"`) |
| `date` | `DATE` |
| `jsonb`, `text[]` | `JSON` |
| `boolean` | `TINYINT(1)` |
| `integer`, `bigint`, `serial` | `INT` / `BIGINT`, `AUTO_INCREMENT` nas tabelas de registro |
| `numeric` | `DECIMAL` (valores em reais) |
| `enum` | `VARCHAR` + `CHECK` (mudar a lista não exige alterar o tipo) |
| `citext`, `ilike` | collation `utf8mb4_unicode_ci` |
| busca com `tsvector` | `FULLTEXT` (ou `LIKE` enquanto o volume for pequeno) |
| RLS, triggers, funções | código no servidor (ver [arquitetura.md](arquitetura.md)) |

## Princípios

1. **Mesmos nomes do site antigo:** tabelas e colunas mantêm o nome antigo sempre que fizer sentido. A importação
   fica simples e dá para conferir lado a lado.
2. **Carteira separada do perfil:** saldos (`ap_coins`, `rubis`, `xp`, `level`) ficam em `wallets`, uma linha por
   usuário. A trava de saldo não bloqueia a edição do perfil.
3. **Extrato de tudo:** toda movimentação de AP Coins e Rubis grava uma linha em `wallet_ledger`, com
   `UNIQUE(user_id, ref_key)` (a chave que impede pagar duas vezes). No antigo, só os Rubis e o XP tinham extrato.
4. **Contadores semanais e mensais calculados:** `weekly_xp`, `monthly_coins` e afins saem do extrato do período, em
   vez de serem zerados por rotina. Uma rotina que falha não zera ninguém por engano.
5. **Sem colunas de recursos que saíram:** clã, fórum, escritório e `_en` não vêm.

## Tabelas por área

Lista de partida, sem os detalhes de coluna. Cada área ganha o detalhe aqui quando a migration dela for escrita.

| Área | Tabelas | Fase |
|---|---|---|
| Contas | `users` (e-mail, hash da senha, confirmação), `user_identities` (Google), `sessions`, `password_resets`, `user_roles`, `login_attempts` | 2 |
| Perfil | `profiles`, `user_follows`, `user_blocks`, `user_sanctions`, `user_consents`, `notification_prefs`, `suppressed_emails` | 2 |
| Conteúdo | `posts`, `post_categories`, `tags`, `post_tags`, `post_redirects`, `ai_news_authors`, `media_assets`, `post_comments`, `post_bookmarks`, `post_reads` | 2 |
| Economia | `wallets`, `wallet_ledger`, `xp_ledger`, `check_ins`, `user_streaks`, `level_rewards`, `level_reward_claims`, `premium_subscriptions`, `rubi_purchases`, `processed_mp_notifications` | 3 |
| Figurinhas | `sticker_catalog`, `sticker_albums`, `user_stickers`, `user_album_completions`, `gacha_pulls`, `trade_sessions`, `sticker_help_requests` | 3 |
| Cosméticos | `profile_frames`, `user_profile_frames`, `name_colors`, `emblems`, `user_emblems`, `achievements`, `user_achievements` | 3 |
| Missões e ranking | `quest_catalog`, `user_quest_slots`, `quest_progress`, `ranking_week_winners`, `leaderboard_snapshots` | 3 |
| Indicações | `referral_codes`, `referrals`, `referrer_progress` | 3 |
| Animes | `anime_catalog`, `anime_favorites`, `anime_follows`, `anime_user_status`, `anime_votes`, `anime_reviews` | 4 |
| Social | `feed_posts`, `feed_comments`, `feed_reactions`, `chat_conversations`, `chat_members`, `chat_messages`, `blog_*` | 4 |
| Quarto otaku (mundo 3D, migration 023) | `world_items` (catálogo único: móveis e roupas, modelo em JSON), `places` (lugares: quarto de teste do painel hoje; quarto de cada usuário depois; `style` = cores e luz em JSON, `version` contra outra aba), `place_pieces` (peças: superfície, x, y, giro, variante, cores), `avatars` (visual do boneco em JSON, `user_id` NULL = boneco de teste). Migration 024: `world_items.surface_cells` (células do tampo), `places.description/status/thumb_url/sort_order` (quartos-modelo); peça em cima de tampo = `place_pieces.surface = 'sobre'`; móvel de arquivo 3D = `world_items.format = 'glb'` + `model_url` (`/media/mundo/<sha1>.glb`). Migration 025: `world_inventory` (posse de itens por usuário: `user_id`, `item_id`, `qty`, `source`; o kit inicial não entra) e `avatars.face_url` (retrato do boneco). Migration 077: `avatars.body_url` (foto do boneco inteiro, NULL até ser tirada). Antigos `room_*`, `user_pets`, `otaku_tv_plays` não voltam | 2026-12-01 |
| Missões (migrations 050 e 051; a 051 só acrescenta missões) | `missions` (catálogo: código, evento, período, meta, AP, XP, textos, `is_active`, `legacy_code`), `mission_progress` (progresso por conta e período; `claimed_at`, `coins_paid`), `mission_events` (contagem, limites e cronômetro de leitura; limpeza no cron), `mission_bonus` (bônus "Dia completo" por dia). Chaves `missoes.*` em `economy_config`. No extrato: `economy_ops.kind` = `missao` / `missao_bonus` e `wallet_ledger.source` com o mesmo nome; chave de idempotência `missao:<user>:<code>:<periodo>` e `missao_bonus:<user>:<dia>` | 3 |
| Ranking (migration 064, só índice) | Sem tabela própria: lê `wallets`, `wallet_ledger` (XP da semana/mês, sem `source = admin`), `check_ins` e `user_stickers`. Índice `wallet_ledger_moeda_data (currency, created_at)` | 3 |
| Quiz | `quizzes`, `quiz_plays` | 4 |
| Avisos | `notifications`, `push_tokens`, `push_queue`, `email_queue` | 2–4 |
| Sistema | `system_config`, `cron_jobs`, `cron_runs`, `ai_news_*` (configuração), `social_accounts`, `instagram_post_queue`, `content_reports`, `bug_reports` | 2–5 |

## Sistemas (migration 031)

Sem tabela nova: uma linha por sistema em `system_config` (`name = 'sistema.<id>'`, `value = {"admin":bool,"todos":bool}`), semeada com `INSERT IGNORE`
com o que estava no ar em 2026-12-07 (Feed, Missões, Ranking, Mensagens, Loja, Premium e Indicações desligados). Linha apagada ou JSON ruim = padrão do
catálogo (`app/lib/sistemas.ts`; um teste confere que catálogo e migration batem). Mudanças vão para `admin_log` (`action = 'sistema'`). Ver
[plano-sistemas-interruptores.md](plano-sistemas-interruptores.md).

## Editar perfil (migrations 032 e 033)

- **032:** `profiles.show_birthday` (mostrar dia e mês; o ano nunca aparece) e `profiles.links` (JSON como texto: `[{"rede","usuario"}]`, até 5 redes; o link é montado pelo
  site a partir do catálogo `app/lib/perfil/redes.ts`). `personal_bio` guarda o Markdown do "Sobre mim"; o HTML é montado no servidor.
- **033:** `auth_tokens.payload` (no token `kind = 'email'`, o endereço novo) e `users.deletion_requested_at` / `deletion_due_at` (pedido de exclusão e fim dos 7 dias).
  Anonimizar = `users.status = 'excluido'`, e-mail `excluido-<id>@invalid.local`, sem senha, perfil "Conta excluída" sem @; mantém extrato, compras, check-ins e consentimentos.
- `user_consents` agora recebe: `termos` e `privacidade` (no `/aceite`), `marketing_email` (cartão de novidades e descadastro), `exclusao_pedida`.
- Ver [plano-editar-perfil.md](plano-editar-perfil.md).

## Comentários das matérias (migration 034)

- `post_comments` ganha: `origin` (`old` = veio do site antigo, `site` = escrito aqui, `blog` = comentário antigo do Blog copiado pela `081`, que também passou a aceitar em `post_id` o id de um `blog_posts`; o importador só apaga os `old`), `edited_at`, `deleted_at`
  (apagado: a linha fica para não quebrar as respostas, o texto vai embora), `hidden_at`/`hidden_reason`/`hidden_by` (ocultado pela equipe ou por
  3 denúncias), `likes_count`, `ip_hash` e `content_hash` (limites e texto repetido; nunca o IP).
- Denúncias usam `reports` com `target_type = 'post_comment'`; o aviso de resposta usa `notifications` (`comentario_resposta`).
- O sistema nasce desligado (`system_config` `sistema.comentarios`). Ver [plano-comentarios-materias.md](plano-comentarios-materias.md).

## Importação do site antigo (fase 6)

1. O dono roda no SQL do Lovable as consultas de exportação, uma por tabela (JSON), e salva os arquivos na pasta
   `.import/`, que nunca vai para o Git.
2. `scripts/import/` lê esses arquivos e grava no MySQL, uma área por vez, aplicando as regras do
   [inventario.md](inventario.md). Exemplos: os últimos 60 dias de check-in, a semana atual do XP e a troca dos
   endereços das imagens.
3. Ao final, a contagem de linhas e a soma dos saldos (AP Coins, Rubis, figurinhas por usuário) são comparadas com o
   banco antigo. Se der diferença, a importação não segue.

## Visitas (migration 013)

`visit_daily` (totais por dia: páginas vistas, entradas, visitantes aproximados, robôs), `visit_pages` (por endereço e dia), `visit_dims` (origem,
aparelho, navegador, sistema, idioma por dia) e `visit_seen` (códigos de visitante do dia, apagados à noite). Nada de IP nem identificador permanente;
ver [plano-painel-visitas.md](plano-painel-visitas.md). O sal diário fica em `system_config` (`visitas.sal`).

## Quarto Otaku: laços e sequência (migrations 053 e 054)

- `room_bonds`: um laço por dupla (`user_a` < `user_b`): pontos, nível pago, sequência de dias (`streak`, `streak_day`, `best_streak`, `last_a`, `last_b`) e `stars` (054).
- Extrato: fontes `laco` (níveis) e `laco_marco` (3/7/14/30 dias) somam no teto `social.teto_semana_ap`.

## Seguir, amigos e bloqueio (migration 055)

- `user_follows` (017): quem segue quem; amigos = os dois se seguem.
- `user_blocks`: `blocker_id`, `blocked_id`. Toda consulta social filtra os dois sentidos (`semBloqueio` em `app/server/social/bloqueio.server.ts`).
- `profiles.interact_privacy`: `todos` (padrão), `seguindo` ou `amigos`.

## E-mail de retorno, baú, vitrine e Nakamas (migrations 056 a 059)

- `profiles.social_email_opt_in` e `email_tokens` (descadastro por conta e finalidade); envios em `email_log` (`social_resumo`, `social_risco`).
- Baú: chaves `social.bau_ap` e `social.bau_amigos`; extrato com fonte `laco_bau` (soma no teto social).
- `world_items.weekly_only` e chave `quarto.vitrine_qtd`.
- `profiles.pinned_bonds`: JSON em texto com até 3 ids.
- `achievement_counters` (092): leituras já contadas que a limpeza de `mission_events` apagou.
- `profiles.pinned_achievements` (089): JSON em texto com até 4 ids de conquistas que o dono mostra no perfil.

## Cadastro de contas novas (migration 063)

- `signup_requests`: pedido ainda não confirmado (e-mail, @, senha em scrypt, hash do link e do IP). A conta só vira `users` +
  `profiles` + `wallets` no clique do link; o cron apaga pedidos com mais de 48 h.
- `users.email_canon` (e-mail canônico; preenchido para as contas antigas) e `users.signup_ip_hash` (apagado após 30 dias).
- `system_config`: `sistema.cadastro` (nasce desligado) e os tetos `cadastro.teto_dia`, `teto_hora`, `ip_hora`, `ip_dia`, `email_hora`.

## Anuncie e matérias patrocinadas (migration 060)

- `posts`: `sponsor_order_id`, `sponsor_name` (selo "Publicidade · nome"), `sponsored_until` (UTC; vazio = permanente), `sponsor_meta`. `origin = 'publi'`.
- `sponsored_orders` (pedido do cliente; `post_id` é o UUID da matéria), `sponsored_events` (histórico), `sponsored_payments` (pagamento inicial, prorrogação, extra), `sponsored_boosts` (extras agendados, desligados).
- Migration 062: `sponsored_orders.comments` (`fechados`/`abertos`, escolha do anunciante) e `comments_locked` (travado pelo painel).
- Categoria `publicidade` (`kind = 'publi'`, fora do robô e das listas de notícias) e chaves em `system_config`: `sponsored_prices`, `sponsored_selfservice`, `media_kit_ativo`.
- Código em `app/patrocinado/`; ver [plano-anuncie.md](plano-anuncie.md). `lead` é palavra reservada no MySQL 8 (testes): sempre entre crases.
