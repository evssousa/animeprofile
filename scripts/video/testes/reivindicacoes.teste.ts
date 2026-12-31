// NÚCLEO (copiar igual para outro site)
// Teste puro das reivindicações do YouTube (passo 3): npx tsx --tsconfig tsconfig.json scripts/video/testes/reivindicacoes.teste.ts
import assert from "node:assert";
import { idYoutube } from "../../../app/video/longo/editor-longo";
import { mapaDosCapitulos, type MapaFontes } from "../../../app/video/longo/fontes-video";
import { aplicarCorrecoes, blocoDoItem, diagnosticar, lerReivindicacao, lerTempo, mmss, type Reivindicacao } from "../../../app/video/longo/reivindicacoes";
import type { RoteiroLongo } from "../../../app/video/longo/roteiro-longo";

// Tempos.
assert.equal(lerTempo("1:23"), 83);
assert.equal(lerTempo("01:02:03"), 3723);
assert.ok(Number.isNaN(lerTempo("1:75")));
assert.ok(Number.isNaN(lerTempo("abc")));
assert.equal(mmss(83), "1:23");
assert.equal(mmss(3723), "1:02:03");

// Texto colado do YouTube Studio.
const t1 = lerReivindicacao(`Conteúdo reivindicado
『劇場版「鬼滅の刃」無限城編』本予告
Direitos autorais · Visual
Vídeo bloqueado no mundo todo
Conteúdo encontrado no seu vídeo: 1:12 – 2:05, 8:40 – 8:44`);
assert.equal(t1.nome, "『劇場版「鬼滅の刃」無限城編』本予告");
assert.equal(t1.tipo, "imagem");
assert.equal(t1.efeito, "mundo");
assert.deepEqual(t1.trechos, [{ ini: 72, fim: 125 }, { ini: 520, fim: 524 }]);
const t2 = lerReivindicacao("I-BULL - ibuWhile\njo0ji\nDireitos autorais Áudio\nVídeo bloqueado em alguns territórios.\n3:10 a 3:42");
assert.equal(t2.nome, "I-BULL - ibuWhile");
assert.equal(t2.tipo, "som");
assert.equal(t2.efeito, "paises");
assert.deepEqual(t2.trechos, [{ ini: 190, fim: 222 }]);
const t3 = lerReivindicacao("THE ONE PIECE | Official Trailer\nVisual\nNão há impacto no vídeo.\n0:05 0:20");
assert.equal(t3.efeito, "nenhum");
assert.deepEqual(t3.trechos, [{ ini: 5, fim: 20 }], "horários soltos viram pares");
assert.deepEqual(lerReivindicacao("nada aqui").trechos, []);

// Mapa: item 0 (Demon Slayer, Aniplex) de 10 a 40 e no fechamento 100–104; item 1 de 40 a 70 só com som de trailer.
const mapa: MapaFontes = {
  versao: 1,
  total: 110,
  itens: [
    { nome: "Demon Slayer", origem: "youtube", youtubeId: "aaaaaaaaaaa", canal: "Aniplex", materia: 3 },
    { nome: "Wistoria", origem: "youtube", youtubeId: "bbbbbbbbbbb", materia: 5 },
  ],
  imagem: [
    { ini: 0, fim: 10, fonte: "fundo", onde: "vinheta" },
    { ini: 10, fim: 40, fonte: "trailer", bloco: 0, onde: "bloco" },
    { ini: 40, fim: 70, fonte: "trailer", bloco: 1, onde: "bloco" },
    { ini: 70, fim: 100, fonte: "imagem", bloco: 1, onde: "bloco" },
    { ini: 100, fim: 104, fonte: "trailer", bloco: 0, onde: "fechamento" },
  ],
  som: [
    { ini: 10, fim: 40, fonte: "trilha", onde: "bloco" },
    { ini: 40, fim: 70, fonte: "trailer", bloco: 1, onde: "bloco" },
    { ini: 70, fim: 110, fonte: "trilha", onde: "bloco" },
  ],
};
const d1 = diagnosticar(mapa, { tipo: "imagem", efeito: "mundo", trechos: [{ ini: 12, fim: 38 }] });
assert.equal(d1.candidatos[0].nome, "Demon Slayer");
assert.equal(d1.candidatos[0].canal, "Aniplex");
assert.equal(d1.candidatos[0].fracao, 1);
assert.equal(d1.sugestao, "outro", "imagem bloqueada: trocar de vídeo (nunca só imagens)");
assert.deepEqual(d1.aparicoes, [{ ini: 10, fim: 40, onde: "bloco" }, { ini: 100, fim: 104, onde: "fechamento" }], "também no fechamento");
const d2 = diagnosticar(mapa, { tipo: "som", efeito: "paises", trechos: [{ ini: 45, fim: 60 }] });
assert.equal(d2.candidatos[0].nome, "Wistoria");
assert.equal(d2.sugestao, "mudo");
const d3 = diagnosticar(mapa, { tipo: "som", efeito: "paises", trechos: [{ ini: 15, fim: 30 }] });
assert.equal(d3.candidatos.length, 0);
assert.equal(d3.sugestao, "nada");
assert.match(d3.aviso ?? "", /não tem som de trailer/);
assert.equal(diagnosticar(mapa, { tipo: "imagem", efeito: "nenhum", trechos: [{ ini: 41, fim: 50 }] }).sugestao, "nada", "sem impacto: deixar");
assert.equal(diagnosticar(mapa, { tipo: "tudo", efeito: "mundo", trechos: [{ ini: 41, fim: 50 }] }).sugestao, "outro");

// Correção no roteiro (blocos reordenados depois da montagem: acha pela matéria).
const r = { blocos: [{ titulo_curto: "Wistoria", materia: 5, posicao: 1 }, { titulo_curto: "Demon", jogo: "Demon Slayer", materia: 3, posicao: 2, trailerUso: "sem", trailerYoutube: "aaaaaaaaaaa" }, { titulo_curto: "Mashle", materia: 7, posicao: 3 }] } as unknown as RoteiroLongo;
const base = { tipo: "imagem", efeito: "mundo", trechos: [], diag: d1, itens: [], criadaEm: "" } as unknown as Omit<Reivindicacao, "id" | "acao">;
const lista: Reivindicacao[] = [
  { ...base, id: "a", nome: "Demon", acao: "outro", bloco: 0, item: { nome: "Demon Slayer", materia: 3 } },
  { ...base, id: "b", nome: "Música", acao: "mudo", item: { nome: "Wistoria", materia: 5 } },
  { ...base, id: "c", nome: "Outro", acao: "outro", youtube: "ccccccccccc", item: { nome: "Mashle", materia: 7 } },
  { ...base, id: "d", nome: "Nada", acao: "nada", item: { nome: "Mashle", materia: 7 } },
  { ...base, id: "e", nome: "Sumiu", acao: "mudo", item: { nome: "Bleach", materia: 99 } },
];
assert.equal(blocoDoItem(r, { nome: "Demon Slayer", materia: 3 }), 1);
const c = aplicarCorrecoes(r, lista);
assert.equal(c.roteiro.blocos[1].trailerUso, undefined, "o antigo “só imagens” sai");
assert.equal(c.roteiro.blocos[1].trailerYoutube, undefined, "o link bloqueado sai: a montagem procura outro");
assert.equal(c.roteiro.blocos[0].somTrailer, "mudo");
assert.equal(c.roteiro.blocos[2].trailerYoutube, "ccccccccccc");
assert.deepEqual(c.aplicadas, ["a", "b", "c"]);
assert.deepEqual(c.semItem, ["e"]);
assert.equal(r.blocos[1].trailerUso, "sem", "não muda o roteiro original");

// Mapa aproximado pelos capítulos.
const ap = mapaDosCapitulos([{ t: 0, rotulo: "Abertura" }, { t: 20, rotulo: "Wistoria" }, { t: 50, rotulo: "Demon" }, { t: 80, rotulo: "Fechamento" }], 95, r)!;
assert.equal(ap.aproximado, true);
const da = diagnosticar(ap, { tipo: "imagem", efeito: "mundo", trechos: [{ ini: 55, fim: 70 }] });
assert.equal(da.candidatos[0].nome, "Demon Slayer");
assert.equal(da.aproximado, true);
assert.match(da.aviso ?? "", /capítulos/);

// Link do YouTube.
assert.equal(idYoutube("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3"), "dQw4w9WgXcQ");
assert.equal(idYoutube("youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
assert.equal(idYoutube("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
assert.equal(idYoutube("https://example.com"), null);
console.log("ok reivindicações");
