-- 095: tarefas dos emblemas de data só com o que existe e está aberto no site novo (dono, 2026-12-31). docs/plano-conquistas.md.
UPDATE event_achievement_calendar SET activity = 'anime_favorite', threshold = 3 WHERE slug = 'dia_herois_anime';
UPDATE event_achievement_calendar SET activity = 'sticker_pack', threshold = 1 WHERE slug = 'white_day_anime';
UPDATE event_achievement_calendar SET activity = 'comment', threshold = 1 WHERE slug = 'dia_maes_otaku';
UPDATE event_achievement_calendar SET activity = 'room_interact', threshold = 2 WHERE slug = 'valentines_otaku';
UPDATE event_achievement_calendar SET activity = 'quiz', threshold = 2 WHERE slug = 'festa_junina_otaku';
UPDATE event_achievement_calendar SET activity = 'follow', threshold = 3 WHERE slug = 'dia_amigo_anime';
UPDATE event_achievement_calendar SET activity = 'post_read', threshold = 3 WHERE slug = 'independencia_otaku';
UPDATE event_achievement_calendar SET activity = 'follow', threshold = 3 WHERE slug = 'dia_anime_br';
UPDATE event_achievement_calendar SET activity = 'room_interact', threshold = 2 WHERE slug = 'natal_anime';
-- O texto do perfil não cita a tarefa: vale também para quem ganhou no site antigo.
UPDATE achievements SET description = 'Participou do Dia das Heroínas (08/03), em homenagem às mulheres que inspiram dentro e fora dos animes. O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:dia_herois_anime';
UPDATE achievements SET description = 'Participou do White Day (14/03), o dia de retribuir presentes. O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:white_day_anime';
UPDATE achievements SET description = 'Participou do Dia das Mães, celebrando quem cuida e inspira. O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:dia_maes_otaku';
UPDATE achievements SET description = 'Participou do Dia dos Namorados (12/06), celebrando os casais que marcaram os animes. O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:valentines_otaku';
UPDATE achievements SET description = 'Participou da Festa Junina (24/06). O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:festa_junina_otaku';
UPDATE achievements SET description = 'Participou do Dia do Amigo (20/07), celebrando as amizades da jornada otaku. O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:dia_amigo_anime';
UPDATE achievements SET description = 'Participou do Dia da Independência (07/09). O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:independencia_otaku';
UPDATE achievements SET description = 'Participou do Dia do Anime BR (15/12), pela cultura anime brasileira. O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:dia_anime_br';
UPDATE achievements SET description = 'Participou do Natal (24 e 25/12). O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:natal_anime';
UPDATE achievements SET description = 'Participou da Black Friday. O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:black_friday_otaku';
UPDATE achievements SET description = 'Participou da Golden Week (29/04 a 05/05), celebrando a cultura japonesa. O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:golden_week';
UPDATE achievements SET description = 'Participou do Halloween (31/10). O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:halloween_otaku';
UPDATE achievements SET description = 'Participou do Réveillon (31/12). O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:reveillon_otaku';
UPDATE achievements SET description = 'Participou do Ano Novo (01/01). O emblema só sai nessa data, uma vez por ano.' WHERE requirement_type = 'event:ano_novo_otaku';
