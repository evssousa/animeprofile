// NÚCLEO (copiar igual para outro site)
// Teste puro da memória de bloqueios (passo 4): npx tsx --tsconfig tsconfig.json scripts/video/testes/bloqueios.teste.ts
import assert from "node:assert";
import { alternativas, bloqueioDoVideo, canalBate, chavesDoNome, normCanal, videosBloqueadosDoAnime, type Bloqueio } from "../../../app/video/fontes/bloqueios";

const L: Bloqueio[] = [
  { id: 1, youtubeId: null, canal: "Aniplex", animeId: null, bloqueia: "imagem", motivo: "Lista #3" },
  { id: 2, youtubeId: "SOM00000001", canal: "Crunchyroll", animeId: 50, bloqueia: "som", motivo: null },
  { id: 3, youtubeId: "VID00000001", canal: "Toho", animeId: 77, bloqueia: "imagem", motivo: null },
  { id: 4, youtubeId: "VID00000002", canal: "Netflix", animeId: 77, bloqueia: "tudo", motivo: null },
];
assert.equal(normCanal("Aniplex USA!"), "aniplexusa");
assert.ok(canalBate("Aniplex", "Aniplex USA"));
assert.ok(canalBate("aniplex", "ANIPLEX Inc."));
assert.ok(!canalBate("Aniplex", "Crunchyroll"));
assert.ok(!canalBate("ab", "abc"), "regra curta demais não vale");

// Canal inteiro (linha sem vídeo) pega qualquer vídeo dele.
assert.deepEqual(bloqueioDoVideo(L, { youtubeId: "QUALQUER001", canal: "Aniplex USA" }).imagem, true);
assert.match(bloqueioDoVideo(L, { youtubeId: "QUALQUER001", canal: "Aniplex USA" }).motivo ?? "", /canal Aniplex/);
// Vídeo bloqueado só no som: imagem liberada, som não.
assert.deepEqual(bloqueioDoVideo(L, { youtubeId: "SOM00000001", canal: "Crunchyroll" }), { imagem: false, som: true, motivo: "vídeo já bloqueado" });
// A linha de um vídeo bloqueado NÃO condena o canal dele.
assert.equal(bloqueioDoVideo(L, { youtubeId: "OUTRO000001", canal: "Crunchyroll" }).som, false);
assert.equal(bloqueioDoVideo(L, { youtubeId: "OUTRO000001", canal: "Toho" }).imagem, false);
assert.deepEqual(bloqueioDoVideo(L, { youtubeId: "LIVRE000001", canal: null }), { imagem: false, som: false });

// Anime com 2 vídeos diferentes bloqueados na imagem.
assert.equal(videosBloqueadosDoAnime(L, 77), 2);
assert.equal(videosBloqueadosDoAnime(L, 50), 0, "bloqueio só de som não conta");
assert.equal(videosBloqueadosDoAnime(L, null), 0);

// Busca: cita o anime, duração razoável, sem reação/review, sem vídeo ou canal bloqueado, sem os já tentados.
assert.deepEqual(chavesDoNome("Kimetsu no Yaiba: The Movie"), ["kimetsu", "yaiba"]);
const entradas = [
  { id: "x7uLutVRBfI", titulo: "Demon Slayer: Kimetsu no Yaiba Infinity Castle | MAIN TRAILER", canal: "Sony Pictures Entertainment", duracao: 91 },
  { id: "AAAAAAAAAA1", titulo: "Demon Slayer Infinity Castle Trailer", canal: "Aniplex USA", duracao: 120 },
  { id: "AAAAAAAAAA2", titulo: "Demon Slayer trailer REACTION", canal: "Fulano", duracao: 600 },
  { id: "AAAAAAAAAA3", titulo: "Demon Slayer reaction to the trailer", canal: "Fulano", duracao: 300 },
  { id: "AAAAAAAAAA4", titulo: "One Piece trailer", canal: "Toei", duracao: 90 },
  { id: "AAAAAAAAAA5", titulo: "Demon Slayer #shorts", canal: "X", duracao: 12 },
  { id: "VID00000001", titulo: "Demon Slayer trailer", canal: "Toho", duracao: 90 },
  { id: "wyiZWYMilgk", titulo: "Demon Slayer: Kimetsu no Yaiba Infinity Castle | Official Trailer", canal: "Crunchyroll", duracao: 149 },
  { id: "curto", titulo: "Demon Slayer", canal: "X", duracao: 60 },
];
assert.deepEqual(
  alternativas(entradas, { nomes: ["Kimetsu no Yaiba: Mugen Jou-hen", "Demon Slayer: Infinity Castle"], bloqueios: L, evitar: ["wyiZWYMilgk"] }).map((e) => e.id),
  ["x7uLutVRBfI"],
);
console.log("ok bloqueios");
