-- 047: estilos do comentário (docs/plano-loja-personalizacao.md, fatia 9). `value` = forma (FORMAS_COMENTARIO), `tint` = cor no tema escuro,
-- `value_light` = cor no tema claro (contraste >= 4,5 contra branco, conferido por teste).
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('comentario','barra-sakura','Barra Sakura','comum',600,'coins',NULL,'barra','#be185d','#f472b6',10),
  ('comentario','barra-ceu','Barra Céu','comum',600,'coins',NULL,'barra','#0369a1','#38bdf8',20),
  ('comentario','barra-menta','Barra Menta','comum',600,'coins',NULL,'barra','#047857','#34d399',30),
  ('comentario','barra-ouro','Barra Ouro','comum',800,'coins',NULL,'barra','#946200','#ffb330',40),
  ('comentario','contorno-lavanda','Contorno Lavanda','comum',900,'coins',NULL,'contorno','#6d28d9','#a78bfa',50),
  ('comentario','realce-sakura','Realce Sakura','especial',1200,'coins',NULL,'realce','#be185d','#f472b6',60),
  ('comentario','realce-ceu','Realce Céu','especial',1200,'coins',NULL,'realce','#0369a1','#38bdf8',70),
  ('comentario','realce-ouro','Realce Ouro','especial',1500,'coins',NULL,'realce','#946200','#ffb330',80),
  ('comentario','realce-ciano','Realce Ciano','especial',1800,'coins',NULL,'realce','#0e7490','#22d3ee',90);
