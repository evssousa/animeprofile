-- 034: comentarios abertos nas materias (docs/plano-comentarios-materias.md).
-- origin: 'old' (vieram do site antigo) | 'site' (escritos aqui). O importador so apaga os 'old'.
ALTER TABLE post_comments
  ADD COLUMN origin VARCHAR(8) NOT NULL DEFAULT 'old' AFTER content,
  ADD COLUMN edited_at DATETIME(3) NULL AFTER created_at,
  ADD COLUMN deleted_at DATETIME(3) NULL AFTER edited_at,
  ADD COLUMN hidden_at DATETIME(3) NULL AFTER deleted_at,
  ADD COLUMN hidden_reason VARCHAR(200) NULL AFTER hidden_at,
  ADD COLUMN hidden_by VARCHAR(40) NULL AFTER hidden_reason,
  ADD COLUMN likes_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER hidden_by,
  ADD COLUMN ip_hash CHAR(16) CHARACTER SET ascii NULL AFTER likes_count,
  ADD COLUMN content_hash CHAR(16) CHARACTER SET ascii NULL AFTER ip_hash,
  ADD KEY idx_comments_author (author_id, created_at),
  ADD KEY idx_comments_ip (ip_hash, created_at),
  ADD KEY idx_comments_parent (parent_id),
  ADD KEY idx_comments_moderacao (hidden_at, created_at);

-- curtidas importadas viram contador
UPDATE post_comments c
  JOIN (SELECT comment_id, COUNT(*) AS n FROM post_comment_likes GROUP BY comment_id) x ON x.comment_id = c.id
   SET c.likes_count = x.n;

-- sistema novo, nasce desligado (igual ao padrao do catalogo; um teste confere)
INSERT IGNORE INTO system_config (name, value) VALUES ('sistema.comentarios', '{"admin":false,"todos":false}');
