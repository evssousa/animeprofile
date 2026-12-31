-- 093: havia duas conquistas "Colecionador". A das figurinhas com 3 estrelas passa a "Colecionador Estrelado" (dono, 2026-12-30).
UPDATE achievements SET name = 'Colecionador Estrelado' WHERE requirement_type = 'stickers_3_stars' AND name = 'Colecionador';
-- O Réveillon tinha uma trava do site antigo (só a partir das 23h do dia 31). A data já vem do calendário de eventos.
UPDATE achievements SET available_from = NULL WHERE requirement_type = 'event:reveillon_otaku';
