-- 068: pacotes novos. Geral: 10 figurinhas, ou 5 com raridade mínima (comum, rara, épica, só lendária). Álbum: só o de 5.
-- Preços em AP Coins, ajustáveis em /admin, Custos. As chaves dos pacotes antigos ficam no banco, sem uso.
INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('pacote.album5', 2300),
  ('pacote.geral5_comum', 1400),
  ('pacote.geral5_raro', 3000),
  ('pacote.geral5_epico', 9000),
  ('pacote.geral5_lendario', 30000);
