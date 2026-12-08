-- 045: modelos do cartão para compartilhar (docs/plano-loja-personalizacao.md, fatia 6). `value` = chave de MODELOS_CARTAO.
-- O modelo "simples" é grátis e não é item. A posse vale por ter comprado (escolher o modelo é feito na hora de gerar o cartão).
INSERT IGNORE INTO cosmetic_items (kind, id, label, category, price, currency, level_required, value, value_light, tint, sort_order) VALUES
  ('cartao','manga','Mangá','comum',800,'coins',NULL,'manga',NULL,NULL,10),
  ('cartao','neon','Neon','comum',800,'coins',NULL,'neon',NULL,NULL,20),
  ('cartao','poster','Pôster','especial',1200,'coins',NULL,'poster',NULL,NULL,30);
