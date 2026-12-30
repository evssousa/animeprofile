-- 087: "Mostrar mais" personagens na ficha do anime. Cada página (24) buscada no AniList fica guardada por 7 dias.
CREATE TABLE IF NOT EXISTS anime_character_pages (
  anilist_id INT UNSIGNED NOT NULL,
  page SMALLINT UNSIGNED NOT NULL,
  data JSON NOT NULL,                 -- { itens, temMais }, no formato de anime_catalog.characters
  fetched_at DATETIME(3) NOT NULL,
  PRIMARY KEY (anilist_id, page)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
