-- 053: Quarto Otaku, laços e loja de móveis (docs/plano-quarto-lacos-loja.md). Cria a tabela de laços entre duplas e
-- insere missões únicas (as diárias já estão no teto de 150 AP/dia). Não mexe em dados existentes.
CREATE TABLE IF NOT EXISTS room_bonds (
  user_a CHAR(36) CHARACTER SET ascii NOT NULL,        -- o menor id da dupla
  user_b CHAR(36) CHARACTER SET ascii NOT NULL,        -- o maior
  points INT UNSIGNED NOT NULL DEFAULT 0,
  level TINYINT UNSIGNED NOT NULL DEFAULT 0,           -- último nível pago (o prêmio sai uma vez por nível)
  streak SMALLINT UNSIGNED NOT NULL DEFAULT 0,         -- dias seguidos em que os dois interagiram
  streak_day DATE NULL,                                -- último dia que fechou a sequência
  best_streak SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  last_a DATE NULL,                                    -- último dia em que A mandou para B
  last_b DATE NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_a, user_b),
  KEY idx_rb_b (user_b),
  CONSTRAINT fk_rb_a FOREIGN KEY (user_a) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_rb_b FOREIGN KEY (user_b) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('u_movel_1', 'comprar_movel', 'unica', 1, 30, 15, 'Compre seu primeiro móvel', 'Na loja do quarto, em Decorar.', '/quarto/decorar', 227, 1, NULL),
  ('u_movel_5', 'comprar_movel', 'unica', 5, 80, 40, 'Tenha 5 móveis diferentes', 'Conta cada móvel diferente comprado na loja do quarto.', '/quarto/decorar', 228, 1, NULL),
  ('u_laco_3', 'subir_laco', 'unica', 3, 60, 30, 'Suba 3 laços de nível', 'Interaja com as mesmas pessoas: o laço sobe e libera interações novas.', '/quarto', 229, 1, NULL);
