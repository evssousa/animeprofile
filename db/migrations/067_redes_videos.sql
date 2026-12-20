-- 067: Instagram automático e vídeos (Reels/Shorts verticais e YouTube horizontal). Módulos copiados do respawnou
-- (docs/redes-e-videos.md). Vale no MySQL 8 (testes) e no MariaDB (produção).

-- Os módulos usam número de matéria; aqui o id é UUID. `num` é esse número (não aparece no site).
ALTER TABLE posts ADD COLUMN num INT UNSIGNED NOT NULL AUTO_INCREMENT, ADD UNIQUE KEY uq_posts_num (num);

-- A matéria com os nomes de coluna que os módulos esperam.
CREATE OR REPLACE SQL SECURITY INVOKER VIEW social_materias AS
SELECT num AS id, id AS uuid, CONVERT(CASE post_type WHEN 'article' THEN 'artigos' ELSE 'noticias' END USING ascii) AS section, slug, status, title, excerpt,
       featured_image AS image_url, published_at, sponsor_order_id
  FROM posts;

-- Uma linha por rede. O token fica criptografado (AES-256-GCM, chave em SOCIAL_KEY): nunca em texto puro.
CREATE TABLE IF NOT EXISTS social_accounts (
  network            VARCHAR(20)  NOT NULL PRIMARY KEY,
  account_id         VARCHAR(80)  NULL,
  username           VARCHAR(80)  NULL,
  token_enc          TEXT         NULL,
  token_status       VARCHAR(20)  NOT NULL DEFAULT 'none',         -- none|ok|invalid
  token_expires_at   DATETIME     NULL,                            -- UTC
  token_refreshed_at DATETIME     NULL,                            -- UTC
  enabled            TINYINT(1)   NOT NULL DEFAULT 0,
  test_mode          TINYINT(1)   NOT NULL DEFAULT 1,              -- gera e mostra no painel, não envia
  daily_limit        TINYINT UNSIGNED  NOT NULL DEFAULT 4,
  min_gap_minutes    SMALLINT UNSIGNED NOT NULL DEFAULT 90,
  start_hour         TINYINT UNSIGNED  NOT NULL DEFAULT 9,         -- horário de Brasília
  end_hour           TINYINT UNSIGNED  NOT NULL DEFAULT 22,
  models             JSON         NULL,
  story_enabled         TINYINT(1)        NOT NULL DEFAULT 0,
  story_daily_limit     TINYINT UNSIGNED  NOT NULL DEFAULT 6,
  story_min_gap_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 45,
  reel_enabled       TINYINT(1)       NOT NULL DEFAULT 0,
  reel_daily_limit   TINYINT UNSIGNED NOT NULL DEFAULT 1,
  paused_until       DATETIME     NULL,                            -- UTC
  note               VARCHAR(500) NULL,
  updated_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO social_accounts (network) VALUES ('instagram');

-- Fila e registro: uma linha por matéria, rede e formato (o índice único impede postar duas vezes).
CREATE TABLE IF NOT EXISTS social_posts (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  post_id       INT UNSIGNED NOT NULL,                             -- posts.num
  network       VARCHAR(20)  NOT NULL DEFAULT 'instagram',
  kind          ENUM('feed','story','reel') NOT NULL DEFAULT 'feed',
  variante      INT UNSIGNED NOT NULL DEFAULT 0,
  model         VARCHAR(20)  NOT NULL,                             -- N (notícia) | C-artigo (carrossel)
  status        ENUM('pending','preview','sending','inbox','published','failed','skipped','expired') NOT NULL DEFAULT 'pending',
  origin        ENUM('auto','manual') NOT NULL DEFAULT 'auto',
  priority      TINYINT UNSIGNED NOT NULL DEFAULT 10,
  payload       JSON         NULL,
  overrides     JSON         NULL,                                 -- imagens próprias e recortes escolhidos no painel
  caption       TEXT         NULL,
  images        JSON         NULL,
  container_id  VARCHAR(120) NULL,
  media_id      VARCHAR(80)  NULL,
  permalink     VARCHAR(300) NULL,
  error         VARCHAR(1000) NULL,
  attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  next_try_at   DATETIME     NULL,
  locked_at     DATETIME     NULL,
  expires_at    DATETIME     NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  rendered_at   DATETIME     NULL,
  published_at  DATETIME     NULL,
  UNIQUE KEY uq_social_posts_variante (post_id, network, kind, variante),
  KEY ix_social_posts_queue (network, kind, status, priority, created_at),
  KEY ix_social_posts_published (network, kind, published_at),
  CONSTRAINT fk_social_posts_post FOREIGN KEY (post_id) REFERENCES posts (num) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Matérias que a tarefa do Instagram já olhou: cada uma entra na fila sozinha só uma vez (mesmo depois de "Zerar fila").
-- As que já estavam no ar antes do módulo contam como vistas; para elas há o botão "últimas 30".
CREATE TABLE IF NOT EXISTS social_vistas (
  post_id  INT UNSIGNED NOT NULL PRIMARY KEY,
  visto_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO social_vistas (post_id) SELECT num FROM posts WHERE status = 'published';

-- Vídeos verticais (Reels e Shorts) e os cortes de um vídeo horizontal.
CREATE TABLE IF NOT EXISTS video_jobs (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  post_id      INT UNSIGNED NOT NULL,                              -- posts.num
  longo_id     INT UNSIGNED NULL,
  bloco        TINYINT UNSIGNED NULL,
  publish_at   DATETIME     NULL,
  status       ENUM('aguardando','aprovado','gerando','pronto','falhou','descartado') NOT NULL DEFAULT 'aguardando',
  progress     VARCHAR(60)  NULL,
  origin       ENUM('auto','manual') NOT NULL DEFAULT 'auto',
  serie        VARCHAR(30)  NOT NULL DEFAULT '',
  model        VARCHAR(12)  NULL,
  script       JSON         NULL,
  images       JSON         NULL,
  facts        JSON         NULL,
  focus        JSON         NULL,
  voice_id     VARCHAR(40)  NULL,
  voice_model  VARCHAR(40)  NULL,
  chars        INT UNSIGNED NULL,                                  -- caracteres enviados à ElevenLabs (custo)
  duration_s   DECIMAL(5,1) NULL,
  video        VARCHAR(300) NULL,
  cover        VARCHAR(300) NULL,
  captions     JSON         NULL,
  youtube_id   VARCHAR(20)  NULL,
  youtube_status VARCHAR(20) NULL,
  ig_status       ENUM('enviando','publicado','falhou') NULL,
  ig_container_id VARCHAR(40)  NULL,
  ig_media_id     VARCHAR(40)  NULL,
  ig_permalink    VARCHAR(300) NULL,
  ig_started_at   DATETIME     NULL,
  ig_published_at DATETIME     NULL,
  ig_error        VARCHAR(500) NULL,
  error        VARCHAR(1000) NULL,
  attempts     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_at    DATETIME     NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_at  DATETIME     NULL,
  rendered_at  DATETIME     NULL,
  UNIQUE KEY uq_video_jobs_post_serie (post_id, serie),
  KEY ix_video_jobs_status (status, created_at),
  KEY ix_video_jobs_longo (longo_id),
  CONSTRAINT fk_video_jobs_post FOREIGN KEY (post_id) REFERENCES posts (num) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Vídeo horizontal 1920×1080 para o YouTube: "Resumo da semana" e "Lista".
CREATE TABLE IF NOT EXISTS video_longos (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  tipo          ENUM('resumo','lista') NOT NULL,
  edicao        INT UNSIGNED NOT NULL,
  periodo_ini   DATE NOT NULL,
  periodo_fim   DATE NOT NULL,
  status        ENUM('aguardando','aprovado','gerando','pronto','falhou','descartado') NOT NULL DEFAULT 'aguardando',
  progress      VARCHAR(60)  NULL,
  origin        ENUM('auto','manual') NOT NULL DEFAULT 'auto',
  itens         JSON NULL,
  script        JSON NULL,
  focus         JSON NULL,
  voice_id      VARCHAR(40)  NULL,
  voice_model   VARCHAR(40)  NULL,
  partes        JSON NULL,
  chars         INT UNSIGNED NULL,
  duration_s    DECIMAL(6,1) NULL,
  video         VARCHAR(300) NULL,
  covers        JSON NULL,
  captions      JSON NULL,
  youtube_id    VARCHAR(20)  NULL,
  youtube_status VARCHAR(20) NULL,
  error         VARCHAR(1000) NULL,
  attempts      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_at     DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_at   DATETIME NULL,
  rendered_at   DATETIME NULL,
  UNIQUE KEY uq_video_longos (tipo, edicao),
  KEY ix_video_longos_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
