-- 036: grupos da Loja (simples / animados / de recompensa). Nos emblemas a categoria "especial" (vendidos em Rubis, com brilho)
-- passa a se chamar "animada": o emblema ganha animação de pulso na tela. Cores: especial = degradê; molduras seguem a categoria importada.
UPDATE cosmetic_items SET category = 'animada' WHERE kind = 'emblema' AND category = 'especial';
