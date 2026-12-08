-- 040: formas do avatar (docs/plano-loja-personalizacao.md, fatia 3). `value` = chave de FORMAS_AVATAR (app/lib/visual-registro.ts).
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('forma','quadrado','Quadrado','comum',800,'coins',NULL,'quadrado',NULL,NULL,10),
  ('forma','losango','Losango','comum',1000,'coins',NULL,'losango',NULL,NULL,20),
  ('forma','hexagono','Hexágono','especial',1200,'coins',NULL,'hexagono',NULL,NULL,110),
  ('forma','coracao','Coração','especial',1500,'coins',NULL,'coracao',NULL,NULL,120),
  ('forma','estrela','Estrela','especial',2000,'coins',NULL,'estrela',NULL,NULL,130);
