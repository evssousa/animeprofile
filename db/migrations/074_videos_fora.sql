-- 074: Otaku TV. Vídeos que saíram do YouTube (apagados ou privados: a capa responde 404) ficam fora das listas.
-- A tarefa "videos-materias" confere e atualiza. `ordem`: a posição do vídeo no texto, para a matéria aparecer com o primeiro dela.
CREATE TABLE IF NOT EXISTS videos_fora (
  video_id CHAR(11) CHARACTER SET ascii NOT NULL PRIMARY KEY,
  visto_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE post_videos ADD COLUMN ordem SMALLINT UNSIGNED NOT NULL DEFAULT 0;
