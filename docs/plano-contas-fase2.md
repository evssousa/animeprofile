# Plano: importação completa dos usuários (e, depois, contas e login)

Plano temporário, escrito em 2026-11-29 pelo planejador e **reorientado no mesmo dia pela decisão do dono**:

> "No momento só importe as informações e contas dos usuários, mas não abriremos o login ainda até terminar todos os
> menus e telas e tudo 100% do site. Primeiro temos que importar tudo de informações que tínhamos no animeprofile-old,
> como contas, avatares, figurinhas dos usuários, molduras, emblemas, coins, rubis e etc."

Por isso: **Parte A (agora)** = importar do dump de 15/11 **tudo o que pertence aos usuários**, pela tela
`/admin/importacao`, mais a tela **Usuários** só para ver e conferir. **Parte B (depois que todos os menus e telas
estiverem 100%)** = login, e-mails, perfil, cadastro, aviso aos usuários e Google; fica registrada no fim, com as
decisões já tomadas, e **não deve ser executada agora**.

## Objetivo

Trazer para o MySQL, de forma fiel, conferida e repetível, todos os dados dos 171 usuários do site antigo (contas,
perfis e fotos, economia, coleção e cosméticos, conquistas e missões, atividade social), mantendo os IDs do Supabase,
para que as telas que vierem depois já encontrem tudo no banco. Nenhuma pessoa entra no site nesta parte.

## Contexto

- **Hoje:** só o admin entra (fase 1 do [plano-contas-login.md](plano-contas-login.md), variáveis `ADMIN_*`). Não
  existe nenhuma tabela de usuário no MySQL. Já foram importados do antigo, só para leitura: matérias e comentários
  (`post_comments`, autores em `post_authors` com `kind='user'`), blog (`blog_*`), quizzes, catálogo de figurinhas e
  álbuns (`sticker_catalog`, `sticker_albums`, `weekly_featured_album`, imagens em `/media/figurinhas`).
- **Dump:** `C:\Users\evsli\animeprofile-backup\animeprofile_261115.backup` (PostgreSQL `pg_dump -Fc` com zstd, 377
  tabelas com dados; validado em 15/11: 171 usuários, 64 com hash bcrypt, 114 identidades do Google, 2.235
  `user_stickers`, 338 `chat_messages`). O dump final foi dispensado (2026-11-26). Storage inteiro baixado (6.757
  arquivos) em `C:\Users\evsli\animeprofile-backup\2026-11-15-dump1\storage\arquivos\` (fotos de perfil no bucket
  `profile-media`, 175 arquivos, 36 MB; conferir o caminho no passo 1.1).
- **Esquema antigo:** `../animeprofile-old/supabase/migrations/` (consultado para o inventário abaixo). Os saldos e o que
  está equipado ficam **dentro de `profiles`** no antigo (`ap_coins`, `xp`, `level`, `weekly_xp`, `streak_saves`,
  `max_streak_days`, `premium_plan`, `equipped_frame_id`, `equipped_name_color`, `equipped_custom_emblem_ids`,
  `favorite_track_id`...); no novo eles se separam (princípio 2 do [banco-de-dados.md](banco-de-dados.md): carteira
  separada do perfil).
- **Painel:** barra em `app/lib/admin-nav.ts` (campo `pronto`); kit em `app/components/admin/ui.tsx` (`Cabecalho`,
  `Cartao`, `Selo`, `Numero`, `Vazio`, `Botao`, `Aviso`, `Confirmar`, `Abas`). Referências: `app/routes/admin/posts.tsx`,
  `ai-news.tsx`, `metricas.tsx`. Todo `loader`/`action` do painel chama `requireAdmin`
  (`app/server/auth/viewer.server.ts`).
- **VPS:** Coolify, app `5yepytlhxqhfz9wsi4beomjb`, MariaDB 11.8, imagens em `/srv/sites/animeprofile/media` →
  `/data/media` ([deploy-vps.md](deploy-vps.md)). Migrations rodam sozinhas no deploy; o Claude confere.

## Decisões de arquitetura

| Ponto | Decisão | Por quê |
|---|---|---|
| Como o dump chega ao app | O Claude copia o `.backup` para a VPS, restaura num PostgreSQL 17 descartável (Docker) e exporta um **pacote**: um arquivo JSON Lines por tabela + `esquema.jsonl` (colunas, tipos, chaves) + os arquivos do storage necessários. Pasta `700`, montada **só leitura** no app em `/data/importacao`. O container do PostgreSQL é apagado em seguida | O app não ganha dependência de PostgreSQL; o pacote é fácil de conferir e de apagar (LGPD) |
| Três destinos possíveis por tabela | **Importar** (tabela própria no MySQL, com as mesmas colunas), **Arquivar** (cada linha guardada como JSON em `legacy_rows`, para recursos que serão refeitos com outro formato, como o quarto 3D), **Descartar** (não entra nem no pacote) | "Guardar para depois" fica no MySQL, com backup diário, e não no pacote, que é apagado ao fim |
| Fidelidade | Tabela importada = **espelho** da do antigo: mesmos nomes de tabela e coluna, tipos convertidos pela tabela do [banco-de-dados.md](banco-de-dados.md), mesmas chaves primárias e únicas. Só saem colunas de recursos descartados (clã, fórum, comunidades, `_en`). Em `profiles`, as colunas sem destino definido vão para `profiles.legado` (JSON), para nada se perder | O esquema evolui quando as telas forem feitas; agora o importante é não perder nada |
| DDL das migrations | Gerado por um script (`scripts/import/esquema-para-mysql.mjs`) a partir do `esquema.jsonl` do pacote e **revisado à mão** antes de virar migration | São cerca de 80 tabelas; escrever à mão daria erro de digitação e de tipo |
| Importador | Uma função genérica `copiarTabela()` faz o upsert de qualquer tabela espelho (conversão de tipos guiada pelo `esquema.jsonl`); as etapas só declaram a lista de tabelas e as regras especiais (perfil, carteira, fotos, conflitos) | Menos código, o mesmo comportamento em todas as tabelas |
| Ensaio | A **mesma rotina** dentro de uma transação que é **desfeita** no fim (`ROLLBACK`). Progresso, log e conflitos vão por outra conexão (do pool), para sobreviverem ao `ROLLBACK`. No ensaio nenhum arquivo é gravado (as fotos só são conferidas) | O ensaio não pode divergir da importação |
| Repetir a importação | Idempotente: upsert pela chave primária (ou única) do antigo (`INSERT ... ON DUPLICATE KEY UPDATE`). Linha com `edited_at` preenchido no site novo não é sobrescrita | Corrigir um erro e rodar de novo sem estragar nada |
| IDs | Os do Supabase são mantidos (`uuid` → `CHAR(36) CHARACTER SET ascii`; `bigint`/`serial` → `BIGINT`) | Tudo continua ligado: comentários, blog, figurinhas, chat |
| Chaves estrangeiras | Só para `users.id` (colunas de dono: `user_id`, `follower_id`, etc., `ON DELETE CASCADE`). Referências a catálogo, matéria ou outra tabela ficam sem FK; a conferência conta os **órfãos** | Importar em qualquer ordem dentro da etapa; excluir uma conta (LGPD) no futuro apaga o que é dela |
| Histórico | **Tudo** do que é importado vem inteiro (check-ins, extrato de XP, pacotes abertos), sem o recorte do inventário (pergunta 1) | São só 171 usuários; recortar depois é fácil, recuperar não |
| Migrations | **016** contas, **017** perfis, **018** importação, **019** economia, **020** coleção (figurinhas, cosméticos, conquistas, missões, ranking), **021** social e atividade. As tabelas de login (`sessions`, `auth_tokens`, `login_attempts`, `email_log`) ficam para a Parte B, com o próximo número livre. A tela "Artigos com IA" (que o [plano-telas-painel.md](plano-telas-painel.md) chamava de 016) também usa o próximo número livre | Importação primeiro; o `db/migrate.mjs` aplica em ordem qualquer número ainda não aplicado |
| Login | **Nenhum.** Nada nesta parte muda `/login`, `getViewer`, cookies ou páginas públicas | Decisão do dono: login só quando todos os menus e telas estiverem 100% |

## Inventário do dump (o que é de usuário) e destino

Fonte: `CREATE TABLE` de `../animeprofile-old/supabase/migrations/` + [inventario.md](inventario.md). Tabelas que
não aparecem aqui e forem achadas no passo 1.3 entram na tabela "Colunas e contagens do dump" no fim, com o destino
proposto, antes de escrever as migrations. Tabela vazia no dump: só o registro da contagem, nenhuma migration.

### Etapa 1 — Contas (migration 016) · **Importar**

| Tabela do antigo | Destino | Regra |
|---|---|---|
| `auth.users` (colunas escolhidas, ver 1.2) | `users` | Pula anônimos, apagados (`deleted_at`) e e-mail inválido. E-mail minúsculo. `encrypted_password` vira `password_hash` só se for bcrypt (`$2a$/$2b$/$2y$`). `banned_until` no futuro → `status='suspenso'` |
| `auth.identities` (só `provider='google'`) | `user_identities` | `provider_id` = `sub` do Google |
| `user_roles` | `user_roles` | Só `admin`, `moderator`, `author` |
| `admin_grant_log` | `admin_grant_log` (espelho) | Histórico de bonificações do painel antigo (aparece na ficha do usuário) |

### Etapa 2 — Perfis (migration 017) · **Importar**

| Tabela do antigo | Destino | Regra |
|---|---|---|
| `profiles` (parte de identidade) | `profiles` | `username`, `display_name`, `avatar_url`, `cover_url`, `bio`, `personal_bio`, `birthdate`, `gender`, `location`, `created_at` e as colunas de identidade que o 1.3 achar. Fotos convertidas para `/media/perfil/`. Colunas de economia e de itens equipados vão para as etapas 3 e 4; as que sobrarem, para `profiles.legado` |
| `user_follows`, `user_blocks`, `user_sanctions`, `user_consents` (sem IP e navegador) | espelhos | |
| `suppressed_emails`, `email_unsubscribe_tokens` | espelhos | Obrigação legal: quem pediu para não receber e-mail continua sem receber; links de descadastro já enviados continuam valendo |
| `notification_prefs`, `push_preferences`, `user_push_tokens` | espelhos | O push volta com o mesmo Firebase (inventário §1) |
| `user_taste_prefs` | espelho | Gostos de anime/gênero |
| `user_onboarding`, `user_onboarding_tasks`, `user_first_actions`, `user_visited_sections` | **só a marca** `profiles.onboarding_done_at` (+ as linhas em `legacy_rows`) | Inventário: quem passou do início não vê os primeiros passos de novo |
| `data_subject_requests` | espelho | Pedidos LGPD (registro legal) |
| `blocked_email_domains` | espelho | Base da tela Segurança da Parte B |

### Etapa 3 — Economia (migration 019) · **Importar**

| Tabela do antigo | Destino | Regra |
|---|---|---|
| `profiles` (saldos) | `wallets` (uma linha por usuário) | `ap_coins`, `rubis` (ou onde o dump guardar os Rubis), `xp`, `level`, `weekly_xp`, `streak_days`, `max_streak_days`, `streak_saves`, `premium_plan`, `premium_until` e outras colunas de saldo que o 1.3 achar. **Conferência por soma** |
| `check_ins`, `user_streaks`, `streak_rewards_log`, `streak_milestones_config` | espelhos | Sequência como estava em 15/11 (a lacuna é protegida na Parte B, pergunta 4) |
| `xp_ledger`, `rubi_ledger`, `rubi_purchases`, `premium_rubi_activations`, `processed_mp_notifications`, `checkout_attempts` | espelhos | Registro financeiro e trava contra pagar duas vezes |
| `level_rewards`, `level_reward_claims` | espelhos | Evita pagar recompensa de nível de novo |
| `user_welcome_chests`, `user_lucky_spins`, `comeback_state`, `comeback_rewards`, `user_perfect_days`, `user_session_rewards` | espelhos | Idem (inventário §2) |
| `referral_codes`, `referrals`, `referrer_progress`, `referral_month_winners`, `processed_ambassador_months`, `processed_ranking_months` | espelhos | Links `/convite/...` e `/w/...` continuam valendo |
| `creator_earnings`, `processed_creator_months` | espelhos | Ganhos de criador do blog (dinheiro do usuário) |
| `reward_config`, `system_config` (do antigo), `market_config` | **Arquivar** | Valores de referência para a tela Custos; o `system_config` novo tem outras chaves |
| `subscriptions`, `processed_stripe_events`, `premium_weekly_usage` | **Descartar** | Stripe saiu (decisão do dono); o Premium vive em `profiles.premium_*` |

### Etapa 4 — Coleção, cosméticos, conquistas e missões (migration 020) · **Importar**

| Tabela do antigo | Destino | Regra |
|---|---|---|
| `user_stickers`, `user_album_completions`, `user_first_free_pull`, `gacha_pulls`, `wishlist` | espelhos | `sticker_id` tem de existir em `sticker_catalog` (já importado); se não, conflito. **Conferência**: linhas e soma de quantidade por usuário |
| `profile_frames`, `custom_emblem_templates`, `achievements`, `event_achievement_calendar`, `quest_catalog` (catálogos) | espelhos | Imagens dos catálogos copiadas para `/media/cosmeticos/` (buckets achados nas URLs, passo 1.3) |
| `user_profile_frames`, `user_name_colors`, `user_nick_emblems`, `user_custom_emblems`, `user_achievements` | espelhos | O que cada um tem (inclui "Veterano dos Clãs") |
| `profiles` (equipados) | `user_equipped` (uma linha por usuário) | `equipped_frame_id`, `equipped_name_color`, `equipped_custom_emblem_id(s)`, emblema de nick equipado e afins. Equipado e não possuído → aviso |
| `user_quest_slots`, `quest_progress`, `ranking_week_winners`, `leaderboard_snapshots` | espelhos | Missões como estavam; vencedores aparecem no perfil |
| `sticker_trades`, `sticker_trade_items`, `trade_sessions`, `trade_session_items`, `trade_session_messages`, `sticker_help_requests`, `market_listings` | **Arquivar** | Inventário: histórico de trocas não volta como recurso; abertas são tratadas como encerradas. Guardado para suporte |
| `user_album_near_complete` | **Descartar** | Calculável |

### Etapa 5 — Social e atividade (migration 021) · **Importar**

| Tabela do antigo | Destino | Regra |
|---|---|---|
| `post_comments` (já importado) | — | Só **conferir** que `author_id` existe em `users` (órfãos contados) |
| `post_comment_likes`, `post_bookmarks`, `post_reads`, `tag_follows` | espelhos | |
| `blog_posts`/`blog_post_comments` (já importados) | — | Conferir autores; `blog_post_reactions`, `blog_post_bookmarks`, `blog_author_followers` → espelhos; `blog_post_reads`, `blog_post_milestones` → **Arquivar** |
| `anime_favorites`, `anime_follows`, `anime_votes`, `anime_reviews`, `anime_user_status` (se existir), `anime_notifications_sent` | espelhos | |
| `chat_threads`, `chat_participants`, `chat_messages`, `chat_polls`, `chat_poll_votes`, `chat_pins` | espelhos | Histórico inteiro (inventário §8). Se `dm_threads`/`dm_participants`/`dm_messages`/`dm_blocks` tiverem linhas, também espelhos |
| `notifications`, `notification_tags` | espelhos | Pergunta 6 |
| `otaku_tv_plays` | espelho | |
| `quiz_plays` (do antigo, com usuário) | **Arquivar** | O `quiz_plays` novo é sem conta (por hash de IP); outro formato |
| `profile_visits` | **Arquivar** | |

### Etapa 6 — Arquivo (sem migration nova; usa `legacy_rows` da 018) · **Arquivar**

| Tabelas | Por quê |
|---|---|
| `otaku_rooms` e todas as `room_*` (itens, peças, cofre, curtidas, visitas, presentes, mensagens, concursos, planta, pets, conjuntos, modelos, tipos e donos de tipo, configurações, `room_economy_log`) e `user_pets`/`pet_*` se existirem | O quarto será **refeito com three.js**; o formato muda. Os móveis que cada um tem são valor do usuário e serão convertidos quando o quarto 3D for planejado (pergunta 2) |
| `user_rpg`, `user_inventory`, `user_materials`, `user_spells` (se tiverem linhas) | Recurso antigo fora do inventário; guardar se houver dado (pergunta 8) |
| `clan_refunds`, `clan_exchanges`, `clan_members_archive` | Registros de reembolso e troca do fim dos Clãs (envolvem moedas); só suporte |
| As tabelas de onboarding da etapa 2 e as marcadas "Arquivar" nas etapas 3 a 5 | Idem |

### Descartar (não entram no pacote)

Decisões já tomadas no [inventario.md](inventario.md) §9: `clan_*` (exceto os 3 acima), `forum_*`, `community_*`,
`communities`, `feed_*`, `daily_prompt*`, `card_battle_*`, `memory_game_*`, `events`, `event_*`, `user_event_*`,
`global_event*`, `radio_*`, `user_league*`, `article_requests`, `quiz_requests`, `office_*`, `page_views`,
`site_telemetry`, `metrics_*`, `friction_events`, `user_activity_days`, `nps_responses`, `title_tests`,
`email_send_*`, `marketing_*`, `campaign*`, `whatsapp_sends`, `push_daily_counts`, `reengagement_pushes`,
`ai_news_runs`, `ai_news_costs`, `ai_news_candidates`, `social_publications`, `instagram_post_queue`,
`content_reports`, `bug_reports`, `season_*`, `rpg_*`/`raid_*`/`craft_*`/`item_recipes` (catálogos do RPG),
`login_username_attempts`, `system_config_log`, `site_updates`, `site_systems`, `public_settings`,
`security_settings`, `subscriptions`, `processed_stripe_events`, `premium_weekly_usage`, `user_album_near_complete`,
`anime_catalog_queue`, `anime_catalog_state`. **`internal_secrets` nunca entra** (segredos).
O conteúdo já importado (posts, blog, quizzes, catálogos de figurinhas e animes, configuração do robô) não entra de novo.

## Arquivos afetados

**Novos**
- `scripts/import/gerar-pacote.sh`, `scripts/import/tabelas.txt` (tabela → etapa → importar/arquivar),
  `scripts/import/esquema-para-mysql.mjs` (propõe o DDL), `scripts/import/README.md`.
- `db/migrations/016_contas.sql`, `017_perfis.sql`, `018_importacao.sql`, `019_economia.sql`, `020_colecao.sql`, `021_social.sql`.
- `app/server/importacao/pacote.server.ts`, `runner.server.ts`, `copiar.server.ts` (`copiarTabela`, conversão de tipos),
  `conflitos.server.ts`, `conferencia.server.ts`, `mascara.ts`, `etapas/index.ts`, `etapas/contas.server.ts`,
  `etapas/perfis.server.ts`, `etapas/economia.server.ts`, `etapas/colecao.server.ts`, `etapas/social.server.ts`,
  `etapas/arquivo.server.ts`.
- `app/server/admin/usuarios.server.ts`.
- `app/routes/admin/importacao.tsx`, `importacao-estado.ts`, `usuarios.tsx`, `usuario.tsx`.
- `app/lib/username.ts` (regras e reservados).
- `tests/importacao.test.ts`, `tests/importacao-copiar.test.ts`, `tests/fixtures/pacote-mini/` (**só dados inventados**).

**Alterados**
- `app/routes.ts` (rotas do painel), `app/lib/admin-nav.ts` (item "Importação"; `pronto` em Usuários),
  `app/components/admin/ui.tsx` (`Progresso`, `Tabela`), `app/server/content/media-import.server.ts`
  (`saveOwnMedia` aceita `perfil` e `cosmeticos`).
- Docs: `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md` (tabelas 016–021 e a regra
  importar/arquivar/descartar), `docs/inventario.md` (nota: histórico completo, pergunta 1).

**Não muda nesta parte:** `/login`, `getViewer`, `auth.server.ts`, `/api/eu`, cookies, `server-app.js`, páginas públicas.

**Fora do repositório (nunca no git):** `/srv/sites/animeprofile/importacao/` na VPS.

## Entregas (em ordem)

| # | Entrega | Tamanho |
|---|---|---|
| 1 | Pacote na VPS (dados + esquema + arquivos), inventário confirmado, migrations 016–018 e tela **Importação** só leitura | M |
| 2 | Importador genérico + etapas **Contas** e **Perfis** (com fotos): ensaio, conflitos, log, importar | G |
| 3 | Tela **Usuários** só para ver e conferir (lista, busca, filtros, ficha com tudo o que foi importado) | M |
| 4 | Migration 019 + etapa **Economia** (conferência por soma) | M |
| 5 | Migration 020 + etapa **Coleção, cosméticos, conquistas e missões** (com as imagens dos catálogos) | M |
| 6 | Migration 021 + etapa **Social e atividade** | M |
| 7 | Conferência geral, relatório final e limpeza do pacote (a etapa **Arquivo** saiu na limpeza de 2026-11-29, ver [decisoes.md](decisoes.md)) | P |

**Andamento: Parte A concluída em 2026-11-29.** As 7 entregas feitas; as 5 etapas importadas na produção pelo dono e
conferidas pelo relatório (15.005 linhas do antigo, 14.576 gravadas, 330 puladas, 99 sem conta, 64 tabelas sem
diferença). Falta só a limpeza da VPS em 2026-12-06 ([scripts/import/README.md](../scripts/import/README.md)). Lição: texto que é chave
(`tag_follows.tag`) precisa de comparação exata (`utf8mb4_bin`); a ordenação padrão junta maiúsculas e acentos. Economia sem conflitos que bloqueiam: o
único tipo é `saldo_negativo`, informativo. Coleção: imagens dos catálogos copiadas sem conversão para
`/media/cosmeticos/` a partir de `arquivos/cosmeticos/` do pacote (molduras e eventos vindos de
`animeprofile-old/public`, emblemas e selos do backup do Storage); 3 conquistas com imagem no Lovable (`/__l5e/...`)
ficam sem imagem (têm ícone); conflito por item fora do catálogo (`sticker_inexistente`/`item_inexistente`, bloqueia,
"pular" ou "importar mesmo assim") e `equipado_sem_ter` informativo; `user_equipped` só para quem usava algo. Diferenças do que estava escrito abaixo: sem etapa Arquivo e sem `legacy_rows` em uso; `onboarding_done_at`
= data de cadastro para todo importado (as tabelas de onboarding saíram); a sugestão de @ fica em `detalhe.sugestao`.
| — | **Parte B** (login, e-mails, perfil, cadastro, aviso, Google): só depois que todos os menus e telas estiverem 100% | — |

A ficha do usuário (entrega 3) ganha um cartão novo a cada etapa importada (Economia, Coleção, Atividade).

---

## Passos

Marcação: **[C]** Claude, **[D]** dono. Cada passo termina com `npm run typecheck` e, quando houver teste,
`npm test`. Antes de cada push: `npm run build`. Commit e push ao fim de cada passo (ou grupo pequeno).

### Entrega 1 — Pacote, inventário, migrations 016–018 e tela só leitura

1.1 **[C] P — Pasta na VPS e cópia.**
   - SSH (`~/.ssh/criasite_vps`): `mkdir -p /srv/sites/animeprofile/importacao/{origem,pacote/tabelas,pacote/arquivos}`.
   - Usuário do container: `docker exec $(docker ps -qf name=5yepytlhxqhfz9wsi4beomjb) id -u` (provável `1000`);
     `chown -R <uid>:<uid> /srv/sites/animeprofile/importacao && chmod -R 700 /srv/sites/animeprofile/importacao`.
   - Do PC: `scp` do `.backup` para `.../importacao/origem/`; `scp -r` de `storage\arquivos\profile-media` para
     `.../pacote/arquivos/profile-media/`. Os buckets dos catálogos de cosméticos são copiados no passo 1.3, quando os
     nomes forem conhecidos.
   - `sha256sum` na VPS = `Get-FileHash` no PC.

1.2 **[C] M — `scripts/import/gerar-pacote.sh <arquivo .backup> <pasta importacao>` e `tabelas.txt`.**
   1. `docker run -d --name ap-pg-import --rm -e POSTGRES_PASSWORD=$(openssl rand -hex 16) -v <pasta>:/work postgres:17-alpine`; esperar `pg_isready`.
   2. `createdb imp`; `pg_restore --no-owner --no-acl --schema=public --schema=auth -d imp /work/origem/<arquivo>`
      (erros de extensão/papel do Supabase são esperados: saída em `/work/pacote/restore.log`).
   3. `select count(*) from auth.users` = 171; senão parar com "RESTAURAÇÃO INCOMPLETA".
   4. **Inventário bruto** (sem dados pessoais) em `/work/pacote/inventario.tsv`: todas as tabelas de `public` com o número
      de linhas (`SELECT relname, n_live_tup` não serve depois de restaurar; usar `count(*)` por tabela num laço).
   5. **Esquema** em `/work/pacote/esquema.jsonl`: `information_schema.columns` (tabela, coluna, posição, `data_type`,
      `udt_name`, `is_nullable`, `column_default`, tamanho, precisão, escala) e, de `pg_constraint`, as chaves primárias,
      únicas e estrangeiras (`pg_get_constraintdef`) das tabelas de `tabelas.txt`.
   6. Para cada linha de `tabelas.txt` com tabela existente:
      `psql -At -c "SELECT row_to_json(t)::text FROM <schema.tabela> t" -o /work/pacote/tabelas/<schema.tabela>.jsonl`
      (`-At` grava o JSON cru; **não usar `\copy`**, que dobra as barras invertidas). Exceções (minimização, LGPD):
      - `auth.users`: `id, email, encrypted_password, email_confirmed_at, created_at, last_sign_in_at, banned_until, deleted_at, is_anonymous, raw_user_meta_data->>'full_name' AS meta_nome, raw_user_meta_data->>'avatar_url' AS meta_avatar`;
      - `auth.identities`: `id, user_id, provider, provider_id, email, created_at, last_sign_in_at`;
      - `public.user_consents`: sem `ip` e sem `user_agent`.
   7. `manifest.json` (com `printf`): `{"versao":1,"dump":"<nome>","dump_sha256":"<sha>","dump_data":"2026-11-15","gerado_em":"<ISO UTC>"}`.
   8. `docker rm -f ap-pg-import`. Com `--apagar-dump`, apaga também o `.backup` da VPS.
   - `tabelas.txt`: uma linha por tabela, `schema.tabela<TAB>etapa<TAB>importar|arquivar`, montada a partir do
     inventário acima. Descartadas não aparecem. Imprime só contagens.
   *Verificar:* `wc -l pacote/tabelas/auth.users.jsonl` = 171; `esquema.jsonl` tem as colunas de `profiles`.

1.3 **[C] M — Confirmar o inventário com o dump real.** Com `inventario.tsv` e `esquema.jsonl`:
   - preencher no fim deste plano a seção "Colunas e contagens do dump": por tabela de `tabelas.txt`, linhas e nomes
     de colunas (**só nomes**); tabelas de usuário que existirem no dump e não estiverem no inventário acima → destino
     proposto (importar/arquivar/descartar) e, se for decisão do dono, pergunta nova;
   - **mapa de colunas de `profiles`**: cada coluna recebe um destino (`profiles`, `wallets`, `user_equipped`,
     `profiles.legado` ou descartada por ser de recurso que saiu, ex.: `cla`, `office_look`, `office_hours`);
   - buckets citados nas URLs de `profile_frames`, `custom_emblem_templates`, `achievements` e afins (consulta só das
     URLs, no container) → copiar essas pastas do storage do PC para `pacote/arquivos/<bucket>/`;
   - tabelas vazias: só a contagem (sem migration, sem etapa).
   Só depois disso as migrations são escritas (migration aplicada não se corrige).

1.4 **[C] M — `scripts/import/esquema-para-mysql.mjs <esquema.jsonl> <tabelas...>`.** Imprime um `CREATE TABLE` por
   tabela, com a conversão:
   | PostgreSQL | MySQL/MariaDB |
   |---|---|
   | `uuid` | `CHAR(36) CHARACTER SET ascii` |
   | `text`/`varchar` | `TEXT`; se a coluna estiver em chave primária, única ou índice: `VARCHAR(191)` (ou o tamanho declarado) |
   | `timestamptz`/`timestamp` | `DATETIME(3)` (valores convertidos para UTC) |
   | `date`, `time` | `DATE`, `TIME` |
   | `boolean` | `TINYINT(1)` |
   | `int2`/`int4`/`int8` | `SMALLINT`/`INT`/`BIGINT` (`serial`/`identity` → `AUTO_INCREMENT` só se for a PK) |
   | `numeric(p,s)` | `DECIMAL(p,s)` (sem precisão: `DECIMAL(14,2)`) |
   | `float4`/`float8` | `DOUBLE` |
   | `json`/`jsonb`/arrays | `JSON` (gravado como texto; nada de `CAST(? AS JSON)` no MariaDB) |
   | enum (`USER-DEFINED`) | `VARCHAR(40)` (sem `CHECK` nos espelhos) |
   | `inet` | não vem |
   Padrões: `now()` → `DEFAULT CURRENT_TIMESTAMP(3)`; `gen_random_uuid()` e funções → sem padrão. Mantém `PRIMARY KEY`
   e `UNIQUE`; FK só para colunas de dono que apontam para `auth.users`/`profiles` (→ `users(id) ON DELETE CASCADE`);
   índice em toda coluna `*_id` que não for PK. Toda tabela ganha `imported_at DATETIME(3) NULL`.
   `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`.
   *Verificar:* teste com um `esquema.jsonl` inventado de 3 tabelas.

1.5 **[C] M — Migration `016_contas.sql`.**
   ```sql
   -- 016: contas (docs/plano-contas-fase2.md). IDs do Supabase mantidos. Sem login nesta fase.
   CREATE TABLE users (
     id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
     email VARCHAR(255) NOT NULL,                 -- minúsculo, sem espaços
     email_confirmed_at DATETIME(3) NULL,
     password_hash VARCHAR(255) NULL,             -- bcrypt do Supabase ($2a$/$2b$/$2y$); NULL = só Google
     status VARCHAR(12) NOT NULL DEFAULT 'ativo',
     status_reason VARCHAR(500) NULL,
     suspended_until DATETIME(3) NULL,
     terms_version VARCHAR(20) NULL,
     terms_accepted_at DATETIME(3) NULL,
     origin VARCHAR(10) NOT NULL DEFAULT 'novo',
     imported_at DATETIME(3) NULL,
     old_last_sign_in_at DATETIME(3) NULL,
     last_login_at DATETIME(3) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     edited_at DATETIME(3) NULL,
     UNIQUE KEY users_email (email),
     KEY users_status (status),
     CONSTRAINT users_status_chk CHECK (status IN ('ativo','suspenso','desativado','excluido')),
     CONSTRAINT users_origin_chk CHECK (origin IN ('supabase','novo'))
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE user_identities (
     id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
     user_id CHAR(36) CHARACTER SET ascii NOT NULL,
     provider VARCHAR(20) NOT NULL,
     provider_id VARCHAR(255) NOT NULL,
     email VARCHAR(255) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     last_sign_in_at DATETIME(3) NULL,
     UNIQUE KEY user_identities_provider (provider, provider_id),
     KEY user_identities_user (user_id),
     CONSTRAINT user_identities_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE user_roles (
     user_id CHAR(36) CHARACTER SET ascii NOT NULL,
     role VARCHAR(12) NOT NULL,
     granted_by CHAR(36) CHARACTER SET ascii NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     PRIMARY KEY (user_id, role),
     CONSTRAINT user_roles_role_chk CHECK (role IN ('admin','moderator','author')),
     CONSTRAINT user_roles_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE admin_log (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     admin_id CHAR(36) CHARACTER SET ascii NULL,  -- NULL = admin das variáveis
     target_user_id CHAR(36) CHARACTER SET ascii NULL,
     action VARCHAR(40) NOT NULL,                 -- 'importar' nesta fase; papéis/suspensões na Parte B
     detail TEXT NULL,
     reason VARCHAR(500) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY admin_log_target (target_user_id, created_at),
     KEY admin_log_created (created_at)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
   ```
   \+ `admin_grant_log` espelho (DDL do passo 1.4).

1.6 **[C] M — Migration `017_perfis.sql`.** `profiles` (`id` PK e FK para `users`, as colunas de identidade do mapa do
   passo 1.3 com os nomes do antigo, `username VARCHAR(20) NULL` com `UNIQUE`, `onboarding_done_at DATETIME(3) NULL`,
   `legado JSON NULL`, `imported_at`, `edited_at`) + os espelhos da etapa 2 (DDL do 1.4, revisado).

1.7 **[C] P — Migration `018_importacao.sql`.**
   ```sql
   -- 018: importação do site antigo (tela /admin/importacao) e arquivo das linhas guardadas para depois.
   CREATE TABLE import_runs (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     etapa VARCHAR(20) NOT NULL,                  -- 'contas'|'perfis'|'economia'|'colecao'|'social'|'arquivo'
     modo VARCHAR(8) NOT NULL,                    -- 'ensaio'|'aplicar'
     status VARCHAR(10) NOT NULL DEFAULT 'rodando', -- 'rodando'|'ok'|'erro'
     pacote VARCHAR(80) NOT NULL,
     feitos INT NOT NULL DEFAULT 0,
     total INT NOT NULL DEFAULT 0,
     fase VARCHAR(120) NULL,                      -- "Lendo user_stickers"
     resumo TEXT NULL,                            -- JSON por tabela destino {origem, criar, atualizar, pular, orfaos, conflitos, somas}
     erro VARCHAR(500) NULL,
     admin_id CHAR(36) CHARACTER SET ascii NULL,
     started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     finished_at DATETIME(3) NULL,
     KEY import_runs_etapa (etapa, started_at)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE import_log (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     run_id BIGINT NOT NULL,
     nivel VARCHAR(6) NOT NULL,                   -- 'info'|'aviso'|'erro'
     msg VARCHAR(500) NOT NULL,                   -- nunca e-mail inteiro, hash ou senha
     ref VARCHAR(80) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY import_log_run (run_id, id)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE import_conflicts (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     etapa VARCHAR(20) NOT NULL,
     tipo VARCHAR(30) NOT NULL,
     origem_id VARCHAR(80) NOT NULL,
     detalhe TEXT NULL,                           -- JSON mascarado
     bloqueia TINYINT(1) NOT NULL DEFAULT 1,
     resolucao VARCHAR(20) NOT NULL DEFAULT 'pendente', -- 'pendente'|'pular'|'renomear'|'manter'|'aceito'
     valor VARCHAR(255) NULL,
     resolvido_em DATETIME(3) NULL,
     UNIQUE KEY import_conflicts_chave (etapa, tipo, origem_id)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE legacy_rows (
     tabela VARCHAR(64) NOT NULL,                 -- nome no site antigo
     row_id VARCHAR(80) NOT NULL,                 -- PK do antigo; sem PK, sha1 da linha
     user_id CHAR(36) CHARACTER SET ascii NULL,   -- dono, quando a tabela tiver
     dados LONGTEXT NOT NULL,                     -- a linha inteira em JSON, como veio
     imported_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     PRIMARY KEY (tabela, row_id),
     KEY legacy_rows_user (user_id)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
   ```
   *Verificar (1.5 a 1.7):* `npm run db:migrate` local limpo, duas vezes; depois do deploy, as três em `schema_migrations`.

1.8 **[C] P — Volume no Coolify.** `/srv/sites/animeprofile/importacao/pacote` → `/data/importacao`, **só leitura**;
   variável `IMPORT_DIR=/data/importacao`; deploy. *Verificar:* `docker exec <container> ls /data/importacao`; nenhum
   endereço do site serve esses arquivos.

1.9 **[C] M — `pacote.server.ts`.** `lerPacote()` (manifesto; por arquivo: linhas, tamanho, colunas da 1ª linha; por
   bucket: arquivos e bytes; `tabelas.txt` copiado no pacote dá a etapa e o destino; cache de 10 min); `linhas(tabela)`
   (gerador com `readline`); `esquema(tabela)`; `idPacote = dump_sha256.slice(0,16) + "@" + gerado_em`. Nunca devolve
   valores para a tela.

1.10 **[C] M — Tela `/admin/importacao` só leitura** (desenho em "Visual"): números, aba **Etapas** com as 6 etapas e as
   tabelas de cada uma (botões desativados, dica "Chega na entrega 2"), aba **Pacote** (todas as tabelas com etapa,
   destino, linhas, colunas). Item na barra, grupo "Usuários", primeiro:
   `{ label: "Importação", href: "/admin/importacao", icon: DatabaseBackup, desc: "Trazer do site antigo (cópia de 15/11) contas, perfis, saldos, coleção e o resto, com ensaio antes.", papeis: ADMIN, pronto: true }`.
   Rotas no `admin`: `route("importacao", ...)`, `route("importacao/estado", ...)`.

### Entrega 2 — Importador genérico, Contas e Perfis

2.1 **[C] M — `runner.server.ts`.** `iniciar(etapa, modo, adminId)`: uma execução por vez (`rodando` com mais de 15 min
   vira `erro` "interrompida"); roda sem esperar (`void executar()`), a `action` devolve o `id`. `aplicar` é recusado
   se: a etapa de que depende não estiver importada com o pacote atual; não houver ensaio ok do mesmo pacote nas últimas
   24 h; houver conflito `bloqueia=1` pendente; a etapa não estiver disponível (tabelas destino ausentes →
   "Chega na entrega N"). `executar`: conexão própria, `SET time_zone='+00:00'`, `START TRANSACTION`, etapa com
   `ctx = { conn, ensaio, log, progresso, conflito, contar }` (log/progresso/conflito pelo pool); fim: ensaio →
   `ROLLBACK`; aplicar → conferência (2.5) → `COMMIT` ou `ROLLBACK` + `erro`. Ao aplicar: `admin_log` (`importar`) e `clearCache()`.
   Dependências: contas ← perfis ← (economia, coleção, social); arquivo ← contas.

2.2 **[C] M — `copiar.server.ts`: `copiarTabela(ctx, { origem, destino, colunas?, chave?, dono?, linhaOk?, transformar? })`.**
   - Colunas = interseção entre as do `esquema.jsonl` e as do destino (`information_schema.columns` do MySQL); coluna
     do antigo sem lugar no destino → log `aviso` uma vez por coluna (nunca some calado).
   - Conversão por tipo do antigo: datas ISO com fuso → `YYYY-MM-DD HH:MM:SS.mmm` em UTC; booleano → 0/1; JSON e
     arrays → `JSON.stringify`; números como vieram (`bigint` como texto para não perder precisão).
   - `dono` (ex.: `user_id`): linha cujo dono não está em `users` → **pula** e conta como órfão (log `aviso` com o total,
     não uma linha por registro).
   - Upsert em lotes de 200 (`INSERT ... ON DUPLICATE KEY UPDATE col=VALUES(col)`, exceto as colunas de `edited_at`
     preenchido, que ficam como estão), `imported_at = NOW(3)`.
   - Devolve `{ origem, criar, atualizar, pular, orfaos }` (criar x atualizar pela existência da chave antes do lote).
   - `arquivar(ctx, tabela, { dono? })`: mesma leitura, grava em `legacy_rows` (`row_id` = PK do `esquema.jsonl` ou
     `sha1` da linha).

2.3 **[C] G — Etapa `contas`.** Regras da tabela "Etapa 1". Conflitos:
   `email_duplicado` (dois usuários com o mesmo e-mail depois de minúsculo; bloqueia; resolução `manter` um, `pular` o
   outro), `email_ja_existe` (e-mail já em `users` com outro id; bloqueia), `banido` (informativo),
   `sem_forma_de_entrar` (sem senha e sem Google; informativo), `admin_ausente` (nenhum `admin` com o `ADMIN_EMAIL`;
   informativo, resolução `aceito` dá o papel à conta desse e-mail). Resumo extra: com senha, só Google, os dois,
   nenhum, não confirmados, suspensos. A senha nunca é tocada se `users.last_login_at` estiver preenchido.

2.4 **[C] G — Etapa `perfis`.** Regras da tabela "Etapa 2" e do mapa de colunas (1.3).
   - **@usuário** (`app/lib/username.ts`): minúsculo, `^[a-z0-9_.]{3,20}$`, sem `..`, fora dos reservados (`admin`,
     `administrador`, `animeprofile`, `api`, `login`, `sair`, `perfil`, `u`, `configuracoes`, `cadastro`, `suporte`,
     `contato`, `equipe`, `moderador`, `noticias`, `artigos`, `blog`, `quiz`, `animes`, `figurinhas`, `media`, `root`,
     `null`, `undefined`; `animeprofile` é permitido para a conta com papel `admin`). Inválido/reservado →
     `username_invalido`; iguais sem distinguir maiúsculas e acentos → `username_duplicado` (bloqueiam; sugestão
     `<nome>2`...; "Aceitar sugestões" resolve todos). Vazio → `NULL` (aviso).
   - **Fotos:** URL do Supabase (`/storage/v1/(object|render/image)/public/profile-media/<caminho>`) → arquivo do pacote.
     Ensaio: só confere. Aplicar: `saveOwnMedia("perfil", ...)` (WebP; avatar 512×512 recortado ao centro; capa até
     1600 px; qualidade 82; GIF como está) → `/media/perfil/<sha1 24 hex>.webp`. Falta o arquivo → `NULL` + aviso.
     Foto do Google (`googleusercontent.com`, ou `meta_avatar` quando o perfil não tem foto): baixar (8 s) e guardar
     (pergunta 5); se falhar, `NULL`.
   - Colunas sem destino → `profiles.legado`. `display_name` vazio → `meta_nome`.
   - Onboarding: `onboarding_done_at` = data da última tarefa concluída, se o usuário tiver terminado; as linhas
     originais vão para `legacy_rows`.
   - Demais tabelas da etapa por `copiarTabela`.

2.5 **[C] P — `conferencia.server.ts`.** Antes do `COMMIT`, por tabela destino: `criar + atualizar = origem − pular − órfãos`
   contando no banco as linhas com `imported_at >= início`. Somas declaradas pela etapa (2.x, 4.x) comparadas com as
   somas calculadas do `.jsonl`. Diferença → `ROLLBACK` + `erro` "Conferência não bateu em <tabela>: esperado X, gravado Y".

2.6 **[C] M — Tela: ensaio, importar, conflitos, log** (desenho em "Visual"). `intent` com `zod`: `ensaiar`,
   `importar`, `resolver`, `aceitar_sugestoes`. Andamento por polling de `importacao/estado?run=<id>` a cada 1,5 s
   (`no-store`, `requireAdmin`), depois `revalidate()`.

2.7 **[C] M — Testes.** `tests/fixtures/pacote-mini/` com 10 usuários **inventados** (`@example.com`, hash bcrypt gerado
   no teste) e poucas linhas de cada etapa. `importacao.test.ts`: ensaio não grava nada; aplicar grava o esperado;
   aplicar 2 vezes = mesmo resultado; conflitos de e-mail e @; `edited_at` protege; aplicar recusado sem ensaio ou com
   conflito. `importacao-copiar.test.ts`: conversão de cada tipo (data com fuso, boolean, jsonb, array, bigint), órfãos,
   coluna sem destino gera aviso, `legacy_rows` com e sem PK.

2.8 **[C] P — Produção.** Ensaio de Contas → revisar o resumo (171 na origem, ~64 com senha) → resolver conflitos →
   importar. Igual para Perfis. No README, só números.

### Entrega 3 — Tela Usuários (ver e conferir)

3.1 **[C] M — `usuarios.server.ts`.** `listar({ q, filtro, ordem, pagina })` (25 por página; busca em @, nome, e-mail e
   id, `LIKE` com o termo escapado), `contagens()`, `ficha(id)`: `users`, `profiles`, papéis, identidades, sanções,
   `admin_grant_log` do alvo e, quando as etapas existirem, carteira, coleção (figurinhas por álbum, álbuns completos),
   cosméticos (molduras, cores, emblemas, equipados), conquistas, missões, atividade (comentários, posts no blog,
   favoritos, mensagens: só contagens) e quantas linhas ele tem em `legacy_rows` por tabela.
   Filtros: `todos`, `com_senha`, `so_google`, `sem_forma_de_entrar`, `nao_confirmados`, `suspensos_no_antigo`,
   `equipe`, `premium`. Ordem: cadastro, último acesso no antigo, nome, AP Coins, nível.

3.2 **[C] M — Rotas e tela** `users` e `users/:id` no `admin`; `pronto: true` em Usuários. **Sem ações** (papéis,
   suspender, links de senha entram na Parte B). Desenho em "Visual".

### Entrega 4 — Economia

4.1 **[C] M — Migration `019_economia.sql`:** `wallets` (`user_id` PK/FK + as colunas de saldo do mapa, com os nomes do
   antigo, `imported_at`, `edited_at`) + espelhos da tabela "Etapa 3" (DDL do 1.4).
4.2 **[C] M — Etapa `economia`:** `wallets` a partir de `profiles`; espelhos por `copiarTabela`; arquivados por `arquivar`.
   **Somas conferidas:** total de AP Coins, Rubis e XP em `wallets` = soma do dump; linhas e soma de valores em
   `rubi_ledger`, `xp_ledger`, `rubi_purchases`. Conflitos (informativos): saldo negativo, extrato que não fecha com o
   saldo (o saldo de `profiles` vale), compra de Rubis pendente, Premium vencido. *Verificar:* ficha mostra o cartão
   Economia com os números do dump.

### Entrega 5 — Coleção, cosméticos, conquistas e missões

5.1 **[C] M — Migration `020_colecao.sql`:** espelhos da tabela "Etapa 4" + `user_equipped` (`user_id` PK/FK, colunas
   de equipado do mapa).
5.2 **[C] M — Etapa `colecao`:** catálogos primeiro (com as imagens: `saveOwnMedia("cosmeticos", ...)`, sem converter
   PNG com transparência para formato com perda: WebP sem perda nesses), depois o que cada um tem, depois
   `user_equipped`. Conflitos: `sticker_inexistente` (bloqueia; resoluções `pular` ou `aceito` = importar mesmo assim
   para conferir depois), `item_inexistente` em molduras/emblemas/conquistas (idem), `equipado_sem_ter` (informativo).
   **Conferência:** linhas de `user_stickers` = 2.235 (número da validação) e soma de quantidade por usuário igual ao dump.

### Entrega 6 — Social e atividade

6.1 **[C] M — Migration `021_social.sql`:** espelhos da tabela "Etapa 5".
6.2 **[C] M — Etapa `social`:** espelhos e arquivados; conferência de autores de `post_comments`, `blog_posts` e
   `blog_post_comments` (órfãos contados, nada apagado); `chat_messages` = 338. Mensagens de quem não foi importado
   ficam (a referência ao remetente não tem FK) e contam como "remetente ausente".

### Entrega 7 — Arquivo, conferência geral e limpeza

7.1 **[C] P — Etapa `arquivo`:** todas as tabelas marcadas `arquivar` que ainda não foram (quarto, pets, RPG com dados,
   clãs: reembolsos e trocas) → `legacy_rows`.
7.2 **[C] P — Relatório final** na aba Etapas: por etapa, origem x gravado, somas e órfãos; tabela "Colunas e contagens
   do dump" completa no plano; números no README.
7.3 **[C] P — Limpeza (prazo da pergunta 7):** `rm -rf /srv/sites/animeprofile/importacao/*` (pacote, fotos e
   `.backup`), tirar o volume e a variável `IMPORT_DIR` do Coolify, deploy; a tela mostra "Pacote apagado em dd/mm" e o
   histórico das execuções continua. O `.backup` do PC segue a regra da virada parcial.

---

## Visual

### Direção

Ferramenta de trabalho, igual às telas Posts, Notícias IA e Métricas: página `paper`, cartões brancos com borda fina,
vermelho só na ação principal e no ativo, **um único bloco escuro por tela**, números com `tabular-nums`. Na
Importação, o olho vê primeiro **o que pede ação** (conflitos, em âmbar), depois quantas contas já estão no banco,
depois as etapas; log e pacote ficam em abas. Evitar: degradê, brilho, tabela que rola para o lado no celular, e
qualquer dado pessoal inteiro na Importação (e-mail sempre mascarado; inteiro só na ficha do usuário).

### Tokens (de `app/app.css`; não criar cores)

| Uso | Claro | Escuro |
|---|---|---|
| `paper` / `surface` / `sunken` | `#faf7f7` / `#ffffff` / `#f4eded` | `#121014` / `#1b171a` / `#231e21` |
| `line` | `#efe6e6` | `#2f282b` |
| `ink` / `ink-soft` | `#1c1414` / `#6e5f5f` | `#f4eff0` / `#ab9d9f` |
| `brand` / `brand-soft` | `#c2352b` / `#fbedec` | `#c2352b` / `#3a1b19` |
| `night` / `night-ink` (bloco escuro) | `#0d0d10` / `#f4f4f6` | `#0b0b0e` / `#f4f4f6` |
| `ok` / `ok-soft` | `#1f7a4d` / `#e8f5ee` | `#4cc98f` / `#15291f` |
| `warn` / `warn-soft` | `#8a5a00` / `#fdf3dc` | `#f0b04a` / `#2e2412` |
| `info` / `info-soft` | `#2558b8` / `#e9f0fc` | `#6f9cf0` / `#18233a` |

- Sora; título de tela 1.75rem `font-extrabold` (`Cabecalho`); título de cartão 1rem `font-bold`; texto 0.9rem;
  rótulos 0.7rem caixa alta `tracking-[0.08em]`. Cartões `rounded-[14px]`, linhas internas `rounded-xl`, selos e
  botões `rounded-full` (kit). `space-y-5` entre blocos, `gap-4` nas grades.
- Foco: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link`.

### Componentes novos no kit (`ui.tsx`)

- **`Progresso`** `{ feitos, total, rotulo }`: barra `h-2 rounded-full bg-sunken` com preenchimento `bg-brand`
  (transição de largura 200 ms, `motion-reduce:transition-none`); acima, à esquerda o rótulo ("Lendo user_stickers") e à
  direita "1.240 de 2.235 · 55%" em `text-[0.8rem] tabular-nums`; `role="progressbar"` com `aria-valuenow/min/max`.
- **`Tabela`** `{ colunas: {rotulo, alinhar?}[], linhas: ReactNode[][] }`: no computador, `table` com cabeçalho
  `text-[0.7rem] uppercase tracking-[0.08em] text-ink-soft`, linhas `h-11 border-t border-line`, números à direita e
  "0" em `text-ink-soft`; **abaixo de 640 px vira lista de cartões** (`rounded-xl border border-line p-3`, pares
  `rótulo: valor` em 2 colunas). Nunca rola para o lado.

### Tela `/admin/importacao`

**Ordem na tela:**
1. `Cabecalho`: "Importação do site antigo"; desc "Cópia do banco de 15/11. Cada etapa tem um ensaio, que mostra o que
   aconteceria sem gravar nada. Ninguém entra no site por enquanto: isto só guarda os dados."
2. `Aviso tom="aviso"` (só com conflito que bloqueia): "**3 conflitos** impedem importar a etapa Perfis." + "Resolver"
   (`?aba=conflitos`).
3. Números, `grid grid-cols-2 lg:grid-cols-4 gap-4`:
   - `Numero escuro` "Contas no banco" = `168` de 171, sub "64 com senha · 107 só Google";
   - "Etapas importadas" = `2 de 6`, sub "última: Perfis, 29/11";
   - "Conflitos pendentes" = n, sub "x bloqueiam" (`text-warn` no número se > 0);
   - "Pacote" = "15/11/2026", sub "gerado em 29/11 · 112 tabelas · 41 MB" (ou "apagado em dd/mm").
4. `Abas`: **Etapas** · **Conflitos (n)** · **Log** · **Pacote**.

**Aba Etapas** — 6 cartões em coluna (`space-y-4`), ligados por uma linha vertical de 2 px `bg-line` à esquerda que
passa pelos círculos numerados:

```
 (1)─ Contas                                     [IMPORTADA 29/11]          [Ensaiar] [Importar]
  │   E-mail, senha do site antigo, Google e papéis.
  │   auth.users 171 · auth.identities 178 · user_roles 4 · admin_grant_log 37
  │   ▾ Último resultado — aplicar, 29/11 14:02, 3 s
  │     Destino            Origem   Criar   Atualizar   Pular   Órfãos   Conflitos
  │     users                171     168        0          3       0         2
  │     user_identities      114     114        0          0       0         0
  │     ✓ Conferência bateu em todas as tabelas
 (2)─ Perfis                                     [ENSAIO OK]                [Ensaiar] [Importar]
 (3)─ Economia                                   [DEPOIS DE PERFIS]
  │   AP Coins, Rubis, XP e nível, sequência, compras, extratos, convites.
  │   Somas: AP Coins 1.234.567 · Rubis 8.910 · XP 2.345.678
 (4)─ Coleção e cosméticos                       [CHEGA NA ENTREGA 5]
  │   Figurinhas, álbuns, molduras, cores, emblemas, conquistas, missões, ranking.
 (5)─ Social e atividade                         [CHEGA NA ENTREGA 6]
  │   Curtidas, salvos, animes, mensagens, notificações, Otaku TV.
 (6)─ Arquivo                                    [CHEGA NA ENTREGA 7]
      Quarto otaku, trocas e o que será refeito: guardado como veio, para depois.
```

- Círculo `size-8 rounded-full grid place-items-center font-extrabold text-[0.9rem]`: importada `bg-ok text-white` com
  `Check`; ensaio ok `bg-info-soft text-info`; rodando `bg-brand text-brand-ink` com `Loader2` girando; indisponível
  ou bloqueada `bg-sunken text-ink-soft`.
- Selos: "Ainda não rodada" (neutro), "Ensaio ok" (info), "Ensaio com conflitos" (aviso), "Importada dd/mm" (ok),
  "Erro" (erro), "Depois de <etapa>" (neutro), "Chega na entrega N" (neutro).
- Linha das fontes `text-[0.8rem] text-ink-soft` (`tabela linhas` separados por "·"; tabela ausente do pacote riscada,
  `title="não está no pacote"`). Nas etapas com conferência por soma, uma segunda linha "Somas: ...".
- Botões: "Ensaiar" `Botao secundario icone={FlaskConical}`; "Importar" `Botao primario icone={Download}`, desativado
  sem ensaio ok do pacote atual nas últimas 24 h ou com conflito que bloqueia, com `title` do motivo. "Importar" abre
  `Confirmar` (tom primário): "Importar Economia? 171 carteiras, 4.210 linhas de extrato. Dá para rodar de novo sem duplicar."
- Rodando: botões somem; `Progresso`; texto "Pode sair desta tela; a importação continua."; as outras etapas ficam
  com os botões desativados.
- Resultado: `<details open>` com `Tabela` (Destino, Origem, Criar, Atualizar, Pular, Órfãos, Conflitos) e, se houver,
  "Somas: AP Coins 1.234.567 = 1.234.567 ✓". Rodapé: "✓ Conferência bateu" (`text-ok`, `CheckCircle2`) ou
  `Aviso tom="erro"` com a mensagem + "Ver no log". Em ensaio, a 1ª linha diz "Ensaio: nada foi gravado." (`text-info`).
- Sem pacote: `Cartao` com `Vazio icone={PackageOpen}` "Nenhum pacote encontrado" e "O pacote é gerado na VPS a partir
  da cópia de 15/11 (docs/plano-contas-fase2.md, passos 1.1 e 1.2)." As execuções antigas continuam na aba Log.
- Erro ao ler o pacote: `Aviso tom="erro"` "Não deu para ler o pacote: <motivo>." (sem caminho do servidor).

**Aba Conflitos** — pílulas "Pendentes n" · "Resolvidos n" · "Todos" e, à direita, "Aceitar sugestões"
(`Botao secundario icone={Wand2}`, só com conflitos de @ pendentes). Lista `divide-y`, uma linha por conflito:
`Selo` do tipo à esquerda ("E-mail repetido", "@ repetido", "@ inválido", "Já existe", "Figurinha inexistente",
"Item inexistente", "Banido no antigo", "Sem forma de entrar", "Admin sem papel", "Equipado sem ter"; aviso se
bloqueia, neutro se só informa); no meio a conta (`font-semibold`: "@joao · jo***@gmail.com · id 3f2a…") e o detalhe
(`text-[0.8rem] text-ink-soft`); à direita a resolução (campo de 180 px com a sugestão + "Usar"; "Manter este"/"Pular";
"Ok, entendi" `fantasma`). Resolvido: "Resolvido: @joao2" em `text-ok` + "Desfazer". Celular: a resolução desce para
baixo do texto, largura cheia. Vazio: `Vazio icone={CheckCircle2}` "Nenhum conflito pendente".

**Aba Log** — `select` da execução ("#12 Perfis · ensaio · 29/11 14:05"); lista `font-mono text-[0.8rem]`: hora
`HH:mm:ss` `text-ink-soft`, `Selo` do nível, mensagem; filtro "Só avisos e erros"; 200 por página com "Mais antigas".

**Aba Pacote** — `Tabela`: Tabela do antigo, Etapa, Destino (Importar / Arquivar), Linhas, Colunas (número; tocar abre
os nomes em `<details>`). Rodapé: arquivos por bucket e o `idPacote` em `font-mono text-[0.75rem]`.

**Celular (375 px):** números 2×2; círculos de 28 px; botões das etapas em `grid grid-cols-2 gap-2` abaixo do texto;
`Tabela` como cartões; nada rola para o lado.

### Tela `/admin/users` (lista, só leitura)

1. `Cabecalho` "Usuários", desc "171 contas importadas do site antigo. Ninguém entra por enquanto."
2. Barra `flex flex-col lg:flex-row gap-2`: busca (`<Form method="get">`, `TextField icon={Search}`, "Buscar por
   @usuário, nome, e-mail ou ID…", envia no Enter e 400 ms depois de parar de digitar) e `select` de ordem.
3. Pílulas de filtro (`rounded-full border px-3 h-8 text-[0.8rem] font-semibold`; ativa `border-brand bg-brand-soft`),
   com a contagem em `opacity-60`; as com 0 somem (menos "Todos" e a ativa).
4. Lista em `Cartao`, `divide-y`; cada linha `Link` `flex items-center gap-3 px-3 py-3 hover:bg-sunken`: avatar 40 px
   (sem foto: inicial em `bg-brand-soft text-brand`); nome `font-semibold truncate` + selos (Admin/Moderador/Autor em
   info, Premium em ok, Suspenso no antigo em erro, Não confirmado em aviso); embaixo `@usuario · e-mail · Senha/Google/
   os dois` em `text-[0.8rem] text-ink-soft truncate`; à direita (≥ 768 px) "Nv. 12", AP Coins e "último acesso no
   antigo 14/11" em `tabular-nums text-ink-soft` (os números aparecem depois da etapa Economia), e `ChevronRight`.
5. Paginação ("Mostrando 1–25 de 171"), estado na URL (`?q=&filtro=&ordem=&pagina=`). Vazio: `Vazio icone={Users}`
   "Nenhum usuário encontrado" + "Limpar busca". Durante a navegação, a lista fica `opacity-60`.

### Tela `/admin/users/:id` (ficha, só leitura)

- "← Voltar aos usuários" (mantém a busca).
- Cabeçalho (`Cartao`): avatar 64 px, nome `text-[1.4rem] font-extrabold`, selos; `@usuario · e-mail completo`;
  `text-[0.8rem] text-ink-soft` "Cadastro em 12/03/2025 · último acesso no antigo 14/11/2026 · importado em 29/11".
  Embaixo, grade de `Numero` pequenos (2 colunas no celular, 5 no computador): Nível, AP Coins, Rubis, Sequência,
  Premium (aparecem quando a etapa Economia estiver importada).
- Grade `lg:grid-cols-2 gap-5`:
  - Esquerda: **Conta** (entra com, e-mail confirmado, status no antigo, papéis, identidades Google: só "sim/não");
    **Perfil** (bio, aniversário, local, gênero, seguidores/seguindo, foto e capa em miniatura, "dados extras" = chaves
    de `profiles.legado` em `<details>`); **Economia** (saldos, sequência e recorde, Premium até, compras de Rubis: n e
    total, últimas 10 linhas do extrato).
  - Direita: **Coleção** (figurinhas: n e por álbum em barras finas `h-1.5 bg-brand`, álbuns completos), **Cosméticos**
    (molduras, cores, emblemas como pílulas; o equipado com o selo "Em uso"), **Conquistas e missões** (contagens),
    **Atividade** (comentários, posts no blog, favoritos, mensagens: contagens), **Arquivo** (linhas em `legacy_rows`
    por tabela), **Histórico do painel antigo** (`admin_grant_log`).
  - Cartão de etapa ainda não importada: não aparece (sem placeholder).
- Celular: uma coluna, na ordem Cabeçalho, Conta, Economia, Coleção, Cosméticos, Perfil, o resto.

### Critério de pronto (visual)

- Importação em 1440 px: aviso âmbar (se houver) logo abaixo do título; um só bloco escuro; 6 etapas com a linha
  vertical e os círculos; "Importar" desativado mostra o motivo ao passar o mouse. Em 375 px: números 2×2, botões em
  linha cheia, tabelas como cartões, nenhuma rolagem lateral (conferir com o banco de teste cheio, como em 2026-11-28).
- Usuários em 1440 e 375 px: busca, pílulas e lista; a coluna da direita some abaixo de 768 px; selos não quebram o nome.
- Ficha de uma conta do fixture com tudo importado mostra todos os cartões; de uma conta sem coleção, o cartão Coleção some.

## Riscos e cuidados

- **Nada de login:** nenhuma rota pública, cookie, `getViewer` ou `/api/eu` muda nesta parte. As telas novas são do
  `/admin` (`requireAdmin` no `loader` e na `action`, `no-store` pelo `server-app.js` que já cobre `/admin`).
- **Migrations imutáveis:** por isso o 1.3 confirma colunas e o 1.4 gera o DDL antes de escrever 016 a 021. Revisar
  cada DDL gerado (tipos de texto em chave única, colunas de recurso descartado, FKs só de dono).
- **MariaDB:** JSON como texto; `ON DUPLICATE KEY UPDATE col = VALUES(col)`; `CHECK` funciona. Colação sem distinção
  de maiúsculas pode criar duplicatas em chaves únicas de texto (e-mail, @, códigos de convite): o ensaio mostra como
  conflito, nunca falha no meio.
- **`bigint` e precisão:** IDs `bigint` do antigo convertidos como texto no JS (nada de `Number` acima de 2^53).
- **Datas:** o JSON do PostgreSQL vem com fuso (`2026-11-15T10:00:00.123+00:00`); converter para UTC antes de gravar;
  conexão sempre com `SET time_zone='+00:00'`.
- **Transação grande:** cada etapa numa transação; as maiores (economia, coleção) têm poucos milhares de linhas, cabe
  folgado. Upsert em lotes de 200. Fotos gravadas antes do `COMMIT`: se der `ROLLBACK`, sobra arquivo órfão sem dano
  (nome por hash; a próxima execução reaproveita).
- **Deploy no meio de uma execução** mata a execução; o banco desfaz a transação; a trava de 15 min libera.
- **E-mails duplicados e contas Google sem senha:** são dados, não bloqueiam a importação; os duplicados ficam como
  conflito até a decisão; o "sem forma de entrar" só é resolvido na Parte B (criar senha por e-mail ou Google).
- **LGPD:**
  - Minimização: não vêm telefone, metadados do Google além de nome e foto, IP e navegador, sessões antigas,
    telemetria, e as tabelas descartadas nem entram no pacote. `internal_secrets` nunca.
  - O pacote fica fora do repositório e do `/media`, pasta `700`, montada só leitura; apagado no passo 7.3.
  - Tela e log nunca mostram e-mail inteiro, hash ou senha (e-mail inteiro só na ficha, para o admin).
    `tests/fixtures` só com dados inventados.
  - O backup diário do banco da VPS passa a conter dados pessoais; não copiar para fora da VPS.
  - Pedidos de exclusão já feitos no antigo (`data_subject_requests` concluídos): a etapa Contas **pula** essas contas
    se o pedido estiver concluído e a conta ainda existir no dump (conflito informativo "exclusão pedida").
- **Repositório público:** antes de cada commit, `git status` só com `app/`, `db/`, `scripts/`, `tests/`, `docs/`,
  `public/` e arquivos conhecidos da raiz. O pacote nunca passa pela pasta do repositório.
- **Regras de sempre:** `routePath(request)` nos loaders; `npm run build` antes do push; commit e push ao terminar;
  as migrations rodam no deploy e o Claude confere `schema_migrations` e o log do Coolify.

## Como verificar

**Local** (`IMPORT_DIR=tests/fixtures/pacote-mini`)
- `npm run typecheck`, `npm test`, `npm run build`.
- Ensaio de cada etapa: números do fixture e `SELECT COUNT(*)` das tabelas destino igual antes e depois.
- Importar todas na ordem; rodar de novo: "Criar 0", nada muda; editar um perfil (preencher `edited_at`) e importar:
  o perfil não muda.
- Ficha de uma conta do fixture mostra saldo, figurinhas, molduras e arquivo iguais ao fixture.

**Produção**
- Entrega 1: aba Pacote com `auth.users` 171; nenhum endereço público serve `/data/importacao`.
- Entrega 2: `users` = 171 − pulados; `user_identities` = identidades Google; fotos em `/media/perfil/` abrem.
- Entrega 4: soma de AP Coins, Rubis e XP em `wallets` = dump (mostrado no resultado).
- Entrega 5: `user_stickers` = 2.235 (ou o número do dump, se a validação de 15/11 tiver contado diferente) e somas por usuário ok.
- Entrega 6: `chat_messages` = 338; órfãos listados.
- Entrega 7: relatório final completo; pacote apagado; tela segue abrindo com o histórico.

## Perguntas em aberto (para o dono)

**Respondidas em 2026-11-29: o dono seguiu todas as recomendadas.** (8: o dump não tem tabelas do RPG com dados.)

1. **Histórico completo ou recortado?** O inventário previa só os últimos 60 dias de check-in e a semana atual do
   extrato de XP e dos pacotes. **Recomendado: trazer tudo** (é pouco, e recortar depois é fácil; recuperar, não).
2. **Quarto otaku (todas as `room_*`):** **recomendado: arquivar como veio** (o quarto será refeito em 3D; os móveis de
   cada um são convertidos quando o quarto novo for planejado). Alternativa: tabelas próprias agora.
3. **Trocas de figurinhas, pedidos de ajuda e mercado:** **recomendado: arquivar** (o histórico fica para suporte; não
   volta como recurso). Alternativa: descartar.
4. **Feed antigo (`feed_*`):** a decisão de 2026-11-12 foi não trazer. **Recomendado: manter o descarte.** Alternativa
   barata: arquivar, para não perder.
5. **Fotos de perfil que vinham do Google:** **recomendado: baixar e guardar uma cópia**; se falhar, fica sem foto.
6. **Notificações antigas:** **recomendado: trazer todas** (o sino mostra só as recentes depois). Alternativa: só as não lidas.
7. **Quando apagar o pacote da VPS:** **recomendado: 7 dias depois da etapa Arquivo** (tudo já estará no MySQL; o dump
   continua no seu PC).
8. **Tabelas do RPG antigo (`user_rpg`, `user_inventory`...), se tiverem dados:** **recomendado: arquivar**; se vazias, nada.
9. **Premium e a lacuna (pergunta 4 da virada parcial):** **recomendado: importar a validade original** e somar os dias
   sem contas só no dia da abertura (Parte B), registrado no extrato.

---

## Parte B — Contas e login (DEPOIS que todos os menus e telas estiverem 100%; não executar agora)

Ordem e decisões já tomadas, para quando o dono liberar. Cada entrega ganha o detalhe final antes de começar.
Migrations com os próximos números livres.

| # | Entrega | Resumo |
|---|---|---|
| B1 | Ações na tela Usuários | Papéis (não tira o próprio admin nem o último), advertir, suspender (dias + motivo), reativar, desativar, histórico em `admin_log` |
| B2 | Login de todos | Tabelas `sessions` (hash SHA-256 do token), `login_attempts`; cookie `ap_session` (`HttpOnly`, `SameSite=Lax`, 60 dias renovados) + marcador `ap_logado`; `getViewer` lê a sessão do banco e cai no admin das variáveis se não houver; bcrypt (`bcryptjs`) aceito e regravado em scrypt no 1º login; 10 erros por IP e 8 por identificador em 15 min, **sem limite global** (o de 30 da fase 1 sai); e-mail ou `@usuário`; suspenso/desativado/não confirmado com mensagem própria só depois da senha certa; interruptor `contas.login_aberto` (padrão fechado) na tela Importação; aceite dos Termos novos em `/aceite` no 1º login; `/sair` apaga tudo; `/api/eu` com `id`, `username`, `avatar` (nunca e-mail); visitas ignoram `ap_logado` de equipe |
| B3 | E-mails (Zoho) | `auth_tokens`, `email_log`; "Criar ou recuperar senha" (também para quem só tinha Google; resposta igual exista ou não a conta; 30 min, uso único; encerra as sessões), `/redefinir-senha`, `/confirmar-email`; `SMTP_PASSWORD` = senha de aplicativo do Zoho |
| B4 | Perfil | `/perfil` (redireciona), `/u/:username` pública e cacheável (o que depende de quem olha é decidido no navegador), `/configuracoes` (foto, capa, nome, @, bio; senha; aparelhos; excluir conta LGPD) |
| B5 | Abertura | Textos (`AvisoContas.tsx`, `Header.tsx`, `home.tsx`, `nav.ts`, `AnimeTabs.tsx`, `site-novo.md`, `contas-em-breve.tsx`, Privacidade e Cookies com `ap_session`/`ap_logado`), interruptor aberto, aviso por e-mail em lotes de 20 a cada 10 min (só confirmados, fora de `suppressed_emails`), extensão do Premium pela lacuna, acompanhamento de 48 h |
| B6 | Cadastro novo + Segurança + Turnstile | `/cadastro` com confirmação de e-mail; Turnstile no cadastro e no "esqueci"; tela Segurança (cadastros suspeitos, `blocked_email_domains`, tentativas, registro do painel) e tela E-mails |
| B7 | Google (fase 3) | OAuth com PKCE; reconhece pelo `sub` de `user_identities`, depois pelo e-mail confirmado; cliente OAuth do dono |

**Quarto otaku já pronto atrás do login (entrega 5 do [plano-quarto-otaku.md](plano-quarto-otaku.md), 2026-12-01):** na B2,
`obterUsuarioLogado` (`app/server/auth/usuario.server.ts`, hoje `return null`) passa a ler a sessão, e `/quarto` e `/quarto/avatar`
começam a funcionar (já estão em `no-store`); na B4, o perfil usa `avatars.face_url` (rosto do boneco) para quem não tem foto; na B5,
tirar o `soon` do "Quarto Otaku" em `app/lib/nav.ts` e pôr "Meu avatar" (`/quarto/avatar`) no `USER_MENU` (atualizar `tests/nav.test.ts`).

**Regras de cache da Parte B (não esquecer):** nenhuma página pública chama `getViewer`; as rotas de conta (`aceite`,
`perfil`, `configuracoes`, `esqueci-senha`, `redefinir-senha`, `confirmar-email`, `cadastro`) entram na regex
`no-store` + `noindex` do `server-app.js` **antes** de ganhar `loader` com sessão.

**Desenho já decidido para a Parte B** (detalhar no plano dela):
- Páginas de conta na moldura do `/login` atual extraída para `AuthMoldura.tsx`. `/login` aberto: aviso em tom info
  "Bem-vindo de volta! Entre com o mesmo e-mail (ou @usuário) e senha do site antigo. Entrava com o Google? Use Criar ou
  recuperar senha."; link "Criar ou recuperar senha" abaixo da senha. `/aceite`: "O Anime Profile mudou de casa", 3
  itens (mesma conta e senha; o que você tinha em 15/11 está guardado; Termos e Privacidade novos) e "Aceitar e continuar".
- Perfil `/u/:username`: capa 140/200/240 px `rounded-[18px]` (sem capa: `bg-night` com brilho radial da marca), avatar
  88/112 px sobreposto com `ring-4 ring-paper`, nome 1.75–2rem, @, "Membro desde", seguidores/seguindo; grade
  `lg:grid-cols-[1fr_320px]` com "Sobre" à esquerda e "Blog" + "Seu inventário" (só para o dono) à direita.
- Perguntas da Parte B, com a recomendada: abrir sem esperar o Google (criar senha por e-mail) e o dono criar o cliente
  OAuth antes; cadastro novo só depois da abertura; aceite obrigatório; `/u/` com `noindex` no começo; aviso por e-mail
  em lotes; variáveis `ADMIN_*` como emergência por 30 dias depois da abertura.

## Colunas e contagens do dump

Preenchido em 2026-11-29 (passo 1.3, **entrega 1 feita**), a partir do pacote gerado na VPS. Nenhum valor pessoal aqui.

**Pacote:** 116 tabelas (as de `scripts/import/tabelas.txt`, todas com linhas), `esquema.jsonl` com 945 colunas,
176 arquivos em `arquivos/` (`profile-media` 175 e `emblemas-personalizados` 1). Dump `animeprofile_261115.backup`,
sha256 `0fa92d1c0ac6dabd…`. O restore precisa criar antes os esquemas `auth` e `extensions`, os papéis do Supabase e
`pg_trgm` no `public` (o `gerar-pacote.sh` já faz); sobram só 13 erros de `publication supabase_realtime`, esperados.
Montagem: file storage do Coolify `/srv/sites/animeprofile/importacao/pacote` → `/data/importacao` (o Coolify não tem
montagem só leitura; o pacote é `root:1000`, pastas 750 e arquivos 640, e o app roda como uid 1000: lê, não escreve).

**Fatos conferidos:** 171 `auth.users` (nenhum anônimo nem apagado), 64 com hash bcrypt, identidades 62 `email` +
114 `google`. `user_roles`: 171 `user` (não entra), 3 `moderator`, 2 `admin`, 2 `author`. `username` chega a 28
caracteres (6 passam de 20) → `profiles.username VARCHAR(40)`; a regra nova vale só na Parte B.

**Tabelas vazias no dump (sem migration agora):** `user_blocks`, `user_sanctions`, `suppressed_emails`,
`notification_prefs`, `push_preferences`, `data_subject_requests`, `user_first_free_pull`, `user_perfect_days`,
`referral_month_winners`, `processed_ambassador_months`, `market_listings`, `market_config`, `sticker_trades`,
`sticker_trade_items`, `user_visited_sections`, `dm_*`, `user_rpg`/`user_inventory`/`user_materials`/`user_spells`.
Na Parte B, as que forem precisas (sanções, bloqueios, `suppressed_emails`) entram com o próximo número livre.

**Achadas e não previstas, descartadas** (recursos que saíram): `card_battle_*` (inclui `card_battle_sticker_stats`),
`user_league*`, `user_events`/`user_event_rsvps`, `season_recruitment_v1_referrals`, `radio_likes`,
`event_dismissed_banners`, `feed_gif_favorites`, `media_assets` (biblioteca do painel antigo; as imagens já estão em `/media`).

**Linhas por etapa (principais):** contas 171 / 176 / 178 / 20 · perfis 171 `profiles`, 253 `user_follows`, 442
`user_consents`, 146 `email_unsubscribe_tokens`, 128 `blocked_email_domains` (+ 292 do onboarding para o arquivo) ·
economia 854 `check_ins`, 141 `user_streaks`, 837 `xp_ledger`, 350 `rubi_ledger`, 349 `level_reward_claims` · coleção
2.235 `user_stickers`, 3.360 `gacha_pulls`, 871 `user_achievements`, 2.008 `user_quest_slots`, 5.101
`leaderboard_snapshots`, catálogos (31 molduras, 14 emblemas, 102 conquistas, 76 missões) · social 10.557
`notifications`, 2.521 `post_reads`, 338 `chat_messages`, 370 `anime_favorites` · arquivo 26 tabelas do quarto e pets,
3 de clãs. Contagem exata por tabela: aba **Pacote** de `/admin/importacao` (ou `inventario.tsv` no pacote).

**Mapa de colunas de `profiles` (62):**
- `profiles` (017): `id`, `username`, `display_name`, `avatar_url`, `cover_url`, `background_url`, `bio`,
  `personal_bio`, `birthdate`, `gender`, `location`, `preferred_lang`, `dm_privacy`, `hide_profile_visits`,
  `showcase_achievement_id`, `marketing_opt_in`, `cookie_consent`, `tos_accepted_version`, `tos_accepted_at`,
  `privacy_accepted_version`, `privacy_accepted_at`, `banned_until`, `ban_reason`, `username_changed_at`,
  `last_seen_at`, `last_checked_updates`, `created_at`, `updated_at`.
- `wallets` (019): `ap_coins`, `rubis`, `xp`, `level`, `streak_days`, `last_check_in`, `max_streak_days`,
  `streak_saves`, `bought_streak_saves`, `xp_boost_until`, `premium_until`, `premium_plan`, `last_free_reroll_on`,
  `total_coins_earned`, `total_rubis_spent`, `weekly_xp`, `weekly_coins`, `weekly_period_start`, `monthly_xp`,
  `monthly_coins`, `monthly_period_start`, `last_monthly_boost_on`.
- `user_equipped` (020): `equipped_frame_id`, `equipped_name_color`, `equipped_nick_emblem`,
  `equipped_custom_emblem_id`, `equipped_custom_emblem_ids`.
- `profiles.legado` (JSON): `favorite_track_id` (a rádio saiu), `forum_karma`, `forum_signature`, `forum_name_color`,
  `cla` (guardados por fidelidade, sem uso).
- Descartadas: `office_look`, `office_hours` (o escritório saiu).
