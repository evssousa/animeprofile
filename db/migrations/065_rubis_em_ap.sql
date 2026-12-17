-- 065: com o Premium desligado, o que custa ou paga Rubis passa a custar ou pagar AP Coins (docs/plano-rubis-em-ap.md).
-- Uma taxa por tipo, porque os preços em Rubis do site antigo seguem escalas diferentes. Ajustáveis em /admin, Custos.
INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('rubi.ap_pacotes', 1000),
  ('rubi.ap_moldura', 3000),
  ('rubi.ap_cor', 50),
  ('rubi.ap_emblema', 75),
  ('rubi.ap_outros', 50);
