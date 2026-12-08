-- 042: cores de destaque do perfil (docs/plano-loja-personalizacao.md). `value` = chave de PALETAS (app/lib/visual-registro.ts).
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('destaque','sakura','Sakura','comum',1000,'coins',NULL,'sakura',NULL,NULL,10),
  ('destaque','oceano','Oceano','comum',1000,'coins',NULL,'oceano',NULL,NULL,20),
  ('destaque','esmeralda','Esmeralda','comum',1000,'coins',NULL,'esmeralda',NULL,NULL,30),
  ('destaque','ametista','Ametista','comum',1000,'coins',NULL,'ametista',NULL,NULL,40),
  ('destaque','ambar','Âmbar','comum',1000,'coins',NULL,'ambar',NULL,NULL,50),
  ('destaque','turquesa','Turquesa','comum',1000,'coins',NULL,'turquesa',NULL,NULL,60),
  ('destaque','grafite','Grafite','comum',1000,'coins',NULL,'grafite',NULL,NULL,70);
