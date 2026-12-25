-- 069: Comum+ a 1.000 AP (pedido do dono, 2026-12-24). Só muda se ainda estiver no preço da 068, para não desfazer ajuste do painel.
UPDATE economy_config SET value_int = 1000 WHERE `key` = 'pacote.geral5_comum' AND value_int = 1400;
