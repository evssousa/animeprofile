-- 092: conquistas voltam a ser entregues (docs/plano-conquistas.md). `mission_events` é limpa aos 35 dias; o que já contou fica somado aqui.
CREATE TABLE IF NOT EXISTS achievement_counters (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(40) NOT NULL,
  n INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, kind),
  CONSTRAINT fk_achievement_counters_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Estas duas datas mudam a cada ano (o código calcula); o texto não pode dizer um dia fixo.
UPDATE achievements SET description = REPLACE(description, ' (10/05)', '') WHERE slug = 'dia_maes_otaku';
UPDATE achievements SET description = REPLACE(description, ' (27/11)', '') WHERE slug = 'black_friday_otaku';
