-- 058: Vitrine da semana (docs/plano-quarto-amizades-retorno.md, fatia 7). Móvel "só na vitrine" sai da loja fixa e só
-- fica à venda na semana em que é sorteado. Não muda nenhum móvel existente.
ALTER TABLE world_items ADD COLUMN weekly_only TINYINT(1) NOT NULL DEFAULT 0;
INSERT IGNORE INTO economy_config (`key`, value_int) VALUES ('quarto.vitrine_qtd', 4);
