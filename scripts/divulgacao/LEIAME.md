# Peças de divulgação (docs/plano-divulgacao-instagram.md)

`quarto-f1` (feed) e `quarto-s1` (story) são finais (fatia 2); `quarto-r1` ainda é só o roteiro (fatia 3).

1. `capturar.mjs <estado.json>`: fotografa o quarto de exemplo com 0, 6, 12 e todas as peças (precisa do site local; tira e repõe peças só no banco local) e os bonecos grandes de ana e lia.
2. `aparar.mjs`: recorta as quatro fotos pela mesma caixa, apara os bonecos grandes e copia os pequenos de `public/mundo/exemplo/`.
3. `gerar.mjs`: feed, story e roteiro do Reel em `saida/` (fora do git).
4. `desenho/fotos.mjs`: imagens do desenho da tela do painel (números inventados).
