-- 054: Quarto Otaku, a sequência passa a pagar (docs/plano-quarto-amizades-retorno.md, fatia 1). Estrelas do laço, valores dos
-- marcos, teto social semanal e a regra da conta apta. Não mexe em dados existentes.
ALTER TABLE room_bonds ADD COLUMN stars TINYINT UNSIGNED NOT NULL DEFAULT 0;

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('social.teto_semana_ap', 150), ('social.apto_dias', 3), ('social.apto_nivel', 3),
  ('social.marco_3', 5), ('social.marco_7', 15), ('social.marco_14', 25), ('social.marco_30', 50);

INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('u_laco_dias_7', 'sequencia_laco', 'unica', 7, 60, 30, 'Mantenha 7 dias seguidos com alguém', 'Você e a outra pessoa precisam interagir no mesmo dia, 7 dias seguidos.', '/quarto', 230, 1, NULL);
