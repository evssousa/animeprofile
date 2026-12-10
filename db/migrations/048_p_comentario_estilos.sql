-- 048: mais estilos do comentário, mais ricos (neon, neon pulsante, mangá, névoa, aspas, pontilhado). Mesma regra da 047:
-- `value` = forma (FORMAS_COMENTARIO), `tint` = cor no tema escuro, `value_light` = cor no tema claro (contraste >= 4,5 contra branco).
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('comentario','pontilhado-ouro','Pontilhado Ouro','comum',900,'coins',NULL,'pontilhado','#946200','#ffb330',100),
  ('comentario','pontilhado-menta','Pontilhado Menta','comum',900,'coins',NULL,'pontilhado','#047857','#34d399',110),
  ('comentario','nevoa-lavanda','Névoa Lavanda','especial',1200,'coins',NULL,'nevoa','#6d28d9','#a78bfa',120),
  ('comentario','nevoa-ceu','Névoa Céu','especial',1200,'coins',NULL,'nevoa','#0369a1','#38bdf8',130),
  ('comentario','manga-sakura','Mangá Sakura','especial',1500,'coins',NULL,'manga','#be185d','#f472b6',140),
  ('comentario','manga-ouro','Mangá Ouro','especial',1500,'coins',NULL,'manga','#946200','#ffb330',150),
  ('comentario','aspas-menta','Aspas Menta','especial',1500,'coins',NULL,'aspas','#047857','#34d399',160),
  ('comentario','aspas-sakura','Aspas Sakura','especial',1500,'coins',NULL,'aspas','#be185d','#f472b6',170),
  ('comentario','neon-sakura','Neon Sakura','especial',1800,'coins',NULL,'neon','#be185d','#f472b6',180),
  ('comentario','neon-ciano','Neon Ciano','especial',1800,'coins',NULL,'neon','#0e7490','#22d3ee',190),
  ('comentario','neon-ouro','Neon Ouro','especial',2200,'coins',NULL,'neon','#946200','#ffb330',200),
  ('comentario','pulso-sakura','Neon Pulsante Sakura','animada',2800,'coins',NULL,'pulso','#be185d','#f472b6',210),
  ('comentario','pulso-ciano','Neon Pulsante Ciano','animada',2800,'coins',NULL,'pulso','#0e7490','#22d3ee',220);
