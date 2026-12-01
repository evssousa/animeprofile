-- 026: quarto otaku, entrega 6 (docs/plano-quarto-otaku.md): visitas, curtidas, vitrine e denúncias.
ALTER TABLE places
  ADD COLUMN visibility VARCHAR(8) NOT NULL DEFAULT 'publico' AFTER status,   -- quarto do usuário: publico | privado (amigos: depois)
  ADD COLUMN thumb_at DATETIME(3) NULL AFTER thumb_url,                       -- quando a foto foi tirada (aba "Novos")
  ADD COLUMN featured_at DATETIME(3) NULL AFTER sort_order,                   -- escolhido pela equipe (vitrine)
  ADD COLUMN hidden_at DATETIME(3) NULL AFTER featured_at,                    -- escondido pela equipe: sem visitas nem vitrine
  ADD COLUMN hidden_reason VARCHAR(200) NULL AFTER hidden_at,                 -- o dono vê este texto
  ADD KEY idx_places_vitrine (kind, visibility, hidden_at, thumb_at);

CREATE TABLE IF NOT EXISTS place_likes (
  place_id BIGINT UNSIGNED NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (place_id, user_id),
  KEY idx_place_likes_recentes (place_id, created_at),
  KEY idx_place_likes_user (user_id, created_at),
  CONSTRAINT fk_place_likes_place FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE,
  CONSTRAINT fk_place_likes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Denúncias da comunidade (genérica: quarto agora; comentario, blog_post, perfil depois).
CREATE TABLE IF NOT EXISTS reports (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  target_type VARCHAR(16) NOT NULL,                   -- quarto
  target_id VARCHAR(40) NOT NULL,                     -- quarto: places.id
  reporter_id CHAR(36) CHARACTER SET ascii NOT NULL,
  reason VARCHAR(16) NOT NULL,                        -- ofensivo | curtidas | outro
  note VARCHAR(300) NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'aberta',       -- aberta | resolvida | descartada
  resolved_by VARCHAR(40) NULL,                       -- 'admin' (variáveis) ou id do usuário da equipe (Parte B)
  resolved_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_reports_um (target_type, target_id, reporter_id),
  KEY idx_reports_fila (status, created_at),
  KEY idx_reports_alvo (target_type, target_id, status),
  CONSTRAINT fk_reports_user FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
