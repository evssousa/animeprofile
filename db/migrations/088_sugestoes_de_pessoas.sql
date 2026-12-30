-- Pessoas (docs/plano-pessoas.md): quem não quer aparecer nas sugestões. Todo mundo começa aparecendo.
ALTER TABLE profiles ADD COLUMN hide_from_suggestions TINYINT(1) NOT NULL DEFAULT 0;
