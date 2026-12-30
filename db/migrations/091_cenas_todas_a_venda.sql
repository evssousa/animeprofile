-- 091: as 12 cenas de visita que entrariam em levas (090) ficam à venda já (pedido do dono, 2026-12-30).
UPDATE cosmetic_items SET available_from = NULL
 WHERE kind = 'visita' AND id IN ('impacto','geada','corte','tesouro','saque','corvos','energia','tempo','alvo','cometa','gigante','sombras');
