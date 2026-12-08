-- 041: a forma do avatar foi retirada (decisão do dono em 2026-12-08: com moldura a forma não valia e as formas cortavam a foto).
-- Some da loja e das escolhas. As linhas de posse (`user_cosmetics`, kind 'forma') ficam para o reembolso das compras de teste.
DELETE FROM user_slots WHERE slot = 'forma';
DELETE FROM cosmetic_items WHERE kind = 'forma';
DELETE FROM system_config WHERE name = 'sistema.p-forma';
