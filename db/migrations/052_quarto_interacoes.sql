-- 052: Quarto Otaku social (docs/plano-quarto-otaku-social.md): interações entre bonecos no estilo Buddypoke
-- (abraço, toca aqui, cutucar...) e as missões de interagir. Só cria tabela e insere missões; não mexe em dados.
CREATE TABLE IF NOT EXISTS room_interactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  from_user CHAR(36) CHARACTER SET ascii NOT NULL,
  to_user CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(16) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  seen_at DATETIME(3) NULL,
  KEY idx_ri_para (to_user, created_at),
  KEY idx_ri_de (from_user, created_at),
  KEY idx_ri_par (from_user, to_user, created_at),
  CONSTRAINT fk_ri_de FOREIGN KEY (from_user) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ri_para FOREIGN KEY (to_user) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Missões de interagir (o evento `interagir_quarto` conta 1 vez por pessoa por dia). Diárias: 150 de 150 AP/dia.
INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('d_interagir_2', 'interagir_quarto', 'diaria', 2, 10, 5, 'Interaja com 2 pessoas', 'Abraço, toca aqui, cutucada: vale qualquer interação no perfil de alguém.', '/quartos', 48, 1, NULL),
  ('u_interagir_1', 'interagir_quarto', 'unica', 1, 20, 10, 'Faça sua primeira interação', 'Visite o perfil de alguém e mande um oi pelo seu boneco.', '/quartos', 225, 1, NULL),
  ('u_interagir_25', 'interagir_quarto', 'unica', 25, 120, 60, 'Interaja 25 vezes', 'Uma por pessoa por dia conta.', '/quartos', 226, 1, NULL);
