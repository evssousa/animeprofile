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
