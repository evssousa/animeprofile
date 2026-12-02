-- 027: blog dos usuários com escrita e moderação (docs/plano-blog-usuarios.md, fatia B).
ALTER TABLE blog_posts
  MODIFY content_md MEDIUMTEXT NULL,                                 -- posts novos são HTML do editor; o Markdown dos importados fica
  MODIFY status VARCHAR(20) NOT NULL DEFAULT 'draft',                -- draft | published (um insert esquecido não sai publicado)
  ADD COLUMN version INT UNSIGNED NOT NULL DEFAULT 0 AFTER status,   -- conflito entre abas
  ADD COLUMN edited_at DATETIME(3) NULL AFTER published_at,          -- "Editado em" (edição depois de publicar)
  ADD COLUMN hidden_at DATETIME(3) NULL,                             -- escondido pela equipe
  ADD COLUMN hidden_reason VARCHAR(200) NULL,                        -- o autor vê este texto
  ADD COLUMN featured_at DATETIME(3) NULL,                           -- escolhido da equipe
  ADD KEY idx_blog_autor_status (author_id, status, updated_at),
  ADD KEY idx_blog_visiveis (status, hidden_at, published_at);

CREATE TABLE IF NOT EXISTS blog_moderation_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  blog_post_id CHAR(36) CHARACTER SET ascii NOT NULL,          -- sem FK: o registro fica depois de apagar o post
  post_title VARCHAR(300) NOT NULL,
  action VARCHAR(16) NOT NULL,                                 -- esconder | reexibir | rascunho | apagar | promover | destacar
  reason VARCHAR(200) NULL,
  done_by VARCHAR(40) NOT NULL,                                -- 'admin' (variáveis) ou id do usuário da equipe
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_bml_post (blog_post_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Categorias fixas do blog: dono = '00000000-0000-0000-0000-000000000000' (constante BLOG_SITE_OWNER em app/lib/blog-regras.ts).
-- Os posts importados mantêm as categorias de cada autor (as páginas juntam por slug, como hoje).
INSERT IGNORE INTO blog_categories (id, user_id, name, slug) VALUES
  (UUID(), '00000000-0000-0000-0000-000000000000', 'Opinião', 'opiniao'),
  (UUID(), '00000000-0000-0000-0000-000000000000', 'Análise', 'analise'),
  (UUID(), '00000000-0000-0000-0000-000000000000', 'Review', 'review'),
  (UUID(), '00000000-0000-0000-0000-000000000000', 'Lista', 'lista'),
  (UUID(), '00000000-0000-0000-0000-000000000000', 'Teoria', 'teoria'),
  (UUID(), '00000000-0000-0000-0000-000000000000', 'Notícia comentada', 'noticia-comentada'),
  (UUID(), '00000000-0000-0000-0000-000000000000', 'Diário otaku', 'diario-otaku'),
  (UUID(), '00000000-0000-0000-0000-000000000000', 'Fanfic e criação', 'fanfic-e-criacao');
