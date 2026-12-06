-- 028: login dos usuários (docs/plano-fechar-menus-e-abrir-usuarios.md). Abre em ondas pelo interruptor contas.abertura
-- (fechado | lista | todos). Começa fechado: nada muda para o público até o dono mexer em /admin/sistemas.
ALTER TABLE users ADD COLUMN released_at DATETIME(3) NULL AFTER last_login_at, ADD KEY users_released (released_at);

CREATE TABLE IF NOT EXISTS sessions (
  id CHAR(64) CHARACTER SET ascii NOT NULL PRIMARY KEY,      -- sha256 hex do token do cookie ap_session
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_seen_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  expires_at DATETIME(3) NOT NULL,
  ip_hash CHAR(16) CHARACTER SET ascii NULL,
  user_agent VARCHAR(160) NULL,
  KEY sessions_user (user_id),
  KEY sessions_expires (expires_at),
  CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ip_hash CHAR(16) CHARACTER SET ascii NOT NULL,
  ident_hash CHAR(16) CHARACTER SET ascii NOT NULL,
  ok TINYINT(1) NOT NULL DEFAULT 0,
  motivo VARCHAR(20) NULL,                                     -- credenciais|bloqueado|fechado|fora_da_lista|suspenso|sem_senha|senha_link
  user_id CHAR(36) CHARACTER SET ascii NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY login_attempts_ip (ip_hash, created_at),
  KEY login_attempts_ident (ident_hash, created_at),
  KEY login_attempts_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_tokens (
  id CHAR(64) CHARACTER SET ascii NOT NULL PRIMARY KEY,       -- sha256 hex do token do link
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(12) NOT NULL,                                   -- senha
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY auth_tokens_user (user_id, kind, created_at),
  CONSTRAINT auth_tokens_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NULL,                   -- sem FK: o registro fica mesmo se a conta sair
  to_masked VARCHAR(120) NOT NULL,                             -- jo***@gmail.com
  kind VARCHAR(20) NOT NULL,                                   -- senha|aviso_abertura|teste
  status VARCHAR(10) NOT NULL,                                 -- enviado|falhou|barrado
  error VARCHAR(300) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY email_log_created (created_at),
  KEY email_log_user (user_id, kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO system_config (name, value) VALUES ('contas.abertura', '{"modo":"fechado"}');
