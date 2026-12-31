-- 096: memória de reivindicações do YouTube, passo 4 (docs/plano-reivindicacoes.md, 2026-12-31). O anime do vídeo bloqueado:
-- com 2 vídeos diferentes do mesmo anime bloqueados, trocar de vídeo não resolve (o dono das cenas bloqueia qualquer um).
ALTER TABLE video_fontes_bloqueadas ADD COLUMN anime_id INT UNSIGNED NULL AFTER canal, ADD KEY ix_vfb_anime (anime_id);
-- 1ª regra: a Aniplex bloqueou o trailer do Demon Slayer no mundo todo (Lista #3). Vídeos do canal dela são trocados na montagem.
INSERT INTO video_fontes_bloqueadas (canal, bloqueia, motivo) VALUES ('Aniplex', 'imagem', 'Lista #3: trailer do Demon Slayer bloqueado no mundo todo');
