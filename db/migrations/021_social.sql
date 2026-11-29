-- 021: social e atividade (docs/plano-contas-fase2.md, entrega 6). Espelhos das tabelas do antigo (DDL gerado por
-- scripts/import/esquema-para-mysql.mjs e revisado: FK de dono em toda coluna user_id). Mensagens e grupos do chat
-- guardam o remetente sem FK (mensagem de quem não foi importado continua no grupo, como "remetente ausente").

-- espelho de post_comment_likes
CREATE TABLE IF NOT EXISTS `post_comment_likes` (
  `comment_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`comment_id`, `user_id`),
  KEY `post_comment_likes_user_id` (`user_id`),
  CONSTRAINT `post_comment_likes_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de post_bookmarks
CREATE TABLE IF NOT EXISTS `post_bookmarks` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `post_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `post_id`),
  KEY `post_bookmarks_post_id` (`post_id`),
  CONSTRAINT `post_bookmarks_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de tag_follows
CREATE TABLE IF NOT EXISTS `tag_follows` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `tag` VARCHAR(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL, -- exata: "Isekai" e "isekai" são tags diferentes no antigo
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `tag`),
  CONSTRAINT `tag_follows_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de blog_post_reactions
CREATE TABLE IF NOT EXISTS `blog_post_reactions` (
  `post_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `kind` VARCHAR(191) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`post_id`, `user_id`, `kind`),
  KEY `blog_post_reactions_user_id` (`user_id`),
  CONSTRAINT `blog_post_reactions_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de blog_post_bookmarks
CREATE TABLE IF NOT EXISTS `blog_post_bookmarks` (
  `post_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`post_id`, `user_id`),
  KEY `blog_post_bookmarks_user_id` (`user_id`),
  CONSTRAINT `blog_post_bookmarks_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de blog_author_followers
CREATE TABLE IF NOT EXISTS `blog_author_followers` (
  `reader_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `author_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`reader_id`, `author_id`),
  KEY `blog_author_followers_author_id` (`author_id`),
  CONSTRAINT `blog_author_followers_author_id_fk` FOREIGN KEY (`author_id`) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT `blog_author_followers_reader_id_fk` FOREIGN KEY (`reader_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de anime_favorites
CREATE TABLE IF NOT EXISTS `anime_favorites` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `anime_id` INT NOT NULL,
  `title` TEXT NOT NULL,
  `cover_image` TEXT NULL,
  `format` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `pinned_position` SMALLINT NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `anime_id`),
  KEY `anime_favorites_anime_id` (`anime_id`),
  CONSTRAINT `anime_favorites_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de anime_follows
CREATE TABLE IF NOT EXISTS `anime_follows` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `anime_id` INT NOT NULL,
  `title` TEXT NOT NULL,
  `cover_image` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `anime_follows_u1` (`user_id`, `anime_id`),
  KEY `anime_follows_anime_id` (`anime_id`),
  CONSTRAINT `anime_follows_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de anime_votes
CREATE TABLE IF NOT EXISTS `anime_votes` (
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `anime_id` INT NOT NULL,
  `vote` SMALLINT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`user_id`, `anime_id`),
  KEY `anime_votes_anime_id` (`anime_id`),
  CONSTRAINT `anime_votes_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de anime_reviews
CREATE TABLE IF NOT EXISTS `anime_reviews` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `anime_id` INT NOT NULL,
  `content` TEXT NOT NULL,
  `recommended` TINYINT(1) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `anime_reviews_u1` (`user_id`, `anime_id`),
  KEY `anime_reviews_anime_id` (`anime_id`),
  CONSTRAINT `anime_reviews_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de anime_user_status
CREATE TABLE IF NOT EXISTS `anime_user_status` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `anime_id` INT NOT NULL,
  `status` VARCHAR(40) NOT NULL,
  `anime_title` TEXT NULL,
  `anime_image` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `anime_user_status_u1` (`user_id`, `anime_id`),
  KEY `anime_user_status_anime_id` (`anime_id`),
  CONSTRAINT `anime_user_status_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de chat_threads
CREATE TABLE IF NOT EXISTS `chat_threads` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `is_group` TINYINT(1) NOT NULL DEFAULT 0,
  `title` TEXT NULL,
  `description` TEXT NULL,
  `group_type` TEXT NULL,
  `avatar_url` TEXT NULL,
  `invite_code` VARCHAR(191) NULL,
  `created_by` CHAR(36) CHARACTER SET ascii NULL,
  `last_message_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `chat_threads_u1` (`invite_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de chat_participants
CREATE TABLE IF NOT EXISTS `chat_participants` (
  `thread_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `role` TEXT NOT NULL,
  `muted_until` DATETIME(3) NULL,
  `last_read_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `joined_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`thread_id`, `user_id`),
  KEY `chat_participants_user_id` (`user_id`),
  CONSTRAINT `chat_participants_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de chat_messages
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `thread_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `sender_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `kind` TEXT NOT NULL,
  `content` TEXT NULL,
  `gif_url` TEXT NULL,
  `gif_preview_url` TEXT NULL,
  `poll_id` CHAR(36) CHARACTER SET ascii NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `reply_to_id` CHAR(36) CHARACTER SET ascii NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `chat_messages_thread_id` (`thread_id`),
  KEY `chat_messages_sender_id` (`sender_id`),
  KEY `chat_messages_poll_id` (`poll_id`),
  KEY `chat_messages_reply_to_id` (`reply_to_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de chat_polls
CREATE TABLE IF NOT EXISTS `chat_polls` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `thread_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `question` TEXT NOT NULL,
  `options` JSON NOT NULL,
  `created_by` CHAR(36) CHARACTER SET ascii NOT NULL,
  `closed_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `chat_polls_thread_id` (`thread_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de chat_poll_votes
CREATE TABLE IF NOT EXISTS `chat_poll_votes` (
  `poll_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `option_index` INT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`poll_id`, `user_id`),
  KEY `chat_poll_votes_user_id` (`user_id`),
  CONSTRAINT `chat_poll_votes_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de chat_pins
CREATE TABLE IF NOT EXISTS `chat_pins` (
  `thread_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `message_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `pinned_by` CHAR(36) CHARACTER SET ascii NOT NULL,
  `expires_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`thread_id`, `message_id`),
  KEY `chat_pins_message_id` (`message_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- espelho de notifications (só as não lidas e sem ligação com feed, fórum ou comunidades: o pacote já vem filtrado)
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `user_id` CHAR(36) CHARACTER SET ascii NOT NULL,
  `actor_id` CHAR(36) CHARACTER SET ascii NULL,
  `type` VARCHAR(100) NOT NULL,
  `post_id` CHAR(36) CHARACTER SET ascii NULL,
  `read_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `message` TEXT NULL,
  `imported_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  KEY `notifications_user` (`user_id`, `read_at`, `created_at`),
  CONSTRAINT `notifications_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
