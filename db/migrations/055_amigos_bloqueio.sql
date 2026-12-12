-- 055: Seguir, amigos e bloqueio (docs/plano-quarto-amizades-retorno.md, fatia 2). Seguir usa a user_follows que já existe
-- (017). Aqui entram o bloqueio, quem pode interagir comigo, o limite de seguidas por dia, as missões de amizade e o
-- interruptor do sistema "amigos" (nasce desligado). Não mexe em dados existentes.
CREATE TABLE IF NOT EXISTS user_blocks (
  blocker_id CHAR(36) CHARACTER SET ascii NOT NULL,
  blocked_id CHAR(36) CHARACTER SET ascii NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (blocker_id, blocked_id),
  KEY user_blocks_blocked_id (blocked_id),
  CONSTRAINT user_blocks_blocker_fk FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT user_blocks_blocked_fk FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE profiles ADD COLUMN interact_privacy VARCHAR(10) NOT NULL DEFAULT 'todos';

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES ('social.seguir_limite_dia', 60);

INSERT IGNORE INTO system_config (name, value) VALUES ('sistema.amigos', '{"admin":false,"todos":false}');

INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('u_amigo_1', 'fazer_amigo', 'unica', 1, 30, 15, 'Faça seu primeiro amigo', 'Amizade é seguir um ao outro. Siga de volta quem te segue.', NULL, 240, 1, NULL),
  ('u_amigos_5', 'fazer_amigo', 'unica', 5, 80, 40, 'Tenha 5 amigos', 'Cinco pessoas que você segue e que te seguem.', NULL, 250, 1, NULL);
