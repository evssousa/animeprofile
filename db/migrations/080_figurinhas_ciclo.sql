-- Ciclo das figurinhas (docs/plano-figurinhas-ciclo.md): quanto vale cada repetida na venda. O pacote do dia não precisa de tabela.
INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('venda.comum', 20),
  ('venda.raro', 60),
  ('venda.epico', 200),
  ('venda.lendario', 800);
