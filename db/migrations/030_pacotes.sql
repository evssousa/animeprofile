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
