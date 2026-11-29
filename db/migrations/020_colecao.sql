-- 020: coleção, cosméticos, conquistas e missões (docs/plano-contas-fase2.md, entrega 5). Espelhos das tabelas do
-- antigo (DDL gerado por scripts/import/esquema-para-mysql.mjs e revisado: FK de dono em toda coluna user_id; o
-- catálogo de emblemas não depende de quem o criou; sem o índice único repetido de quest_progress). As imagens dos
-- catálogos são copiadas sem conversão para /media/cosmeticos/. Cores de nome e emblemas de nick não têm catálogo no
-- banco antigo (eram fixos no código): aqui ficam só os ids que cada um tem.
-- user_equipped: o que cada um usava no perfil (no antigo, colunas de profiles).
CREATE TABLE IF NOT EXISTS user_equipped (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  equipped_frame_id VARCHAR(191) NULL,
  equipped_name_color VARCHAR(191) NULL,
  equipped_nick_emblem VARCHAR(191) NULL,
  equipped_custom_emblem_id CHAR(36) CHARACTER SET ascii NULL,
  equipped_custom_emblem_ids JSON NULL,
  imported_at DATETIME(3) NULL,
  edited_at DATETIME(3) NULL,
  CONSTRAINT user_equipped_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_stickers
CREATE TABLE IF NOT EXISTS `user_stickers` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `sticker_id` VARCHAR(191) NOT NULL,
  `count` INT NOT NULL DEFAULT 1,
  `first_obtained_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `stars` INT NOT NULL DEFAULT 0,
  `fragments` INT NOT NULL DEFAULT 0,
  `favorite` TINYINT(1) NOT NULL DEFAULT 0,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `sticker_id`),
  KEY `user_stickers_sticker_id` (`sticker_id`),
  CONSTRAINT `user_stickers_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_album_completions
CREATE TABLE IF NOT EXISTS `user_album_completions` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `album_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `reward_coins` INT NOT NULL DEFAULT 0,
  `reward_xp` INT NOT NULL DEFAULT 0,
  `reward_rubis` INT NOT NULL DEFAULT 0,
  `completed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_album_completions_u1` (`user_id`, `album_id`),
  KEY `user_album_completions_album_id` (`album_id`),
  CONSTRAINT `user_album_completions_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de wishlist
CREATE TABLE IF NOT EXISTS `wishlist` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `sticker_id` VARCHAR(191) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `wishlist_u1` (`user_id`, `sticker_id`),
  KEY `wishlist_sticker_id` (`sticker_id`),
  CONSTRAINT `wishlist_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de profile_frames
CREATE TABLE IF NOT EXISTS `profile_frames` (
  `id` VARCHAR(191) NOT NULL,
  `label` TEXT NOT NULL,
  `anime` TEXT NOT NULL,
  `description` TEXT NOT NULL,
  `category` TEXT NOT NULL,
  `tier` TEXT NOT NULL,
  `price` INT NOT NULL DEFAULT 0,
  `currency` TEXT NOT NULL,
  `image_url` TEXT NOT NULL,
  `scale` DECIMAL(14,2) NOT NULL DEFAULT 138,
  `offset_x` DECIMAL(14,2) NOT NULL DEFAULT 0,
  `offset_y` DECIMAL(14,2) NOT NULL DEFAULT 0,
  `rotation` DECIMAL(14,2) NOT NULL DEFAULT 0,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `level_required` INT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `available_from` DATETIME(3) NULL,
  `available_until` DATETIME(3) NULL,
  `promo_price` INT NULL,
  `promo_until` DATETIME(3) NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de custom_emblem_templates
CREATE TABLE IF NOT EXISTS `custom_emblem_templates` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `name` TEXT NOT NULL,
  `emoji` TEXT NULL,
  `created_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  `created_by` CHAR(36) CHARACTER SET ascii NULL,
  `image_url` TEXT NULL,
  `display_order` INT NULL DEFAULT 0,
  `grants_role` TEXT NULL,
  `description` TEXT NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de achievements
CREATE TABLE IF NOT EXISTS `achievements` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `name` TEXT NOT NULL,
  `description` TEXT NOT NULL,
  `category` TEXT NOT NULL,
  `rarity` TEXT NOT NULL,
  `icon` TEXT NOT NULL,
  `xp_reward` INT NOT NULL DEFAULT 0,
  `coin_reward` INT NOT NULL DEFAULT 0,
  `requirement_type` TEXT NOT NULL,
  `requirement_value` INT NOT NULL,
  `created_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  `is_secret` TINYINT(1) NOT NULL DEFAULT 0,
  `available_from` DATETIME(3) NULL,
  `available_until` DATETIME(3) NULL,
  `image_url` TEXT NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `achievements_u1` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de event_achievement_calendar
CREATE TABLE IF NOT EXISTS `event_achievement_calendar` (
  `slug` VARCHAR(191) NOT NULL,
  `start_month` INT NOT NULL,
  `start_day` INT NOT NULL,
  `end_month` INT NOT NULL,
  `end_day` INT NOT NULL,
  `activity` TEXT NOT NULL,
  `threshold` INT NOT NULL DEFAULT 1,
  `site_theme` TEXT NULL,
  `theme_start_month` INT NULL,
  `theme_start_day` INT NULL,
  `theme_end_month` INT NULL,
  `theme_end_day` INT NULL,
  `special_tag` TEXT NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de quest_catalog
CREATE TABLE IF NOT EXISTS `quest_catalog` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `period` TEXT NOT NULL,
  `category` TEXT NOT NULL,
  `title` TEXT NOT NULL,
  `description` TEXT NOT NULL,
  `icon` TEXT NOT NULL,
  `target` INT NOT NULL DEFAULT 1,
  `coins` INT NOT NULL DEFAULT 0,
  `xp` INT NOT NULL DEFAULT 0,
  `route` TEXT NULL,
  `is_mandatory` TINYINT(1) NOT NULL DEFAULT 0,
  `weight` INT NOT NULL DEFAULT 10,
  `min_level` INT NOT NULL DEFAULT 1,
  `requires_feature` TEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `quest_catalog_u1` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_profile_frames
CREATE TABLE IF NOT EXISTS `user_profile_frames` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `frame_id` VARCHAR(191) NOT NULL,
  `price_paid` INT NOT NULL DEFAULT 0,
  `unlocked_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `frame_id`),
  KEY `user_profile_frames_frame_id` (`frame_id`),
  CONSTRAINT `user_profile_frames_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_name_colors
CREATE TABLE IF NOT EXISTS `user_name_colors` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `color_id` VARCHAR(191) NOT NULL,
  `unlocked_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `price_paid` INT NOT NULL DEFAULT 0,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `color_id`),
  KEY `user_name_colors_color_id` (`color_id`),
  CONSTRAINT `user_name_colors_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_nick_emblems
CREATE TABLE IF NOT EXISTS `user_nick_emblems` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `emblem_id` VARCHAR(191) NOT NULL,
  `unlocked_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `price_paid` INT NOT NULL DEFAULT 0,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `emblem_id`),
  KEY `user_nick_emblems_emblem_id` (`emblem_id`),
  CONSTRAINT `user_nick_emblems_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_custom_emblems
CREATE TABLE IF NOT EXISTS `user_custom_emblems` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `template_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `granted_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  `is_equipped` TINYINT(1) NOT NULL DEFAULT 1,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_custom_emblems_u1` (`user_id`, `template_id`),
  KEY `user_custom_emblems_template_id` (`template_id`),
  CONSTRAINT `user_custom_emblems_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_achievements
CREATE TABLE IF NOT EXISTS `user_achievements` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `achievement_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `earned_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_achievements_u1` (`user_id`, `achievement_id`),
  KEY `user_achievements_achievement_id` (`achievement_id`),
  CONSTRAINT `user_achievements_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de user_quest_slots
CREATE TABLE IF NOT EXISTS `user_quest_slots` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `period` VARCHAR(191) NOT NULL,
  `period_key` VARCHAR(191) NOT NULL,
  `slot_index` INT NOT NULL,
  `quest_code` TEXT NOT NULL,
  `is_mandatory` TINYINT(1) NOT NULL DEFAULT 0,
  `target_override` INT NULL,
  `claimed` TINYINT(1) NOT NULL DEFAULT 0,
  `claimed_at` DATETIME(3) NULL,
  `rerolled_at` DATETIME(3) NULL,
  `progress_snapshot` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_quest_slots_u1` (`user_id`, `period`, `period_key`, `slot_index`),
  CONSTRAINT `user_quest_slots_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de quest_progress
CREATE TABLE IF NOT EXISTS `quest_progress` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `quest_id` VARCHAR(191) NOT NULL,
  `progress` INT NOT NULL DEFAULT 0,
  `target` INT NOT NULL DEFAULT 1,
  `completed_at` DATETIME(3) NULL,
  `claimed_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `quest_progress_u1` (`user_id`, `quest_id`),
  KEY `quest_progress_quest_id` (`quest_id`),
  CONSTRAINT `quest_progress_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de ranking_week_winners
CREATE TABLE IF NOT EXISTS `ranking_week_winners` (
  `week_start` DATE NOT NULL,
  `rank` INT NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `xp` BIGINT NOT NULL,
  `coins` INT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`week_start`, `rank`),
  KEY `ranking_week_winners_user_id` (`user_id`),
  CONSTRAINT `ranking_week_winners_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
