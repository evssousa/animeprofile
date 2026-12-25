-- 071: álbum criado no painel nasce em rascunho: não aparece no site e as figurinhas dele ficam fora do sorteio (active = 0) até publicar.
ALTER TABLE sticker_albums ADD COLUMN draft TINYINT(1) NOT NULL DEFAULT 0;
