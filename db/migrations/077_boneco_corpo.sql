-- Foto de corpo inteiro do boneco (topo do perfil), tirada no navegador junto com a do rosto. NULL: ainda não foi tirada.
ALTER TABLE avatars ADD COLUMN body_url VARCHAR(500) NULL AFTER face_url;
