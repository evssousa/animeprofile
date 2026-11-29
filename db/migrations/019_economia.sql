-- 019: economia (docs/plano-contas-fase2.md, entrega 4). `wallets` = saldos que no antigo ficavam em profiles (uma
-- linha por conta, com os nomes do antigo). As demais são espelhos das tabelas do antigo (DDL gerado por
-- scripts/import/esquema-para-mysql.mjs e revisado: FK de dono em toda coluna user_id; rubi_purchases sem os códigos
-- PIX/QR de cobranças antigas e sem índices do Stripe, que saiu). Controles técnicos do antigo não vêm (decisoes.md).
CREATE TABLE IF NOT EXISTS wallets (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  ap_coins INT NOT NULL DEFAULT 0,
  rubis INT NOT NULL DEFAULT 0,
  xp INT NOT NULL DEFAULT 0,
  level INT NOT NULL DEFAULT 1,
  streak_days INT NOT NULL DEFAULT 0,
  last_check_in DATE NULL,
  max_streak_days INT NOT NULL DEFAULT 0,
  streak_saves INT NOT NULL DEFAULT 0,
  bought_streak_saves INT NOT NULL DEFAULT 0,
  xp_boost_until DATETIME(3) NULL,
  premium_until DATETIME(3) NULL,
  premium_plan VARCHAR(20) NULL,
  last_free_reroll_on DATE NULL,
  total_coins_earned BIGINT NOT NULL DEFAULT 0,
  total_rubis_spent INT NOT NULL DEFAULT 0,
  weekly_xp INT NOT NULL DEFAULT 0,
  weekly_coins INT NOT NULL DEFAULT 0,
  weekly_period_start DATE NULL,
  monthly_xp INT NOT NULL DEFAULT 0,
  monthly_coins INT NOT NULL DEFAULT 0,
  monthly_period_start DATE NULL,
  last_monthly_boost_on DATE NULL,
  imported_at DATETIME(3) NULL,
  edited_at DATETIME(3) NULL,
  KEY wallets_xp (xp),
  KEY wallets_premium (premium_until),
  CONSTRAINT wallets_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de check_ins
CREATE TABLE IF NOT EXISTS `check_ins` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `check_in_date` DATE NOT NULL,
  `streak_day` INT NOT NULL DEFAULT 1,
  `coins_earned` INT NOT NULL DEFAULT 0,
  `xp_earned` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `chest_tier` TEXT NULL,
  `chest_coins` INT NOT NULL DEFAULT 0,
  `chest_xp` INT NOT NULL DEFAULT 0,
  `chest_rubis` INT NOT NULL DEFAULT 0,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `check_ins_u1` (`user_id`, `check_in_date`),
  CONSTRAINT `check_ins_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_streaks
CREATE TABLE IF NOT EXISTS `user_streaks` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `current_streak` INT NOT NULL DEFAULT 0,
  `longest_streak` INT NOT NULL DEFAULT 0,
  `last_check_date` DATE NULL,
  `total_check_days` INT NOT NULL DEFAULT 0,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `last_warning_date` DATE NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `user_streaks_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de streak_rewards_log
CREATE TABLE IF NOT EXISTS `streak_rewards_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `day_target` INT NOT NULL,
  `ap_paid` INT NOT NULL DEFAULT 0,
  `xp_paid` INT NOT NULL DEFAULT 0,
  `sticker_id` CHAR(36) CHARACTER SET ascii NULL,
  `paid_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `streak_rewards_log_u1` (`user_id`, `day_target`),
  KEY `streak_rewards_log_sticker_id` (`sticker_id`),
  CONSTRAINT `streak_rewards_log_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de streak_milestones_config
CREATE TABLE IF NOT EXISTS `streak_milestones_config` (
  `day_target` INT NOT NULL,
  `ap_reward` INT NOT NULL DEFAULT 0,
  `xp_reward` INT NOT NULL DEFAULT 0,
  `sticker_rarity` TEXT NULL,
  `label` TEXT NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`day_target`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de xp_ledger
CREATE TABLE IF NOT EXISTS `xp_ledger` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `delta` INT NOT NULL,
  `xp_after` BIGINT NOT NULL,
  `source` TEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `xp_ledger_user_id` (`user_id`),
  CONSTRAINT `xp_ledger_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de rubi_ledger
CREATE TABLE IF NOT EXISTS `rubi_ledger` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `delta` INT NOT NULL,
  `balance_after` INT NOT NULL,
  `source` TEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `rubi_ledger_user_id` (`user_id`),
  CONSTRAINT `rubi_ledger_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de rubi_purchases
CREATE TABLE IF NOT EXISTS `rubi_purchases` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `kind` TEXT NOT NULL,
  `price_id` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `amount_cents` INT NOT NULL DEFAULT 0,
  `currency` TEXT NOT NULL,
  `rubis_credited` INT NOT NULL DEFAULT 0,
  `rubis_remaining` INT NOT NULL DEFAULT 0,
  `stripe_session_id` VARCHAR(191) NULL,
  `stripe_invoice_id` VARCHAR(191) NULL,
  `stripe_payment_intent_id` VARCHAR(191) NULL,
  `stripe_charge_id` VARCHAR(191) NULL,
  `stripe_subscription_id` VARCHAR(191) NULL,
  `status` TEXT NOT NULL,
  `refunded_amount_cents` INT NOT NULL DEFAULT 0,
  `refunded_at` DATETIME(3) NULL,
  `refund_reason` TEXT NULL,
  `environment` TEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `mp_payment_id` VARCHAR(191) NULL,
  `mp_external_reference` TEXT NULL,
  `mp_status` TEXT NULL,
  `expires_at` DATETIME(3) NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `rubi_purchases_user_id` (`user_id`),
  KEY `rubi_purchases_mp_payment_id` (`mp_payment_id`),
  CONSTRAINT `rubi_purchases_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de premium_rubi_activations
CREATE TABLE IF NOT EXISTS `premium_rubi_activations` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `plan` TEXT NOT NULL,
  `rubi_cost` INT NOT NULL,
  `days` INT NOT NULL DEFAULT 30,
  `premium_until` DATETIME(3) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `premium_rubi_activations_user_id` (`user_id`),
  CONSTRAINT `premium_rubi_activations_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de level_rewards
CREATE TABLE IF NOT EXISTS `level_rewards` (
  `level` INT NOT NULL,
  `coins` INT NOT NULL DEFAULT 0,
  `rubis` INT NOT NULL DEFAULT 0,
  `streak_saves` INT NOT NULL DEFAULT 0,
  `unlock_label` TEXT NULL,
  `description` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `grant_frame_id` VARCHAR(191) NULL,
  `grant_name_color_id` VARCHAR(191) NULL,
  `grant_nick_emblem_id` VARCHAR(191) NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`level`),
  KEY `level_rewards_grant_frame_id` (`grant_frame_id`),
  KEY `level_rewards_grant_name_color_id` (`grant_name_color_id`),
  KEY `level_rewards_grant_nick_emblem_id` (`grant_nick_emblem_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de level_reward_claims
CREATE TABLE IF NOT EXISTS `level_reward_claims` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `level` INT NOT NULL,
  `granted` JSON NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `level_reward_claims_u1` (`user_id`, `level`),
  CONSTRAINT `level_reward_claims_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_welcome_chests
CREATE TABLE IF NOT EXISTS `user_welcome_chests` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `day` INT NOT NULL,
  `reward` JSON NOT NULL,
  `claimed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `day`),
  CONSTRAINT `user_welcome_chests_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_lucky_spins
CREATE TABLE IF NOT EXISTS `user_lucky_spins` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `day` DATE NOT NULL,
  `prize` JSON NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `user_lucky_spins_user_id` (`user_id`),
  CONSTRAINT `user_lucky_spins_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de comeback_state
CREATE TABLE IF NOT EXISTS `comeback_state` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `last_seen_day` DATE NULL,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `comeback_state_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de comeback_rewards
CREATE TABLE IF NOT EXISTS `comeback_rewards` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `absence_days` INT NOT NULL,
  `tier_days` INT NOT NULL,
  `reward` JSON NOT NULL,
  `granted` JSON NULL,
  `detected_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expires_at` DATETIME(3) NOT NULL,
  `claimed_at` DATETIME(3) NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `comeback_rewards_user_id` (`user_id`),
  CONSTRAINT `comeback_rewards_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de referral_codes
CREATE TABLE IF NOT EXISTS `referral_codes` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `referral_codes_u1` (`code`),
  CONSTRAINT `referral_codes_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de referrals
CREATE TABLE IF NOT EXISTS `referrals` (
  `referred_user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `referrer_user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `code_used` TEXT NOT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'pending',
  `qualified_at` DATETIME(3) NULL,
  `rewarded_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `referrer_rubis` INT NULL,
  `referred_rubis` INT NULL,
  `referrer_coins` INT NULL,
  `referred_coins` INT NULL,
  `help_request_id` CHAR(36) CHARACTER SET ascii NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`referred_user_id`),
  KEY `referrals_referrer_user_id` (`referrer_user_id`),
  KEY `referrals_help_request_id` (`help_request_id`),
  CONSTRAINT `referrals_referred_user_id_fk` FOREIGN KEY (`referred_user_id`) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT `referrals_referrer_user_id_fk` FOREIGN KEY (`referrer_user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de referrer_progress
CREATE TABLE IF NOT EXISTS `referrer_progress` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `qualified_count` INT NOT NULL DEFAULT 0,
  `current_tier` VARCHAR(40) NOT NULL DEFAULT 'none',
  `bronze_at` DATETIME(3) NULL,
  `prata_at` DATETIME(3) NULL,
  `ouro_at` DATETIME(3) NULL,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `bronze_bonus` INT NULL,
  `prata_bonus` INT NULL,
  `ouro_bonus` INT NULL,
  `bronze_bonus_coins` INT NULL,
  `prata_bonus_coins` INT NULL,
  `ouro_bonus_coins` INT NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `referrer_progress_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de creator_earnings
CREATE TABLE IF NOT EXISTS `creator_earnings` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `source` TEXT NOT NULL,
  `ref_type` TEXT NOT NULL,
  `ref_id` VARCHAR(191) NOT NULL,
  `ap_coins` INT NOT NULL DEFAULT 0,
  `rubis` INT NOT NULL DEFAULT 0,
  `description` TEXT NULL,
  `period_key` TEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `creator_earnings_user_id` (`user_id`),
  KEY `creator_earnings_ref_id` (`ref_id`),
  CONSTRAINT `creator_earnings_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
