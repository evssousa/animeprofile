// Narração dos Reels do site inteiro. Uma linha por cena: [início da fala no áudio, fim da fala, duração da cena], em segundos.
// O áudio (saida/voz/reel-N.mp3, fora do git) veio do ElevenLabs, voz LuQ9eaWO9yCQrR73VQFa, eleven_multilingual_v2; os tempos são os das palavras.
globalThis.VOZ = {
  1: [[0, 2.218, 2.6], [2.334, 4.075, 2.3], [4.168, 6.235, 2.5], [6.351, 7.837, 2.2], [7.953, 9.497, 2.2], [9.648, 11.529, 2.3], [11.645, 13.247, 2.6], [13.282, 14.675, 1.9], [14.791, 18.762, 4.8]],
  2: [[0, 2.148, 2.5], [2.241, 4.621, 2.8], [4.737, 6.026, 1.9], [6.142, 9.741, 4.0], [9.892, 11.169, 2.2], [11.297, 12.608, 2.2], [12.736, 14.454, 2.2], [14.663, 19.365, 5.5]],
  3: [[0, 2.032, 2.4], [2.183, 3.936, 3.0], [4.052, 6.594, 2.9], [6.745, 7.616, 1.8], [7.732, 8.754, 1.8], [8.905, 9.985, 1.8], [10.136, 11.389, 1.8], [11.505, 13.746, 2.6], [13.793, 15.523, 2.2], [15.615, 20.48, 5.6]],
};
/** Silêncio entre a troca de cena e a fala. */
globalThis.VOZ_ATRASO = 0.12;
