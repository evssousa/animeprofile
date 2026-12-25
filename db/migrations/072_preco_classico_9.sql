-- 072: Clássico (geral, agora de 9) a 1.400 AP, para seguir mais barato por figurinha que o Comum+ de 6 (dono, 2026-12-25). Só muda se ainda estiver no preço anterior.
UPDATE economy_config SET value_int = 1400 WHERE `key` = 'pacote.ap10' AND value_int = 1800;
