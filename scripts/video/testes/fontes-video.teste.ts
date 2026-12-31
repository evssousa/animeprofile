// NÚCLEO (copiar igual para outro site)
// Teste puro do mapa de fontes (docs/plano-reivindicacoes.md, passo 2): npx tsx --tsconfig tsconfig.json scripts/video/testes/fontes-video.teste.ts
import assert from "node:assert";
import { imagemDoPlano, itensDoRoteiro, juntarTrechos, lerMapa, montarMapa, somDaParte } from "../../../app/video/longo/fontes-video";
import type { RoteiroLongo } from "../../../app/video/longo/roteiro-longo";
import type { Parte, PlanoLongo } from "../horizontal";

const parte = (tipo: Parte["tipo"], ini: number, dur: number, visuais: Parte["visuais"], bloco?: number): Parte => ({ tipo, ini, dur, vozes: [], visuais, cartoes: [], ...(bloco !== undefined ? { bloco } : {}) });
const vis = (tipo: Parte["visuais"][number]["tipo"], ini: number, dur: number, bloco: number) => ({ tipo, ini, dur, bloco, ordem: 0 });

// Gancho com o trailer do item 1; vinheta; item 0 (trailer, dividido, imagem); item 1 sem arquivo de trailer; fechamento com os dois.
const plano: PlanoLongo = {
  total: 40,
  partes: [
    parte("gancho", 0, 5, [vis("trailer", 0, 2.5, 1), vis("trailer", 2.5, 2.5, 1)]),
    parte("vinheta", 5, 2, []),
    parte("bloco", 7, 12, [vis("trailer", 0, 4, 0), vis("dividido", 4, 4, 0), vis("imagem", 8, 4, 0)], 0),
    parte("bloco", 19, 12, [vis("trailer", 0, 6, 1), vis("trailer", 6, 6, 1)], 1),
    parte("fechamento", 31, 6, [vis("trailer", 0, 3, 0), vis("trailer", 3, 3, 1)]),
    parte("telaFinal", 37, 3, [vis("fundo", 0, 3, 0)]),
  ],
};

// Vizinhos iguais se juntam; diferentes não; ordem por início; arredonda.
assert.deepEqual(
  juntarTrechos([
    { ini: 4, fim: 6, fonte: "trailer", bloco: 0, onde: "bloco" },
    { ini: 0, fim: 2, fonte: "trailer", bloco: 0, onde: "bloco" },
    { ini: 2.03, fim: 4, fonte: "trailer", bloco: 0, onde: "bloco" },
    { ini: 6, fim: 6.005, fonte: "trilha", onde: "bloco" },
  ]),
  [{ ini: 0, fim: 6, fonte: "trailer", bloco: 0, onde: "bloco" }],
  "junta os encostados e descarta trecho vazio",
);

const img = imagemDoPlano(plano, [true, false]);
assert.deepEqual(img, [
  { ini: 0, fim: 5, fonte: "imagem", bloco: 1, onde: "gancho" },
  { ini: 5, fim: 7, fonte: "fundo", onde: "vinheta" },
  { ini: 7, fim: 15, fonte: "trailer", bloco: 0, onde: "bloco" },
  { ini: 15, fim: 19, fonte: "imagem", bloco: 0, onde: "bloco" },
  { ini: 19, fim: 31, fonte: "imagem", bloco: 1, onde: "bloco" },
  { ini: 31, fim: 34, fonte: "trailer", bloco: 0, onde: "fechamento" },
  { ini: 34, fim: 37, fonte: "imagem", bloco: 1, onde: "fechamento" },
  { ini: 37, fim: 40, fonte: "fundo", onde: "telaFinal" },
]);

const r = {
  blocos: [
    { jogo: "Demon Slayer", titulo_curto: "Demon", materiais: { trailer: "/x.mp4", imagens: [], youtubeId: "abc123def45", canal: "Aniplex" } },
    { titulo_curto: "Wistoria", materiais: { trailer: "/y.mp4", imagens: [] } },
    { titulo_curto: "Mashle", trailerUso: "sem", materiais: { trailer: "/z.mp4", imagens: [] } },
    { titulo_curto: "One Piece", materiais: { imagens: [] } },
  ],
} as unknown as RoteiroLongo;
assert.deepEqual(itensDoRoteiro(r), [
  { nome: "Demon Slayer", origem: "youtube", youtubeId: "abc123def45", canal: "Aniplex" },
  { nome: "Wistoria", origem: "envio" },
  { nome: "Mashle", origem: "envio" }, // o antigo "só imagens" (trailerUso) é ignorado: todo item tem vídeo
  { nome: "One Piece", origem: "imagens" },
]);

const m = montarMapa({ roteiro: r, plano, temTrailer: [true, false], som: [somDaParte(plano.partes[2], "trilha"), somDaParte(plano.partes[3], "trilha"), { ini: 31, fim: 34, fonte: "trailer", bloco: 0, onde: "fechamento" }] });
assert.equal(m.versao, 1);
assert.equal(m.total, 40);
assert.deepEqual(m.som, [
  { ini: 7, fim: 31, fonte: "trilha", onde: "bloco" },
  { ini: 31, fim: 34, fonte: "trailer", bloco: 0, onde: "fechamento" },
], "a trilha (nossa) de partes vizinhas vira um trecho só");
assert.deepEqual(lerMapa(JSON.parse(JSON.stringify(m))), m, "ida e volta pelo JSON");
assert.equal(lerMapa({ versao: 2 }), null);
assert.equal(lerMapa(null), null);
console.log("ok", img.length, "trechos de imagem");
