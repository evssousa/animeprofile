# Peças de divulgação (docs/plano-divulgacao-instagram.md)

`quarto-f1` (feed) e `quarto-s1` (story) são finais (fatia 2); `quarto-r1` (Reel) é final, sem narração (fatia 3).

Reel: `capturar-reel.mjs <estado.json>`, depois `aparar-reel.mjs` e `reel.mjs` (quadros, trilha e efeitos) geram `saida/quarto-r1.mp4` e a capa.

1. `capturar.mjs <estado.json>`: fotografa o quarto de exemplo com 0, 6, 12 e todas as peças (precisa do site local; tira e repõe peças só no banco local) e os bonecos grandes de ana e lia.
2. `aparar.mjs`: recorta as quatro fotos pela mesma caixa, apara os bonecos grandes e copia os pequenos de `public/mundo/exemplo/`.
3. `gerar.mjs`: feed, story e roteiro do Reel em `saida/` (fora do git).
4. `desenho/fotos.mjs`: imagens do desenho da tela do painel (números inventados).

Peças do site inteiro (`site-*`): `npm run build`, `objetos.mjs`, `gerar-site.mjs` e `reel-site.mjs <1|2|3>`; saem em `saida/fixados/`. A narração dos Reels fica em `saida/voz/reel-N.mp3` (ElevenLabs) e os tempos em `pecas/voz.js`; `reel-site.mjs N som` refaz só o áudio.
