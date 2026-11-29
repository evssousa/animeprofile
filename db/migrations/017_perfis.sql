-- 017: perfis e espelhos da etapa Perfis (docs/plano-contas-fase2.md). Colunas com os nomes do site antigo.
-- Saldos (ap_coins, rubis, xp, level, sequência, premium...) vão para wallets (019) e os itens equipados para
-- user_equipped (020). Colunas sem destino definido ficam em profiles.legado (JSON), para nada se perder.
CREATE TABLE IF NOT EXISTS profiles (
  id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  username VARCHAR(40) NULL,                   -- até 28 no antigo; a regra nova (até 20) vale na Parte B
  display_name VARCHAR(100) NULL,
  avatar_url VARCHAR(600) NULL,                -- /media/perfil/... depois da importação
  cover_url VARCHAR(600) NULL,
  background_url VARCHAR(600) NULL,
  bio TEXT NULL,
  personal_bio TEXT NULL,
  birthdate DATE NULL,
  gender VARCHAR(20) NULL,
  location VARCHAR(100) NULL,
  preferred_lang VARCHAR(5) NULL,
  dm_privacy VARCHAR(12) NULL,
  hide_profile_visits TINYINT(1) NOT NULL DEFAULT 0,
  showcase_achievement_id CHAR(36) CHARACTER SET ascii NULL,
  marketing_opt_in TINYINT(1) NOT NULL DEFAULT 0,
  cookie_consent JSON NULL,
  tos_accepted_version VARCHAR(20) NULL,
  tos_accepted_at DATETIME(3) NULL,
  privacy_accepted_version VARCHAR(20) NULL,
  privacy_accepted_at DATETIME(3) NULL,
  banned_until DATETIME(3) NULL,
  ban_reason TEXT NULL,
  username_changed_at DATETIME(3) NULL,
  last_seen_at DATETIME(3) NULL,
  last_checked_updates DATETIME(3) NULL,
  onboarding_done_at DATETIME(3) NULL,
  legado JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NULL,
  imported_at DATETIME(3) NULL,
  edited_at DATETIME(3) NULL,
  UNIQUE KEY profiles_username (username),
  CONSTRAINT profiles_user_fk FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_follows (
  follower_id CHAR(36) CHARACTER SET ascii NOT NULL,
  following_id CHAR(36) CHARACTER SET ascii NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  imported_at DATETIME(3) NULL,
  PRIMARY KEY (follower_id, following_id),
  KEY user_follows_following_id (following_id),
  CONSTRAINT user_follows_follower_fk FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT user_follows_following_fk FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sem IP e sem navegador (minimização; o pacote não traz essas colunas).
CREATE TABLE IF NOT EXISTS user_consents (
  id CHAR(36) CHARACTER SET ascii NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  purpose VARCHAR(60) NOT NULL,
  granted TINYINT(1) NOT NULL,
  version VARCHAR(40) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  imported_at DATETIME(3) NULL,
  PRIMARY KEY (id),
  KEY user_consents_user_id (user_id, purpose),
  CONSTRAINT user_consents_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Links de descadastro já enviados continuam valendo (obrigação legal). Por e-mail, sem FK.
CREATE TABLE IF NOT EXISTS email_unsubscribe_tokens (
  id CHAR(36) CHARACTER SET ascii NOT NULL,
  token VARCHAR(191) NOT NULL,
  email VARCHAR(191) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  used_at DATETIME(3) NULL,
  imported_at DATETIME(3) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY email_unsubscribe_tokens_email (email),
  UNIQUE KEY email_unsubscribe_tokens_token (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_push_tokens (
  id CHAR(36) CHARACTER SET ascii NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  token VARCHAR(191) NOT NULL,
  platform VARCHAR(20) NOT NULL DEFAULT 'web',
  user_agent TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_seen_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  imported_at DATETIME(3) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY user_push_tokens_token (token),
  KEY user_push_tokens_user_id (user_id),
  CONSTRAINT user_push_tokens_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_taste_prefs (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  animes JSON NOT NULL,
  genres JSON NOT NULL,
  skipped TINYINT(1) NOT NULL DEFAULT 0,
  completed_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  imported_at DATETIME(3) NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT user_taste_prefs_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Base da tela Segurança (Parte B).
CREATE TABLE IF NOT EXISTS blocked_email_domains (
  domain VARCHAR(191) NOT NULL,
  reason TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  imported_at DATETIME(3) NULL,
  PRIMARY KEY (domain)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
