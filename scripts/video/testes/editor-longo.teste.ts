// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts)
// Teste puro do editor do vídeo longo (VH8): npx tsx --tsconfig tsconfig.json scripts/video/testes/editor-longo.teste.ts
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { aplicarFormulario, caracteresDoLongo, moverBloco, numerarBlocos } from "../../../app/video/longo/editor-longo";
import { trailerSemSom, validarRoteiroLongo, type RoteiroLongo } from "../../../app/video/longo/roteiro-longo";

const r = JSON.parse(readFileSync("scripts/video/fixtures/resumo-exemplo.json", "utf8")) as RoteiroLongo;
r.blocos.forEach((b, i) => (b.postId = 100 + i));

// Formulário vazio: nada muda.
assert.deepEqual(aplicarFormulario(r, () => null), r);
// Campos editados.
const campos: Record<string, string> = {
  gancho: "  Abertura   nova  ",
  b0_titulo: "Lords 2 adiado de novo",
  b0_status: "rumor",
  b0_clima: "aventura",
  b0_c1_fala: "",
  b0_c0_cartao: "",
  b0_c0_visual: "trailer",
  b1_destaques: "105 mil, 75%, extra",
  mini_a: "dlc  grátis",
  mini_destaque: "7",
  yt_titulo_1: "",
};
const e = aplicarFormulario(r, (k) => campos[k] ?? null);
assert.equal(e.gancho.fala, "Abertura nova");
assert.equal(e.blocos[0].titulo_curto, "Lords 2 adiado de novo");
assert.equal(e.blocos[0].status, "rumor");
assert.equal(e.blocos[0].fatos?.status?.valor, "rumor", "o cartão de status acompanha");
assert.equal(e.blocos[0].clima, "aventura");
assert.equal(e.blocos[0].cenas.length, 2, "cena com fala vazia sai");
assert.equal(e.blocos[0].cenas[0].cartao, undefined, "cartão tirado");
assert.equal(e.blocos[0].cenas[0].visual, "trailer");
assert.deepEqual(e.blocos[1].destaques, ["105 MIL", "75%"], "destaques por vírgula, em maiúsculas, no máximo 2");
assert.deepEqual(e.miniatura.a, ["DLC", "GRÁTIS"]);
assert.equal(e.miniatura.destaqueA, 1, "destaque fora do alcance vai para a última palavra válida");
assert.deepEqual(e.youtube.titulos, [r.youtube.titulos[0]], "título vazio sai");
// Status "—" tira o status e o cartão.
const semStatus = aplicarFormulario(r, (k) => (k === "b2_status" ? "" : null));
assert.equal(semStatus.blocos[2].status, null);
assert.equal(semStatus.blocos[2].fatos?.status, undefined);

// Reordenar: a matéria (postId) acompanha o bloco; posições e rótulos são refeitos (Resumo = contagem regressiva).
const m = moverBloco(r, 2, -1);
assert.deepEqual(m.blocos.map((b) => b.postId), [100, 102, 101]);
assert.deepEqual(m.blocos.map((b) => b.posicao), [3, 2, 1]);
assert.deepEqual(m.blocos.map((b) => b.rotulo), ["Número três.", "Número dois.", "Número um."]);
assert.equal(m.blocos[2].titulo_curto, r.blocos[1].titulo_curto, "o antigo #2 virou o #1");
assert.deepEqual(moverBloco(r, 0, -1), r, "fora do alcance: não mexe");
// Lista: 1..N.
assert.deepEqual(numerarBlocos({ ...r, tipo: "lista" }).blocos.map((b) => b.posicao), [1, 2, 3]);
// Roteiro de exemplo segue válido e o custo bate com as falas.
assert.deepEqual(validarRoteiroLongo(m).filter((x) => !/número 1/.test(x)), []);
assert.ok(caracteresDoLongo(r) > 1000 && caracteresDoLongo(r) < 3000);
// Som do trailer, link de outro vídeo e o antigo "só imagens" (reivindicações do YouTube, 2026-12-31).
const comSom = { ...r, blocos: r.blocos.map((b, i) => (i === 0 ? { ...b, somTrailer: "mudo" as const, trailerUso: "sem" as const, trailerYoutube: "aaaaaaaaaaa" } : b)) };
const s1 = aplicarFormulario(comSom, (k) => ({ b0_som: "", b0_yt: "", b1_som: "com", b1_yt: "https://youtu.be/dQw4w9WgXcQ" })[k] ?? null);
assert.equal(s1.blocos[0].somTrailer, undefined, "vazio volta ao padrão da configuração");
assert.equal(s1.blocos[0].trailerUso, undefined, "o antigo “só imagens” sai ao salvar");
assert.equal(s1.blocos[0].trailerYoutube, undefined, "link vazio tira");
assert.equal(s1.blocos[1].somTrailer, "com");
assert.equal(s1.blocos[1].trailerYoutube, "dQw4w9WgXcQ");
assert.equal(aplicarFormulario(comSom, () => null).blocos[0].somTrailer, "mudo", "campo ausente mantém");
assert.equal(aplicarFormulario(comSom, () => null).blocos[0].trailerYoutube, "aaaaaaaaaaa", "link ausente mantém");
assert.equal(aplicarFormulario(comSom, (k) => (k === "b0_yt" ? "não é link" : null)).blocos[0].trailerYoutube, "aaaaaaaaaaa", "link inválido mantém o anterior");
assert.equal(trailerSemSom({}, true), true, "sem escolha segue o padrão (sem som)");
assert.equal(trailerSemSom({ somTrailer: "normal" }, true), true, "o antigo “normal” também segue o padrão");
assert.equal(trailerSemSom({ somTrailer: "com" }, true), false);
assert.equal(trailerSemSom({ somTrailer: "baixo" }, true), false);
assert.equal(trailerSemSom({}, false), false);
assert.equal(trailerSemSom({ somTrailer: "mudo" }, false), true);
console.log("ok", caracteresDoLongo(r), "caracteres");
