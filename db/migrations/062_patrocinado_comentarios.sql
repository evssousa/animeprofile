-- 062: comentários da matéria patrocinada à escolha do anunciante (docs/plano-extras-patrocinado.md).
SET NAMES utf8mb4;
ALTER TABLE sponsored_orders
  ADD COLUMN comments        ENUM('fechados','abertos') NOT NULL DEFAULT 'fechados' AFTER video_url,
  ADD COLUMN comments_locked TINYINT(1) NOT NULL DEFAULT 0 AFTER comments;
