-- 059: até 3 Nakamas fixados no perfil (docs/plano-quarto-amizades-retorno.md, fatia 8). JSON em texto com os ids.
ALTER TABLE profiles ADD COLUMN pinned_bonds TEXT NULL;
