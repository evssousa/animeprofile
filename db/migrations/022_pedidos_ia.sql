-- 022: pedidos ao robô feitos no painel (artigos; depois, quizzes). docs/plano-telas-painel.md, telas 5 e 6.
-- O plano chamava de 016; os números 016–021 foram usados pela importação das contas.
CREATE TABLE IF NOT EXISTS ai_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(10) NOT NULL,                     -- artigo | quiz
  subkind VARCHAR(30) NOT NULL,                  -- tipo do artigo (ordem, parecidos, ...) ou do quiz
  topic VARCHAR(200) NOT NULL,
  anilist_id INT NULL,
  character_id INT NULL,
  notes VARCHAR(1000) NULL,
  knows_topic TINYINT(1) NOT NULL DEFAULT 0,
  status VARCHAR(12) NOT NULL DEFAULT 'pending', -- pending | generating | done | failed | canceled
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  error VARCHAR(500) NULL,
  post_id CHAR(36) CHARACTER SET ascii NULL,
  quiz_id CHAR(36) CHARACTER SET ascii NULL,
  started_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_ai_requests_queue (status, created_at),
  KEY idx_ai_requests_kind (kind, status),
  KEY idx_ai_requests_anime (anilist_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
