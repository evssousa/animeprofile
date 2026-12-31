-- 094: reivindicações de direitos autorais do YouTube nos vídeos longos (docs/plano-reivindicacoes.md, 2026-12-31).
-- `fontes`: mapa de onde veio cada trecho da imagem e do som da última montagem; `reivindicacoes`: as que o dono registrou.
ALTER TABLE video_longos ADD COLUMN fontes JSON NULL AFTER captions, ADD COLUMN reivindicacoes JSON NULL AFTER fontes;

-- Trailers e canais que já bloquearam um vídeo: a próxima montagem evita (imagem) ou tira o som.
CREATE TABLE IF NOT EXISTS video_fontes_bloqueadas (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  youtube_id VARCHAR(20)  NULL,
  canal      VARCHAR(120) NULL,
  bloqueia   ENUM('imagem','som','tudo') NOT NULL,
  motivo     VARCHAR(200) NULL,
  longo_id   INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_vfb_yt (youtube_id),
  KEY ix_vfb_canal (canal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
