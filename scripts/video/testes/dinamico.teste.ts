// NÚCLEO (copiar igual para outro site)
// Teste puro da montagem dinâmica e da correção por trecho (docs/plano-reivindicacoes.md, parte 2):
// npx tsx --tsconfig tsconfig.json scripts/video/testes/dinamico.teste.ts
import assert from "node:assert";
import { readFileSync } from "node:fs";
import type { RoteiroLongo } from "../../../app/video/longo/roteiro-longo";
import type { PlanoLongo } from "../horizontal";
import { corrigirPlanoTV, cortesDinamicos, DINAMICO, juntarIntervalos, planoTV, recortarTrechos, sorteio, substituirJanela, type DuracoesVozTV, type TrailerInfo } from "../horizontal-tv";

const base = JSON.parse(readFileSync("scripts/video/fixtures/resumo-tv-exemplo.json", "utf8")) as RoteiroLongo;
const ficha = (nome: string) => ({ nome, generos: ["Ação"], onde: ["NETFLIX"], nota: 80, episodios: 12 });
const r: RoteiroLongo = { ...base, blocos: base.blocos.map((b, i) => ({ ...b, ficha: ficha(`Anime ${i}`) })) };
const pts = Array.from({ length: 40 }, (_, k) => 4 + k * 2.1);
const trailers: TrailerInfo[] = r.blocos.map(() => ({ dur: 95, pts, temAudio: true, lufs: -20 }));
const d: DuracoesVozTV = { gancho: 9, desfile: 8, nomesDesfile: [3.2, 4.8, 6.6], blocos: r.blocos.map(() => ({ gancho: 5, cenas: [6, 7, 6] })), fechamento: 9 };
const opc = { fracaoVozMin: 0.6, pausaMaxS: 10, dinamico: true, semente: 42 };

// Sorteio repetível.
const s1 = sorteio(7), s2 = sorteio(7);
assert.deepEqual([s1(), s1(), s1()], [s2(), s2(), s2()]);

// Cortes curtos em pontos diferentes, sem repetir trecho.
const usados: [number, number][] = [];
const cortes = cortesDinamicos(trailers[0], 20, sorteio(3), usados);
assert.ok(Math.abs(cortes.reduce((a, c) => a + c.dur, 0) - 20) < 1e-6, "cobre a duração");
assert.ok(cortes.every((c) => c.dur <= DINAMICO.corteMax + DINAMICO.corteMin + 1e-6), "nenhum corte longo");
assert.ok(cortes.length >= 6, `vários cortes (${cortes.length})`);
for (let k = 1; k < cortes.length; k++) assert.ok(Math.abs(cortes[k].ss - (cortes[k - 1].ss + cortes[k - 1].dur)) > 0.5, "não continua o corte anterior");
const sobrepoe = cortes.some((a, i) => cortes.some((b, j) => i < j && a.ss < b.ss + b.dur - 1e-6 && b.ss < a.ss + a.dur - 1e-6));
assert.ok(!sobrepoe, "não repete cena");

// Plano dinâmico: mesmo total e mesmos cortes com a mesma semente; partes em sequência sem buraco.
const p = planoTV(r, d, trailers, opc);
const p2 = planoTV(r, d, trailers, opc);
assert.deepEqual(p, p2, "repetível");
const antigo = planoTV(r, d, trailers, { fracaoVozMin: 0.6, pausaMaxS: 10 });
assert.equal(p.total, antigo.total, "a duração não muda (só o que aparece)");
for (const x of p.partes) {
  const soma = x.visuais.reduce((a, v) => a + v.dur, 0);
  assert.ok(Math.abs(soma - x.dur) < 0.02, `${x.tipo}: visuais cobrem a parte (${soma} de ${x.dur})`);
  for (const v of x.visuais) if (v.tipo === "trailer") assert.ok(v.dur <= DINAMICO.corteMax + DINAMICO.corteMin + 0.01 || x.tipo === "desfile", `${x.tipo}: corte longo ${v.dur}`);
}
const blocos = p.partes.filter((x) => x.tipo === "bloco");
for (const x of blocos) {
  assert.deepEqual(x.janelas?.painel, [0, x.dur], "ficha fixa à direita no bloco inteiro");
  assert.equal(x.janelas?.selos, undefined, "sem selos (o painel já mostra)");
  assert.ok(x.visuais.every((v) => v.lado === "esquerda"), "todo o vídeo do bloco na área da esquerda");
  assert.ok(x.visuais.every((v) => v.tipo !== "dividido" && v.tipo !== "ficha"), "sem tela dividida avulsa nem ficha em tela cheia");
  assert.equal(x.cartoes.length, 0);
}
assert.ok(p.partes.find((x) => x.tipo === "fechamento")!.visuais.every((v) => v.tipo === "lista"), "fechamento com a lista");
assert.deepEqual(p.partes.find((x) => x.tipo === "telaFinal")!.visuais.map((v) => [v.tipo, v.ordem]), [["lista", -1]]);

// Troca de janela: corta na borda e o pedaço de depois anda o ss.
const vs = substituirJanela([{ tipo: "trailer", ini: 0, dur: 4, bloco: 1, ordem: 0, ss: 10 }], 1, 2.5, () => ({ tipo: "ficha", ini: 0, dur: 0, bloco: 1, ordem: 0 }));
assert.deepEqual(vs, [
  { tipo: "trailer", ini: 0, dur: 1, bloco: 1, ordem: 0, ss: 10 },
  { tipo: "ficha", ini: 1, dur: 1.5, bloco: 1, ordem: 0 },
  { tipo: "trailer", ini: 2.5, dur: 1.5, bloco: 1, ordem: 0, ss: 12.5 },
]);

// Correção: imagem no trecho vira ficha (bloco) ou lista (fora de bloco); a linha do tempo não muda; som sai nos dois tipos.
const b1 = blocos[1];
const alvo = { ini: b1.ini + 8, fim: b1.ini + 12, tipo: "video" as const };
const gancho = p.partes.find((x) => x.tipo === "gancho")!;
const c = corrigirPlanoTV(p, r, [alvo, { ini: gancho.ini + 1, fim: gancho.ini + 2, tipo: "video" }, { ini: 100, fim: 103, tipo: "audio" }]);
assert.equal(c.plano.total, p.total);
const emJanela = (pl: PlanoLongo, a: number, b: number) => pl.partes.flatMap((x) => x.visuais.map((v) => ({ ...v, g0: x.ini + v.ini, g1: x.ini + v.ini + v.dur }))).filter((v) => v.g1 > a + 1e-6 && v.g0 < b - 1e-6);
assert.ok(emJanela(c.plano, alvo.ini - 0.4, alvo.fim + 0.4).every((v) => v.tipo === "ficha" || v.tipo === "lista" || v.tipo === "fundo"), "nenhum trailer no trecho reivindicado");
assert.ok(emJanela(c.plano, gancho.ini + 0.6, gancho.ini + 2.4).every((v) => v.tipo === "lista"), "no gancho entra a lista");
for (const x of c.plano.partes) assert.ok(Math.abs(x.visuais.reduce((a, v) => a + v.dur, 0) - x.dur) < 0.02, "continua cobrindo a parte");
assert.deepEqual(c.semSomTrailer.length, 3);

// Com material do dono: vídeo substituto no bloco 1 e 4 imagens no bloco 0 (no gancho, do destaque).
const mat = [{ fotos: 4 }, { video: { dur: 60, pts: [5, 12, 20, 33, 41, 50], temAudio: false, lufs: null }, fotos: 0 }];
const cm = corrigirPlanoTV(p, r, [alvo, { ini: blocos[0].ini + 10, fim: blocos[0].ini + 16, tipo: "video" }], mat, 42);
assert.equal(cm.plano.total, p.total);
const noAlvo = emJanela(cm.plano, alvo.ini - 0.4, alvo.fim + 0.4);
assert.ok(noAlvo.length && noAlvo.every((v) => v.tipo === "substituto" && v.lado === "esquerda"), `vídeo substituto no trecho: ${noAlvo.map((v) => v.tipo)}`);
assert.ok(noAlvo.every((v) => v.ss !== undefined && v.dur <= DINAMICO.corteMax + DINAMICO.corteMin + 0.01), "em cortes curtos");
const noB0 = emJanela(cm.plano, blocos[0].ini + 9.6, blocos[0].ini + 16.4);
assert.ok(noB0.length && noB0.every((v) => v.tipo === "foto" && v.ordem >= 0 && v.ordem < 4 && v.lado === "esquerda"), `imagens no trecho: ${noB0.map((v) => v.tipo)}`);
for (const x of cm.plano.partes) assert.ok(Math.abs(x.visuais.reduce((a, v) => a + v.dur, 0) - x.dur) < 0.02, `${x.tipo}: continua cobrindo a parte`);
assert.deepEqual(corrigirPlanoTV(p, r, [alvo], mat, 42), corrigirPlanoTV(p, r, [alvo], mat, 42), "repetível");

// Intervalos e recorte do áudio.
assert.deepEqual(juntarIntervalos([[5, 7], [1, 2], [6, 9]]), [[1, 2], [5, 9]]);
assert.deepEqual(recortarTrechos([{ arquivo: "t", ss: 20, dur: 10, ini: 100, ganhoDb: 0 }], [[103, 105]]), [
  { arquivo: "t", ss: 20, dur: 3, ini: 100, ganhoDb: 0 },
  { arquivo: "t", ss: 25, dur: 5, ini: 105, ganhoDb: 0 },
]);
console.log("ok dinâmico", p.total.toFixed(1), "s,", blocos.map((x) => x.visuais.length).join("/"), "visuais por bloco");
