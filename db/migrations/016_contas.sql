-- 016: contas (docs/plano-contas-fase2.md). IDs do Supabase mantidos. Sem login nesta fase:
-- nada aqui é lido por /login, getViewer ou páginas públicas.
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  email VARCHAR(255) NOT NULL,                 -- minúsculo, sem espaços
  email_confirmed_at DATETIME(3) NULL,
  password_hash VARCHAR(255) NULL,             -- bcrypt do Supabase ($2a$/$2b$/$2y$); NULL = só Google
  status VARCHAR(12) NOT NULL DEFAULT 'ativo',
  status_reason VARCHAR(500) NULL,
  suspended_until DATETIME(3) NULL,
  terms_version VARCHAR(20) NULL,
  terms_accepted_at DATETIME(3) NULL,
  origin VARCHAR(10) NOT NULL DEFAULT 'novo',
  imported_at DATETIME(3) NULL,
  old_last_sign_in_at DATETIME(3) NULL,
  last_login_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  edited_at DATETIME(3) NULL,
  UNIQUE KEY users_email (email),
  KEY users_status (status),
  CONSTRAINT users_status_chk CHECK (status IN ('ativo','suspenso','desativado','excluido')),
  CONSTRAINT users_origin_chk CHECK (origin IN ('supabase','novo'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_identities (
  id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  provider VARCHAR(20) NOT NULL,
  provider_id VARCHAR(255) NOT NULL,
  email VARCHAR(255) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_sign_in_at DATETIME(3) NULL,
  imported_at DATETIME(3) NULL,
  UNIQUE KEY user_identities_provider (provider, provider_id),
  KEY user_identities_user (user_id),
  CONSTRAINT user_identities_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Só papéis especiais; "usuário comum" é a ausência de linha.
CREATE TABLE IF NOT EXISTS user_roles (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  role VARCHAR(12) NOT NULL,
  granted_by CHAR(36) CHARACTER SET ascii NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  imported_at DATETIME(3) NULL,
  PRIMARY KEY (user_id, role),
  CONSTRAINT user_roles_role_chk CHECK (role IN ('admin','moderator','author')),
  CONSTRAINT user_roles_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_log (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  admin_id CHAR(36) CHARACTER SET ascii NULL,  -- NULL = admin das variáveis ADMIN_*
  target_user_id CHAR(36) CHARACTER SET ascii NULL,
  action VARCHAR(40) NOT NULL,                 -- 'importar' nesta fase; papéis/suspensões na Parte B
  detail TEXT NULL,
  reason VARCHAR(500) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY admin_log_target (target_user_id, created_at),
  KEY admin_log_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Espelho: bonificações dadas pelo painel antigo (aparece na ficha do usuário).
CREATE TABLE IF NOT EXISTS admin_grant_log (
  id CHAR(36) CHARACTER SET ascii NOT NULL,
  admin_id CHAR(36) CHARACTER SET ascii NOT NULL,
  target_user_id CHAR(36) CHARACTER SET ascii NULL,
  kind VARCHAR(40) NOT NULL,
  amount INT NULL,
  detail TEXT NULL,
  reason TEXT NULL,
  affected INT NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  imported_at DATETIME(3) NULL,
  PRIMARY KEY (id),
  KEY admin_grant_log_admin_id (admin_id),
  KEY admin_grant_log_target_user_id (target_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
