-- 029: economia, etapa 2 (docs/plano-economia-etapa2.md). Valores editáveis no painel Custos (nunca no código),
-- operações com chave única (idempotência) e extrato único das carteiras. As tabelas importadas (xp_ledger,
-- rubi_ledger, check_ins...) continuam como histórico; check_ins segue recebendo os check-ins novos.
CREATE TABLE IF NOT EXISTS economy_config (
  `key` VARCHAR(60) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  value_int INT NOT NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  updated_by VARCHAR(40) NULL                       -- 'admin' (variáveis) ou id da conta
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS economy_config_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `key` VARCHAR(60) CHARACTER SET ascii NOT NULL,
  old_value INT NULL,
  new_value INT NOT NULL,
  admin_id VARCHAR(40) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY economy_config_log_key (`key`, created_at),
  KEY economy_config_log_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Uma linha por operação que dá ou tira algo. idem_key repetida = devolve o resultado guardado, não paga de novo.
CREATE TABLE IF NOT EXISTS economy_ops (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(24) NOT NULL,                        -- checkin|save_compra|pacote|evoluir|nivel|album_completo|album_quase|admin
  idem_key VARCHAR(160) CHARACTER SET ascii NOT NULL,
  result TEXT NULL,                                 -- JSON da resposta (texto: MariaDB não aceita CAST AS JSON)
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY economy_ops_idem (idem_key),
  KEY economy_ops_user (user_id, kind, created_at),
  CONSTRAINT economy_ops_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Extrato único: cada linha é uma moeda de uma operação.
CREATE TABLE IF NOT EXISTS wallet_ledger (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  op_id BIGINT UNSIGNED NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  currency VARCHAR(6) CHARACTER SET ascii NOT NULL, -- ap|rubi|xp|save
  delta INT NOT NULL,
  balance_after BIGINT NOT NULL,
  source VARCHAR(30) NOT NULL,                      -- checkin|checkin_bau|checkin_marco|save_compra|save_uso|save_ganho|pacote|album_completo|nivel|admin
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY wallet_ledger_user (user_id, created_at),
  KEY wallet_ledger_op (op_id),
  KEY wallet_ledger_source (source, created_at),
  CONSTRAINT wallet_ledger_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT wallet_ledger_currency_chk CHECK (currency IN ('ap','rubi','xp','save'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE check_ins
  ADD COLUMN milestone_coins INT NOT NULL DEFAULT 0 AFTER chest_rubis,
  ADD COLUMN saves_used INT NOT NULL DEFAULT 0 AFTER milestone_coins,
  ADD COLUMN op_id BIGINT UNSIGNED NULL AFTER saves_used;

ALTER TABLE notifications
  ADD COLUMN link VARCHAR(300) NULL AFTER message,
  ADD KEY notifications_created (created_at);

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('checkin.base_coins', 50), ('checkin.coins_por_dia', 10), ('checkin.base_xp', 25), ('checkin.xp_por_dia', 5),
  ('checkin.max_sequencia', 365), ('checkin.marco30_coins', 500), ('checkin.marco365_coins', 5000),
  ('checkin.virada_hora', 12), ('checkin.corte_importacao', 20261116),
  ('bau.comum_bp', 6000), ('bau.bom_bp', 2500), ('bau.incomum_bp', 1490), ('bau.raro_bp', 8),
  ('bau.comum_coins', 20), ('bau.bom_xp', 10), ('bau.incomum_coins', 15), ('bau.incomum_xp', 8),
  ('bau.raro_coins', 200), ('bau.lendario_coins', 500),
  ('save.custo_rubis', 1),
  ('premium.mult_bronze_pct', 150), ('premium.mult_prata_pct', 200), ('premium.mult_ouro_pct', 300),
  ('premium.saves_sem_plano', 1), ('premium.saves_bronze', 1), ('premium.saves_prata', 2), ('premium.saves_ouro', 3),
  ('pacote.ap1', 300), ('pacote.ap10', 2700), ('pacote.album1', 500), ('pacote.album3', 1400),
  ('pacote.rubi5_raro', 2), ('pacote.rubi5_epico', 5), ('pacote.rubi_album1', 1), ('pacote.limite_minuto', 20),
  ('sorteio.peso_comum', 60), ('sorteio.peso_raro', 28), ('sorteio.peso_epico', 10), ('sorteio.peso_lendario', 2),
  ('sorteio.dourado_bp', 50), ('sorteio.fig_dia_pct', 20),
  ('sorteio.rubi_album_raro', 70), ('sorteio.rubi_album_epico', 22), ('sorteio.rubi_album_lendario', 8),
  ('destaque.desconto_min', 10), ('destaque.desconto_max', 50),
  ('album.completo_base_coins', 150), ('album.completo_coins_por_fig', 10), ('album.completo_bonus_coins', 100),
  ('album.completo_base_xp', 200), ('album.completo_xp_por_fig', 15), ('album.quase_max', 3),
  ('evolucao.custo_1', 3), ('evolucao.custo_2', 10), ('evolucao.custo_3', 25), ('evolucao.custo_4', 50), ('evolucao.custo_5', 100);
