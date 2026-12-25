-- 075: Quarto Otaku 2 (docs/plano-quarto-otaku-2.md). Itens de época, cor livre nos móveis, estilos comprados e missões únicas.
-- `season`: época em que o item fica à venda (app/lib/mundo/epocas.ts); NULL = o ano todo. Quem comprou usa sempre.
ALTER TABLE world_items ADD COLUMN season VARCHAR(20) CHARACTER SET ascii NULL, ADD KEY idx_world_items_loja (status, kind, season);
UPDATE world_items SET free_colors = 1 WHERE kind = 'movel' AND format = 'partes' AND free_colors = 0;

-- O que não é peça nem roupa: piso, papel de parede, clima e tamanho do quarto ("piso:tatami", "tamanho:14").
CREATE TABLE IF NOT EXISTS world_unlocks (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  code VARCHAR(40) CHARACTER SET ascii NOT NULL,
  price INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, code),
  CONSTRAINT fk_world_unlocks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('u_roupa_1', 'comprar_roupa', 'unica', 1, 30, 15, 'Compre a primeira roupa do boneco', 'Em Avatar, prove e compre o que ficar bom.', '/quarto/avatar', 230, 1, NULL),
  ('u_roupa_5', 'comprar_roupa', 'unica', 5, 80, 40, 'Tenha 5 roupas diferentes', 'Conta cada roupa ou acessório diferente comprado para o boneco.', '/quarto/avatar', 231, 1, NULL),
  ('u_epoca_1', 'comprar_epoca', 'unica', 1, 40, 20, 'Compre um item de época', 'Natal, Halloween, Festa Junina: cada época tem os seus, e só são vendidos nela.', '/quarto/decorar?aba=loja', 232, 1, NULL);
