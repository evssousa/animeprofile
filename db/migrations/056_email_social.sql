-- 056: e-mail de retorno do Quarto e dos amigos (docs/plano-quarto-amizades-retorno.md, fatia 4). Consentimento próprio
-- (desligado por padrão) e um código de descadastro por conta. Não mexe nos consentimentos nem nos links antigos.
ALTER TABLE profiles ADD COLUMN social_email_opt_in TINYINT(1) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS email_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  purpose VARCHAR(20) NOT NULL,
  token VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY email_tokens_token (token),
  UNIQUE KEY email_tokens_user (user_id, purpose),
  CONSTRAINT email_tokens_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
