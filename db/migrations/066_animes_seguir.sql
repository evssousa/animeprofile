-- 066: favoritar e seguir animes (docs/plano-animes-favoritos-seguir.md). As tabelas anime_favorites e anime_follows já vieram
-- do site antigo (021). Aqui só a marca de "aviso enviado" em cada episódio, para o sino não avisar duas vezes.
ALTER TABLE anime_airing ADD COLUMN notified_at DATETIME(3) NULL;

INSERT IGNORE INTO system_config (name, value) VALUES ('sistema.animes-listas', '{"admin":false,"todos":false}');
