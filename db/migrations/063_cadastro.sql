-- 063: cadastro de contas novas (docs/plano-cadastro.md). Pedido em signup_requests; a conta nasce em users ao confirmar o e-mail.
CREATE TABLE IF NOT EXISTS signup_requests (
  id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  token_hash CHAR(64) CHARACTER SET ascii NOT NULL,
  email VARCHAR(255) NOT NULL,
  email_canon VARCHAR(255) NOT NULL,
  username VARCHAR(40) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  marketing TINYINT(1) NOT NULL DEFAULT 0,
  ref_code VARCHAR(20) NULL,
  redirect VARCHAR(200) NULL,
  ip_hash CHAR(16) CHARACTER SET ascii NOT NULL,
  terms_version VARCHAR(20) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  sent_at DATETIME(3) NULL,
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  user_id CHAR(36) CHARACTER SET ascii NULL,
  UNIQUE KEY signup_requests_token (token_hash),
  KEY signup_requests_email (email_canon, created_at),
  KEY signup_requests_ip (ip_hash, created_at),
  KEY signup_requests_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE users
  ADD COLUMN email_canon VARCHAR(255) NULL AFTER email,
  ADD COLUMN signup_ip_hash CHAR(16) CHARACTER SET ascii NULL AFTER origin,
  ADD KEY users_email_canon (email_canon),
  ADD KEY users_origin_created (origin, created_at);

-- Canônico das contas que já existem (mesma regra de emailCanonico: Gmail sem pontos e sem +tag; outros só sem +tag).
UPDATE users SET email_canon = CASE
  WHEN LOWER(SUBSTRING_INDEX(email, '@', -1)) IN ('gmail.com', 'googlemail.com')
    THEN CONCAT(REPLACE(SUBSTRING_INDEX(SUBSTRING_INDEX(LOWER(email), '@', 1), '+', 1), '.', ''), '@gmail.com')
  ELSE CONCAT(SUBSTRING_INDEX(SUBSTRING_INDEX(LOWER(email), '@', 1), '+', 1), '@', SUBSTRING_INDEX(LOWER(email), '@', -1))
END WHERE email_canon IS NULL;

INSERT IGNORE INTO system_config (name, value) VALUES ('sistema.cadastro', '{"admin":false,"todos":false}');

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('cadastro.teto_dia', 100),
  ('cadastro.teto_hora', 30),
  ('cadastro.ip_hora', 3),
  ('cadastro.ip_dia', 6),
  ('cadastro.email_hora', 3);
