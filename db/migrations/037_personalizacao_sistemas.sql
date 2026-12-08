-- 037: interruptores da personalização da Loja (docs/plano-loja-personalizacao.md). Um sistema `p-<recurso>` por recurso.
-- Molduras, cores e emblemas já estão no ar (ligados); os novos nascem desligados. Sem linha vale o padrão do catálogo (um teste confere os dois).
INSERT IGNORE INTO system_config (name, value) VALUES
  ('sistema.p-moldura', '{"admin":true,"todos":true}'),
  ('sistema.p-cor', '{"admin":true,"todos":true}'),
  ('sistema.p-emblema', '{"admin":true,"todos":true}'),
  ('sistema.p-forma', '{"admin":false,"todos":false}'),
  ('sistema.p-destaque', '{"admin":false,"todos":false}'),
  ('sistema.p-visita', '{"admin":false,"todos":false}'),
  ('sistema.p-cartao', '{"admin":false,"todos":false}'),
  ('sistema.p-titulo', '{"admin":false,"todos":false}'),
  ('sistema.p-comentario', '{"admin":false,"todos":false}'),
  ('sistema.p-capa', '{"admin":false,"todos":false}'),
  ('sistema.p-efeito', '{"admin":false,"todos":false}'),
  ('sistema.p-aura', '{"admin":false,"todos":false}'),
  ('sistema.p-pilula', '{"admin":false,"todos":false}'),
  ('sistema.p-curtida', '{"admin":false,"todos":false}'),
  ('sistema.p-fundo', '{"admin":false,"todos":false}'),
  ('sistema.p-fonte', '{"admin":false,"todos":false}'),
  ('sistema.p-status', '{"admin":false,"todos":false}'),
  ('sistema.p-favoritos', '{"admin":false,"todos":false}'),
  ('sistema.p-modelo', '{"admin":false,"todos":false}'),
  ('sistema.p-assinatura', '{"admin":false,"todos":false}'),
  ('sistema.p-marca', '{"admin":false,"todos":false}');
