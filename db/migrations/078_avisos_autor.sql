-- Quem gerou cada aviso (actor_id já existia e só vinha preenchido nos importados): a foto da pessoa aparece em Notificações.
-- Os novos já gravam; aqui, os que existem. Só preenche o que está vazio. Comparações montadas com CONCAT: valem no MySQL e no MariaDB.
UPDATE notifications n JOIN users u ON n.type IN (CONCAT('seguiu:', u.id), CONCAT('amigos:', u.id))
   SET n.actor_id = u.id
 WHERE n.actor_id IS NULL AND (n.type LIKE 'seguiu:%' OR n.type LIKE 'amigos:%');

-- A visita e o aviso são gravados na mesma transação.
UPDATE notifications n JOIN room_interactions r ON r.to_user = n.user_id AND n.type = CONCAT('quarto_interacao:', r.kind)
       AND r.created_at BETWEEN n.created_at - INTERVAL 2 SECOND AND n.created_at + INTERVAL 2 SECOND
   SET n.actor_id = r.from_user
 WHERE n.actor_id IS NULL AND n.type LIKE 'quarto_interacao:%';

-- O link termina em #c-<comentário raiz>.
UPDATE notifications n JOIN post_comments c ON c.author_id <> n.user_id AND n.link LIKE CONCAT('%#c-', c.parent_id)
       AND c.created_at BETWEEN n.created_at - INTERVAL 10 SECOND AND n.created_at + INTERVAL 10 SECOND
   SET n.actor_id = c.author_id, n.post_id = c.post_id
 WHERE n.actor_id IS NULL AND n.type = 'comentario_resposta';
