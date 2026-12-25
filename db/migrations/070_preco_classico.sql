-- 070: Clássico (geral de 10) a 1.800 AP, para seguir mais barato que dois Comum+ (dono, 2026-12-24). Só muda se ainda estiver no preço anterior.
UPDATE economy_config SET value_int = 1800 WHERE `key` = 'pacote.ap10' AND value_int = 2700;
