// NÚCLEO (copiar igual para outro site)
// Teste puro dos "problemas com direitos autorais": npx tsx --tsconfig tsconfig.json scripts/video/testes/direitos.teste.ts
import assert from "node:assert";
import { lerProblemas, oQueTem, paraCorrecoes, problemaValido } from "../../../app/video/longo/direitos";
import type { MapaFontes } from "../../../app/video/longo/fontes-video";

// Formato novo e o antigo do passo 3.
const l = lerProblemas([
  { id: "a", ini: 70, fim: 100, tipo: "audio", criadoEm: "x" },
  { id: "b", ini: 12, fim: 40, tipo: "video", criadoEm: "y" },
  { id: "c", nome: "Velho", tipo: "tudo", trechos: [{ ini: 5, fim: 8 }], criadaEm: "z" },
  { id: "d", tipo: "som", trechos: [{ ini: 200, fim: 210 }, { ini: 3, fim: 1 }] },
  null,
  "lixo",
]);
assert.deepEqual(l.map((p) => [p.ini, p.fim, p.tipo]), [[5, 8, "video"], [5, 8, "audio"], [12, 40, "video"], [70, 100, "audio"], [200, 210, "audio"]]);
assert.deepEqual(lerProblemas(null), []);
assert.deepEqual(paraCorrecoes(l.slice(0, 1)), [{ ini: 5, fim: 8, tipo: "video" }]);
assert.equal(problemaValido({ ini: 10, fim: 5 }), "O fim precisa ser depois do começo.");
assert.equal(problemaValido({ ini: 500, fim: 510 }, 300), "Esse começo passa do fim do vídeo.");
assert.equal(problemaValido({ ini: Number.NaN, fim: 5 }), "Use minutos e segundos, como 1:23.");
assert.equal(problemaValido({ ini: 10, fim: 20 }, 300), null);

const m: MapaFontes = {
  versao: 1,
  total: 120,
  itens: [{ nome: "Demon Slayer", origem: "youtube" }, { nome: "Wistoria", origem: "youtube" }],
  imagem: [
    { ini: 0, fim: 30, fonte: "trailer", bloco: 0, onde: "bloco" },
    { ini: 30, fim: 33, fonte: "ficha", bloco: 0, onde: "bloco" },
    { ini: 33, fim: 60, fonte: "trailer", bloco: 1, onde: "bloco" },
  ],
  som: [{ ini: 0, fim: 60, fonte: "trilha", onde: "bloco" }],
};
assert.equal(oQueTem(m, { ini: 20, fim: 40, tipo: "video" }), "trailer de Demon Slayer, trailer de Wistoria, tela de informação");
assert.equal(oQueTem(m, { ini: 20, fim: 40, tipo: "audio" }), "nossa trilha");
assert.equal(oQueTem(null, { ini: 1, fim: 2, tipo: "video" }), null);
assert.equal(oQueTem(m, { ini: 100, fim: 110, tipo: "video" }), null);
console.log("ok direitos");
