-- Coluna do perfil (docs/plano-coluna-perfil.md): até 4 conquistas que o dono escolheu mostrar (lista de ids, na ordem). Vazio = as mais raras.
ALTER TABLE profiles ADD COLUMN pinned_achievements LONGTEXT NULL;
