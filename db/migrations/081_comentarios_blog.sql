-- O Blog passa a usar os comentarios das materias (post_comments.post_id tambem aceita o id de um blog_posts; os ids sao UUID).
-- Copia os que vieram do site antigo. origin 'blog': nao entra nos limites de quem escreve ('site') nem na limpeza do importador ('old').
-- blog_post_comments fica so como arquivo: ninguem mais le nem grava nela pela tela.
INSERT IGNORE INTO post_comments (id, post_id, author_id, parent_id, content, origin, created_at)
SELECT c.id, c.blog_post_id, c.author_id, c.parent_id, c.content, 'blog', c.created_at
  FROM blog_post_comments c JOIN blog_posts b ON b.id = c.blog_post_id;

UPDATE blog_posts b
   SET b.comments_count = (SELECT COUNT(*) FROM post_comments c WHERE c.post_id = b.id AND c.deleted_at IS NULL AND c.hidden_at IS NULL);
