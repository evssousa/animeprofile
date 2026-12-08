-- 043: a cor de destaque do perfil foi retirada (decisão do dono em 2026-12-08: a mudança de cor quase não aparecia).
-- Some da loja e das escolhas. As linhas de posse (`user_cosmetics`, kind 'destaque') ficam para o reembolso de compras de teste.
DELETE FROM user_slots WHERE slot = 'destaque';
DELETE FROM cosmetic_items WHERE kind = 'destaque';
DELETE FROM system_config WHERE name = 'sistema.p-destaque';
