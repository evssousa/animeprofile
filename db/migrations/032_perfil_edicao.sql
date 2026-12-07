-- 032: Editar perfil (docs/plano-editar-perfil.md). Aniversario visivel (so dia e mes) e redes/links do perfil.
-- `links` guarda JSON como texto: [{"rede":"instagram","usuario":"fulano"}].
ALTER TABLE profiles
  ADD COLUMN show_birthday TINYINT(1) NOT NULL DEFAULT 0 AFTER birthdate,
  ADD COLUMN links TEXT NULL AFTER location;
