-- Feed da comunidade (docs/plano-feed.md). As respostas usam post_comments (post_id = id da publicacao), como no Blog.
CREATE TABLE IF NOT EXISTS feed_prompts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  question VARCHAR(160) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_feed_prompt (question)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A pergunta de cada dia (Brasilia). Gravada na primeira visita do dia, ou antes pelo painel.
CREATE TABLE IF NOT EXISTS feed_prompt_days (
  day DATE NOT NULL PRIMARY KEY,
  prompt_id INT UNSIGNED NOT NULL,
  KEY idx_feed_prompt_days (prompt_id, day),
  CONSTRAINT fk_feed_prompt_day FOREIGN KEY (prompt_id) REFERENCES feed_prompts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS feed_posts (
  id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,      -- uuidv7: a ordem do id e a do tempo
  author_id CHAR(36) CHARACTER SET ascii NOT NULL,
  content TEXT NOT NULL,
  spoiler TINYINT(1) NOT NULL DEFAULT 0,
  anime_id INT UNSIGNED NULL,
  attach_type VARCHAR(12) NULL,                              -- figurinha | quarto
  attach_id VARCHAR(64) NULL,                                -- figurinha: sticker_catalog.id
  prompt_day DATE NULL,
  likes_count INT UNSIGNED NOT NULL DEFAULT 0,
  comments_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL,
  edited_at DATETIME(3) NULL,
  deleted_at DATETIME(3) NULL,
  hidden_at DATETIME(3) NULL,
  hidden_reason VARCHAR(200) NULL,
  hidden_by VARCHAR(40) NULL,
  ip_hash CHAR(16) CHARACTER SET ascii NULL,
  content_hash CHAR(16) CHARACTER SET ascii NULL,
  KEY idx_feed_author (author_id, created_at),
  KEY idx_feed_anime (anime_id, created_at),
  KEY idx_feed_prompt (prompt_day, created_at),
  KEY idx_feed_ip (ip_hash, created_at),
  KEY idx_feed_recent (created_at),
  CONSTRAINT fk_feed_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS feed_post_images (
  post_id CHAR(36) CHARACTER SET ascii NOT NULL,
  position TINYINT UNSIGNED NOT NULL,
  url VARCHAR(200) NOT NULL,
  width SMALLINT UNSIGNED NOT NULL,
  height SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (post_id, position),
  KEY idx_feed_image_url (url),
  CONSTRAINT fk_feed_image FOREIGN KEY (post_id) REFERENCES feed_posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS feed_likes (
  post_id CHAR(36) CHARACTER SET ascii NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (post_id, user_id),
  KEY idx_feed_likes_user (user_id),
  CONSTRAINT fk_feed_like_post FOREIGN KEY (post_id) REFERENCES feed_posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_feed_like_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Parabens dados numa conquista. A conquista nao tem tabela: sai do check-in, dos albuns, dos pacotes e do Blog.
CREATE TABLE IF NOT EXISTS feed_cheers (
  moment_key VARCHAR(60) CHARACTER SET ascii NOT NULL,       -- album:<id> | checkin:<id> | lendaria:<id> | blog:<id>
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (moment_key, user_id),
  KEY idx_feed_cheers_user (user_id),
  CONSTRAINT fk_feed_cheer_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE profiles ADD COLUMN show_moments TINYINT(1) NOT NULL DEFAULT 1;

INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('u_feed_1', 'publicar_feed', 'unica', 1, 40, 20, 'Publique no Feed', 'Conte o que está assistindo, mostre uma figurinha ou o seu quarto.', '/feed', 240, 0, NULL),
  ('u_feed_10', 'publicar_feed', 'unica', 10, 100, 50, 'Publique 10 vezes no Feed', 'Cada publicação conta uma vez.', '/feed', 241, 0, NULL),
  ('u_pergunta_1', 'responder_pergunta', 'unica', 1, 30, 15, 'Responda à pergunta de hoje', 'Todo dia tem uma pergunta nova no Feed.', '/feed', 242, 0, NULL),
  ('u_pergunta_7', 'responder_pergunta', 'unica', 7, 100, 50, 'Responda a 7 perguntas do dia', 'Não precisa ser em dias seguidos.', '/feed', 243, 0, NULL);

INSERT IGNORE INTO feed_prompts (question) VALUES
  ('Qual personagem merecia um anime só dele?'),
  ('Qual abertura você nunca pula?'),
  ('Que anime você indicaria para quem nunca viu nenhum?'),
  ('Qual vilão estava certo, pelo menos em parte?'),
  ('Qual anime você largou no meio e por quê?'),
  ('Qual cena fez você pausar o episódio para respirar?'),
  ('Que personagem você queria como vizinho?'),
  ('Qual anime merece uma nova temporada já?'),
  ('Qual foi o primeiro anime que você viu?'),
  ('Que poder de anime você usaria no dia a dia?'),
  ('Qual dupla de personagens tem a melhor amizade?'),
  ('Qual anime todo mundo ama e você não entendeu?'),
  ('Que comida de anime você queria provar?'),
  ('Qual personagem tem o melhor visual?'),
  ('Qual anime você veria de novo como se fosse a primeira vez?'),
  ('Que luta ainda não saiu da sua cabeça?'),
  ('Qual personagem seria um péssimo colega de quarto?'),
  ('Qual anime curtinho vale a maratona de um fim de semana?'),
  ('Que mundo de anime seria bom para passar as férias?'),
  ('Qual personagem mais mudou do começo ao fim da história?'),
  ('Qual encerramento é melhor que a abertura?'),
  ('Que mangá precisa virar anime?'),
  ('Qual personagem você defende mesmo quando está errado?'),
  ('Qual anime fez você rir alto?'),
  ('Que mascote você levaria para casa?'),
  ('Qual anime você vê quando o dia foi ruim?'),
  ('Que professor ou mestre de anime você queria ter?'),
  ('Qual episódio você mostraria para convencer um amigo?'),
  ('Qual personagem faz mais falta quando não aparece?'),
  ('Que anime tem o melhor primeiro episódio?'),
  ('Qual trilha sonora você ouve fora do anime?'),
  ('Qual personagem venceria uma prova sem estudar?'),
  ('Que anime antigo ainda vale muito a pena?'),
  ('Qual grupo de personagens você queria acompanhar numa viagem?'),
  ('Qual anime tem o traço mais bonito?'),
  ('Que personagem você reconheceria só pela voz?'),
  ('Dublado ou legendado, e em qual anime isso faz mais diferença?'),
  ('Qual anime você está assistindo agora?'),
  ('Que personagem coadjuvante rouba a cena?'),
  ('Qual frase de anime você já usou na vida real?'),
  ('Que filme de anime todo mundo deveria ver?'),
  ('Qual figurinha você mais quer tirar?'),
  ('Que objeto de anime não poderia faltar no seu quarto?'),
  ('Qual personagem tem a rotina mais parecida com a sua?'),
  ('Que anime de esporte faz você querer praticar?'),
  ('Qual romance de anime funcionou de verdade?'),
  ('Que personagem é melhor na comédia do que na luta?'),
  ('Qual história parecia simples e surpreendeu você?'),
  ('Que anime você recomendaria para ver em família?'),
  ('Qual personagem cuidaria melhor do seu gato?'),
  ('Que transformação ou técnica você imitava quando era criança?'),
  ('Qual anime tem a melhor equipe de protagonistas?'),
  ('Que reviravolta você não viu chegando? Marque como spoiler!'),
  ('Qual final deixou você satisfeito? Marque como spoiler!'),
  ('Que gênero de anime você quase nunca assiste?'),
  ('Qual personagem daria um ótimo apresentador de TV?'),
  ('Que anime combina com um dia de chuva?'),
  ('Qual uniforme de anime é o mais bonito?'),
  ('Que personagem você chamaria para resolver um problema difícil?'),
  ('Qual anime você está guardando para ver mais tarde?');
