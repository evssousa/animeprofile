-- 024: quarto otaku, entrega 4 (docs/plano-quarto-otaku.md): células do tampo e quartos-modelo com foto.
ALTER TABLE world_items
  ADD COLUMN surface_cells VARCHAR(255) NULL AFTER surface_h;      -- células do tampo "i,j;i,j" (locais, sem giro); NULL = todas

ALTER TABLE places
  ADD COLUMN description VARCHAR(200) NULL AFTER name,
  ADD COLUMN status VARCHAR(8) NOT NULL DEFAULT 'draft' AFTER description,   -- modelo: draft | active
  ADD COLUMN thumb_url VARCHAR(500) NULL AFTER style,
  ADD COLUMN sort_order INT NOT NULL DEFAULT 0 AFTER thumb_url,
  ADD KEY idx_places_painel (kind, user_id, sort_order);

-- Kit que já está no banco: tampos e itens pequenos (só onde o dono ainda não mexeu).
UPDATE world_items SET surface_h = 0.42 WHERE slug = 'kotatsu' AND surface_h IS NULL;
UPDATE world_items SET surface_h = 0.76, surface_cells = '0,1;1,1;2,0;2,1' WHERE slug = 'escrivaninha-estudos' AND surface_h IS NULL;
UPDATE world_items SET surface_h = 0.33, surface_cells = '1,0' WHERE slug = 'mesa-centro-ramen' AND surface_h IS NULL;
UPDATE world_items SET surface_h = 1.60 WHERE slug = 'estante-mangas' AND surface_h IS NULL;
UPDATE world_items SET small = 1 WHERE slug IN ('maneki-neko', 'bonsai') AND small = 0;
