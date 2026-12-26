-- Salvos: quando a pessoa leu a matéria guardada (NULL = ainda na fila). Marcada pelo botão ou ao terminar a leitura.
ALTER TABLE post_bookmarks ADD COLUMN read_at DATETIME(3) NULL;
ALTER TABLE blog_post_bookmarks ADD COLUMN read_at DATETIME(3) NULL;
