-- 023: quarto otaku 3D, avatar e base do "mundo" (docs/plano-quarto-otaku.md).
CREATE TABLE IF NOT EXISTS world_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(60) NOT NULL,
  name VARCHAR(80) NOT NULL,
  kind VARCHAR(10) NOT NULL,                        -- movel | vestivel (depois: emote, pet)
  slot VARCHAR(10) NULL,                            -- vestivel: cabelo | cabeca | rosto | cima | baixo | inteiro | calcado | pescoco | costas | mao
  category VARCHAR(20) NOT NULL,                    -- movel: cama | mesa | cadeira | sofa | estante | colecao | tapete | luz | planta | eletronico | decoracao | poster | parede
  collection VARCHAR(40) NULL,                      -- tema otaku: escola | ninja | festival | idol | mecha | magia | cafe | ...
  placement VARCHAR(8) NULL,                        -- movel: chao | parede
  w TINYINT UNSIGNED NOT NULL DEFAULT 1,
  d TINYINT UNSIGNED NOT NULL DEFAULT 1,
  h TINYINT UNSIGNED NOT NULL DEFAULT 1,
  surface_h DECIMAL(4,2) NULL,
  small TINYINT(1) NOT NULL DEFAULT 0,
  free_colors TINYINT(1) NOT NULL DEFAULT 0,        -- o usuário pinta cor1..cor3
  format VARCHAR(8) NOT NULL DEFAULT 'partes',      -- partes | glb (glb: entrega 4)
  model MEDIUMTEXT NOT NULL,                        -- JSON (texto)
  model_url VARCHAR(500) NULL,
  image_url VARCHAR(500) NULL,
  thumb_url VARCHAR(500) NULL,
  price INT UNSIGNED NOT NULL DEFAULT 0,
  currency VARCHAR(6) NOT NULL DEFAULT 'coins',     -- coins | rubis
  status VARCHAR(8) NOT NULL DEFAULT 'draft',       -- draft | active | hidden
  starter TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_world_items_slug (slug),
  KEY idx_world_items_lista (kind, status, category, sort_order),
  KEY idx_world_items_slot (kind, slot, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS places (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NULL,        -- NULL = lugar do painel (teste, modelo, público)
  kind VARCHAR(8) NOT NULL DEFAULT 'quarto',        -- quarto | teste | modelo | publico
  slug VARCHAR(60) NULL,                            -- só lugares públicos (futuro)
  name VARCHAR(60) NOT NULL DEFAULT 'Meu quarto',
  w TINYINT UNSIGNED NOT NULL DEFAULT 10,
  d TINYINT UNSIGNED NOT NULL DEFAULT 10,
  walls VARCHAR(20) NOT NULL DEFAULT 'fundo,esq',
  style TEXT NULL,                                  -- JSON: cores do chão e das paredes, luz (dia/tarde/noite)
  version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_places_slug (slug),
  KEY idx_places_user (user_id, kind),
  CONSTRAINT fk_places_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS place_pieces (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  place_id BIGINT UNSIGNED NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  surface VARCHAR(12) NOT NULL DEFAULT 'chao',      -- chao | parede_fundo | parede_esq | sobre
  x TINYINT UNSIGNED NOT NULL,
  y TINYINT UNSIGNED NOT NULL,
  rot TINYINT UNSIGNED NOT NULL DEFAULT 0,
  variant TINYINT UNSIGNED NOT NULL DEFAULT 0,
  colors VARCHAR(30) NULL,                          -- "#rrggbb,#rrggbb,#rrggbb" quando free_colors
  KEY idx_place_pieces_place (place_id),
  KEY idx_place_pieces_item (item_id),
  CONSTRAINT fk_place_pieces_place FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE,
  CONSTRAINT fk_place_pieces_item FOREIGN KEY (item_id) REFERENCES world_items(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS avatars (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NULL,        -- NULL = boneco de teste do painel
  look TEXT NOT NULL,                               -- JSON do visual (base + slots)
  version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_avatars_user (user_id),
  CONSTRAINT fk_avatars_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
