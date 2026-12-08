-- 039: base da personalização (docs/plano-loja-personalizacao.md). Tipos novos no mesmo catálogo; posse e equipado genéricos.
ALTER TABLE cosmetic_items
  MODIFY kind VARCHAR(12) CHARACTER SET ascii NOT NULL,
  ADD COLUMN available_from DATETIME(3) NULL AFTER promo_until,
  ADD COLUMN available_until DATETIME(3) NULL AFTER available_from;

CREATE TABLE IF NOT EXISTS user_cosmetics (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(12) CHARACTER SET ascii NOT NULL,
  item_id VARCHAR(64) CHARACTER SET ascii NOT NULL,
  price_paid INT NOT NULL DEFAULT 0,
  unlocked_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, kind, item_id),
  KEY user_cosmetics_item (kind, item_id),
  CONSTRAINT user_cosmetics_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_slots (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  slot VARCHAR(12) CHARACTER SET ascii NOT NULL,
  item_id VARCHAR(64) CHARACTER SET ascii NOT NULL,
  expires_at DATETIME(3) NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, slot),
  CONSTRAINT user_slots_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
