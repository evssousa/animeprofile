-- 085: de qual anúncio veio cada cadastro (docs/plano-divulgacao-instagram.md, fatia 1). Só colunas e tabelas novas.
SET NAMES utf8mb4;

ALTER TABLE signup_requests ADD COLUMN campaign VARCHAR(40) CHARACTER SET ascii NULL;
ALTER TABLE users ADD COLUMN signup_campaign VARCHAR(40) CHARACTER SET ascii NULL, ADD KEY users_signup_campaign (signup_campaign, created_at);

-- Pedidos por dia: os de signup_requests são apagados em 48 h.
CREATE TABLE IF NOT EXISTS campaign_signups (
  day      DATE NOT NULL,
  code     VARCHAR(40) CHARACTER SET ascii NOT NULL,
  requests INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (day, code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- O que o painel guarda de cada peça (o catálogo em si fica no código).
CREATE TABLE IF NOT EXISTS promo_pieces (
  code         VARCHAR(40) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  files        TEXT NULL,
  caption      TEXT NULL,
  status       VARCHAR(16) NOT NULL DEFAULT 'sem_arquivo',
  spend_cents  INT UNSIGNED NOT NULL DEFAULT 0,
  permalink    VARCHAR(255) NULL,
  media_id     VARCHAR(64) NULL,
  container_id VARCHAR(64) NULL,
  error        TEXT NULL,
  published_at DATETIME NULL,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
