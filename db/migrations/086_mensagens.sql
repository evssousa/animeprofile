-- Mensagens (docs/plano-mensagens.md, fatia 1). Reaproveita as tabelas chat_* importadas; só acrescenta e preenche colunas novas.
ALTER TABLE chat_threads
  ADD COLUMN pair_key VARCHAR(73) CHARACTER SET ascii NULL,
  ADD COLUMN status VARCHAR(10) NOT NULL DEFAULT 'aceita',
  ADD COLUMN requested_by CHAR(36) CHARACTER SET ascii NULL,
  ADD COLUMN last_seq INT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN rev INT UNSIGNED NOT NULL DEFAULT 0,
  ADD UNIQUE KEY uq_chat_pair (pair_key),
  ADD KEY idx_chat_requested (requested_by, created_at),
  ADD KEY idx_chat_created_by (created_by, created_at);

ALTER TABLE chat_participants
  ADD COLUMN last_read_seq INT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN cleared_seq INT UNSIGNED NOT NULL DEFAULT 0;

ALTER TABLE chat_messages
  ADD COLUMN seq INT UNSIGNED NULL,
  ADD COLUMN rev INT UNSIGNED NULL,
  ADD COLUMN client_id CHAR(36) CHARACTER SET ascii NULL,
  ADD COLUMN content_hash CHAR(16) CHARACTER SET ascii NULL,
  ADD COLUMN attach_type VARCHAR(12) NULL,
  ADD COLUMN attach_id VARCHAR(64) NULL,
  ADD COLUMN deleted_at DATETIME(3) NULL,
  ADD UNIQUE KEY uq_chat_client (sender_id, client_id),
  ADD KEY idx_chat_rev (thread_id, rev),
  ADD KEY idx_chat_sender (sender_id, created_at);

ALTER TABLE profiles ADD COLUMN dm_blocked_until DATETIME(3) NULL;

CREATE TABLE IF NOT EXISTS chat_reports (
  report_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  thread_id CHAR(36) CHARACTER SET ascii NOT NULL,
  reported_user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  excerpt JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_chat_reports_user (reported_user_id, created_at),
  CONSTRAINT fk_chat_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Histórico: numerar as mensagens de cada conversa na ordem em que foram escritas.
UPDATE chat_messages m
  JOIN (SELECT id, ROW_NUMBER() OVER (PARTITION BY thread_id ORDER BY created_at, id) AS n FROM chat_messages) x ON x.id = m.id
  SET m.seq = x.n, m.rev = x.n;
ALTER TABLE chat_messages ADD UNIQUE KEY uq_chat_seq (thread_id, seq);

UPDATE chat_threads t
  JOIN (SELECT thread_id, MAX(seq) AS n FROM chat_messages GROUP BY thread_id) x ON x.thread_id = t.id
  SET t.last_seq = x.n, t.rev = x.n;

-- Tudo entra como lido, para ninguém voltar com dezenas de avisos.
UPDATE chat_participants p JOIN chat_threads t ON t.id = p.thread_id SET p.last_read_seq = t.last_seq;

-- A chave do par, só nas conversas de duas pessoas; par com duas conversas: só a mais recente recebe.
UPDATE chat_threads t
  JOIN (
    SELECT id, chave FROM (
      SELECT id, chave, ROW_NUMBER() OVER (PARTITION BY chave ORDER BY quando DESC, id DESC) AS n FROM (
        SELECT c.id, c.last_message_at AS quando, CONCAT(MIN(p.user_id), ':', MAX(p.user_id)) AS chave
        FROM chat_threads c JOIN chat_participants p ON p.thread_id = c.id
        WHERE c.is_group = 0 GROUP BY c.id, c.last_message_at HAVING COUNT(*) = 2
      ) pares
    ) numerados WHERE n = 1
  ) x ON x.id = t.id
  SET t.pair_key = x.chave;

-- Só um escreveu e os dois não são amigos: vira pedido.
UPDATE chat_threads t
  JOIN (SELECT thread_id, MIN(sender_id) AS quem FROM chat_messages GROUP BY thread_id HAVING COUNT(DISTINCT sender_id) = 1) x ON x.thread_id = t.id
  JOIN chat_participants p ON p.thread_id = t.id AND p.user_id = x.quem
  SET t.status = 'pedido', t.requested_by = x.quem
  WHERE t.pair_key IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM user_follows f JOIN user_follows g ON g.follower_id = f.following_id AND g.following_id = f.follower_id
    WHERE f.follower_id = SUBSTRING_INDEX(t.pair_key, ':', 1) AND f.following_id = SUBSTRING_INDEX(t.pair_key, ':', -1));
