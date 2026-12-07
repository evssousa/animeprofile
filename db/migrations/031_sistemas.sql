-- 031: interruptores dos sistemas (docs/plano-sistemas-interruptores.md). Uma linha por sistema em system_config.
-- "admin" = o admin das variaveis ADMIN_* ve (previa); "todos" = visitantes e contas. Valores = o que estava no ar em 2026-12-07.
-- Sem linha para um sistema, vale o `padrao` do catalogo (app/lib/sistemas.ts); um teste confere que os dois batem.
INSERT IGNORE INTO system_config (name, value) VALUES
  ('sistema.quiz',       '{"admin":true,"todos":true}'),
  ('sistema.otaku-tv',   '{"admin":true,"todos":true}'),
  ('sistema.feed',       '{"admin":false,"todos":false}'),
  ('sistema.blog',       '{"admin":true,"todos":true}'),
  ('sistema.figurinhas', '{"admin":true,"todos":true}'),
  ('sistema.quarto',     '{"admin":true,"todos":true}'),
  ('sistema.missoes',    '{"admin":false,"todos":false}'),
  ('sistema.ranking',    '{"admin":false,"todos":false}'),
  ('sistema.mensagens',  '{"admin":false,"todos":false}'),
  ('sistema.checkin',    '{"admin":true,"todos":true}'),
  ('sistema.perfil',     '{"admin":true,"todos":true}'),
  ('sistema.salvos',     '{"admin":true,"todos":true}'),
  ('sistema.loja',       '{"admin":false,"todos":false}'),
  ('sistema.premium',    '{"admin":false,"todos":false}'),
  ('sistema.indicacoes', '{"admin":false,"todos":false}'),
  ('sistema.reportar',   '{"admin":true,"todos":true}');
