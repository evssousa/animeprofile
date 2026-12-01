-- 025: quarto otaku, entrega 5 (docs/plano-quarto-otaku.md): inventário do mundo e retrato do boneco.
-- O kit inicial (world_items.starter = 1) não entra aqui: é sempre disponível, sem limite de cópias.
CREATE TABLE IF NOT EXISTS world_inventory (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  qty SMALLINT UNSIGNED NOT NULL DEFAULT 1,           -- cópias que o usuário tem (roupa: 1)
  source VARCHAR(12) NOT NULL DEFAULT 'painel',       -- última origem: painel | loja | evento | compensacao
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, item_id),
  KEY idx_world_inventory_item (item_id),
  CONSTRAINT fk_world_inventory_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_world_inventory_item FOREIGN KEY (item_id) REFERENCES world_items(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE avatars
  ADD COLUMN face_url VARCHAR(500) NULL AFTER look;   -- retrato do rosto (/media/mundo/...), tirado ao salvar o boneco
