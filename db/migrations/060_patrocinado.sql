-- 060: Anuncie e matérias patrocinadas (docs/plano-anuncie.md). Junta a 018+019+020+022 do respawnou, adaptadas:
-- posts.id é CHAR(36) ascii (UUID); chaves em system_config; categoria "Publicidade".
SET NAMES utf8mb4;

ALTER TABLE posts
  ADD COLUMN sponsor_order_id INT UNSIGNED NULL AFTER origin,
  ADD COLUMN sponsor_name     VARCHAR(120) NULL AFTER sponsor_order_id,   -- "Publicidade · <nome>"
  ADD COLUMN sponsored_until  DATETIME     NULL AFTER sponsor_name,       -- UTC; NULL = permanente
  ADD COLUMN sponsor_meta     JSON         NULL AFTER sponsored_until,    -- botão de ação / ficha (extras, depois)
  ADD KEY ix_posts_sponsor (sponsor_order_id);

CREATE TABLE IF NOT EXISTS sponsored_orders (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  token              CHAR(43)     NOT NULL,
  origin             ENUM('painel','site') NOT NULL DEFAULT 'painel',
  status             ENUM('aguardando_envio','em_analise','ajuste','aguardando_pagamento','pago','no_ar',
                          'encerrado','recusado','expirado','cancelado') NOT NULL DEFAULT 'aguardando_envio',
  contact_name       VARCHAR(120) NULL,
  contact_email      VARCHAR(190) NOT NULL,
  email_confirmed_at DATETIME     NULL,
  ip_hash            CHAR(64)     NULL,
  `lead`             JSON         NULL,
  admin_note         VARCHAR(1000) NULL,
  advertiser         VARCHAR(120) NULL,
  package            ENUM('pequena','maior','vitrine') NULL,
  duration           ENUM('6m','12m','perm') NULL,
  section            VARCHAR(20)  NULL,                  -- noticias | artigos
  publish_at         DATETIME     NULL,
  title              VARCHAR(200) NULL,
  body_text          MEDIUMTEXT   NULL,
  links              JSON         NULL,
  game               JSON         NULL,
  video_url          VARCHAR(300) NULL,
  extras             JSON         NULL,
  images             JSON         NULL,
  rights_ok          TINYINT(1)   NOT NULL DEFAULT 0,
  terms_at           DATETIME     NULL,
  submissions        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  submitted_at       DATETIME     NULL,
  check_result       JSON         NULL,
  decision_reasons   JSON         NULL,
  decision_note      VARCHAR(1000) NULL,
  decided_at         DATETIME     NULL,
  price_cents        INT UNSIGNED NULL,
  mp_preference_id   VARCHAR(80)  NULL,
  mp_init_point      VARCHAR(600) NULL,
  mp_pref_expires_at DATETIME     NULL,
  mp_payment_id      VARCHAR(40)  NULL,
  mp_status          VARCHAR(30)  NULL,
  paid_cents         INT UNSIGNED NULL,
  fee_cents          INT UNSIGNED NULL,
  paid_at            DATETIME     NULL,
  post_id            CHAR(36) CHARACTER SET ascii NULL,  -- mesmo tipo de posts.id
  live_until         DATETIME     NULL,
  reminded_at        DATETIME     NULL,
  link_expires_at    DATETIME     NOT NULL,
  closed_at          DATETIME     NULL,
  created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sponsored_token (token),
  UNIQUE KEY uq_sponsored_payment (mp_payment_id),
  KEY ix_sponsored_status (status, updated_at),
  KEY ix_sponsored_origin (origin, created_at),
  KEY ix_sponsored_email (contact_email, created_at),
  KEY ix_sponsored_ip (ip_hash, created_at),
  CONSTRAINT fk_sponsored_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sponsored_events (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id   INT UNSIGNED NULL,
  kind       VARCHAR(40)  NOT NULL,
  detail     JSON         NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_sponsored_events_order (order_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sponsored_payments (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id     INT UNSIGNED NOT NULL,
  kind         ENUM('inicial','prorrogacao','extra') NOT NULL,
  opcao        VARCHAR(10)  NULL,
  itens        JSON         NULL,
  price_cents  INT UNSIGNED NOT NULL,
  mp_order_id  VARCHAR(64)  NULL,
  checkout_url VARCHAR(600) NULL,
  expires_at   DATETIME     NULL,
  status       ENUM('pendente','pago','cancelado') NOT NULL DEFAULT 'pendente',
  paid_cents   INT UNSIGNED NULL,
  paid_at      DATETIME     NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sponsored_payments_mp (mp_order_id),
  KEY ix_sponsored_payments_order (order_id),
  KEY ix_sponsored_payments_paid (status, paid_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sponsored_boosts (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED NOT NULL,
  payment_id  INT UNSIGNED NULL,
  kind        VARCHAR(20)  NOT NULL,
  opcao       VARCHAR(10)  NOT NULL,
  price_cents INT UNSIGNED NOT NULL,
  starts_at   DATETIME     NOT NULL,
  ends_at     DATETIME     NULL,
  status      ENUM('agendado','cancelado') NOT NULL DEFAULT 'agendado',
  data        JSON         NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_boost_janela (kind, status, starts_at, ends_at),
  KEY ix_boost_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Categoria das patrocinadas (/categoria/publicidade). kind 'publi': nem notícia nem artigo, para o robô não usar.
-- UUID fixo para o código achar pelo slug.
INSERT IGNORE INTO categories (id, name, slug, kind, description)
VALUES ('5e0a1d2c-7b3f-4c60-9a1e-0d6f2b8c4e60', 'Publicidade', 'publicidade', 'publi',
        'Conteúdo pago por parceiros, sempre marcado como publicidade e revisado pela redação.');

-- Preços recomendados (docs/plano-anuncie.md, D9) e extras desligados; pedido pelo site ligado; mídia kit desligado.
INSERT IGNORE INTO system_config (name, value) VALUES
  ('sponsored_prices', '{"pacotes":{"pequena":1990,"maior":3990,"vitrine":2990},"duracoes":{"6m":0,"12m":990,"perm":1990},"prorrogacao":{"6m":990,"12m":1490,"perm":1990},"extrasAtivos":{"home_principal":false,"home_log":false,"lateral":false,"botao":false}}'),
  ('sponsored_selfservice', 'true'),
  ('media_kit_ativo', 'false');
