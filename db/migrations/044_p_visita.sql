-- 044: efeitos de visita (docs/plano-loja-personalizacao.md, fatia 5). `value` = chave de VISITAS (app/lib/visual-registro.ts).
-- Neve e Confete só são vendidos de 1/12/2026 a 31/1/2027 (available_from/until); quem comprou continua com eles.
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order, available_from, available_until) VALUES
  ('visita','petalas','Pétalas','comum',2500,'coins',NULL,'petalas',NULL,NULL,10,NULL,NULL),
  ('visita','estrelas','Estrelas','comum',2500,'coins',NULL,'estrelas',NULL,NULL,20,NULL,NULL),
  ('visita','confete','Confete','especial',3000,'coins',NULL,'confete',NULL,NULL,30,'2026-12-01 00:00:00.000','2027-01-31 23:59:59.999'),
  ('visita','neve','Neve','especial',2500,'coins',NULL,'neve',NULL,NULL,40,'2026-12-01 00:00:00.000','2027-01-31 23:59:59.999');
