// Móveis novos do Quarto Otaku (dezembro de 2026), em cubinhos de 5 cm (os pequenos, 2,5 cm). Temas genéricos: nada de personagem,
// marca ou logotipo. Coordenadas do pincel em cubos: x para a direita, y para cima, z para a frente. docs/plano-quarto-otaku-2.md.
import { AZUL, CREME, FOLHA, G, K, LAR, M, ME, OURO, ROSA, VERDE, VERM, W, cores, deitar, movel, sentar, type MovelNovo } from "./base";
import type { Pintor } from "./pintor";

const C1 = "cor1", C2 = "cor2", C3 = "cor3";
const LOMBADAS = ["#c2352b", "#2f5fd0", "#ffd166", "#7ac74f", "#f4a6c1", "#6a4fc4", "#ffffff"];

/** Fila de lombadas de livros em pé. */
function livros(p: Pintor, x0: number, x1: number, y: number, z: number, alt: number, d: number) {
  for (let x = x0; x < x1; x++) p.b(x, y, z, 1, alt - p.acaso(2, x, y), d, LOMBADAS[p.acaso(LOMBADAS.length, x, y, 7)]);
}
/** Moldura de quadro de parede com o fundo pintado. */
function quadro(p: Pintor, w: number, h: number, mold: string, fundo: string, passe = 1) {
  p.b(0, 0, 0, w, h, 2, mold);
  p.b(passe, passe, 1, w - 2 * passe, h - 2 * passe, 1, fundo);
}

export const CAMAS: MovelNovo[] = [
  movel("cama-gatinho", "Cama de gatinho", "cama", { c: [2, 4, 2], preco: 480, pontos: [deitar(0.42)] }, cores("Rosa #f4a6c1 #ffffff #e75480", "Preta #3a3542 #f6f1ea #ffb020", "Caramelo #e0a05a #fff3dc #b5652e"), (p) => {
    p.r(0, 0, 0, 20, 5, 40, C1); p.r(1, 5, 1, 18, 3, 37, W, true); p.r(0, 7, 14, 20, 2, 26, C1, true); p.b(0, 7, 14, 20, 2, 3, C2);
    p.r(3, 8, 2, 14, 2, 7, C2, true);
    p.r(0, 5, 0, 20, 11, 2, C1, true); for (const x of [1, 14]) { p.b(x, 16, 0, 5, 1, 2, C1); p.b(x + 1, 17, 0, 3, 1, 2, C1); p.b(x + 2, 18, 0, 1, 1, 2, C1); p.b(x + 1, 16, 1, 3, 1, 1, C3); }
    p.b(5, 12, 1, 2, 2, 1, K); p.b(13, 12, 1, 2, 2, 1, K); p.b(9, 11, 1, 2, 1, 1, C3);
    for (const [x, z] of [[4, 22], [12, 22], [8, 30]]) { p.b(x, 8, z, 3, 1, 2, C2); p.b(x, 8, z - 2, 1, 1, 1, C2); p.b(x + 2, 8, z - 2, 1, 1, 1, C2); }
  }),
  movel("beliche-otaku", "Beliche com cortina", "cama", { c: [2, 4, 4], preco: 780, pontos: [deitar(0.37)] }, cores("Madeira #a8774c #4fb3e8 #ffd166", "Branco #f6f1ea #f4a6c1 #b388eb", "Escuro #4a3a3a #c2352b #2a2230"), (p) => {
    for (const [x, z] of [[0, 0], [18, 0], [0, 38], [18, 38]]) p.b(x, 0, z, 2, 38, 2, C1);
    for (const y of [3, 23]) { p.b(0, y, 0, 20, 2, 40, C1); p.b(1, y + 2, 1, 18, 1, 13, W); p.b(1, y + 2, 14, 18, 2, 25, C2); p.r(4, y + 4, 2, 12, 2, 6, C3, true); }
    p.b(0, 30, 0, 20, 2, 1, C1); p.b(0, 30, 0, 1, 2, 40, C1); p.b(19, 30, 0, 1, 2, 28, C1);
    for (let y = 5; y < 33; y += 4) p.b(19, y, 30, 1, 1, 7, C1); p.b(19, 0, 29, 1, 34, 1, C1); p.b(19, 0, 37, 1, 34, 1, C1);
    for (let z = 2; z < 12; z++) p.b(0, 9, z, 1, 14, 1, z % 2 ? C2 : C3);
  }),
  movel("cama-dossel", "Cama de dossel", "cama", { c: [3, 4, 4], preco: 900, tema: "magia", pontos: [deitar(0.42)] }, cores("Princesa #f7d6e6 #ffffff #e75480", "Noite #3b3570 #c9b8ff #ffd166", "Floresta #dcefd9 #fffdf5 #4f9d5b"), (p) => {
    for (const [x, z] of [[0, 0], [28, 0], [0, 38], [28, 38]]) { p.b(x, 0, z, 2, 36, 2, W); p.b(x, 36, z, 2, 2, 2, OURO); }
    p.b(0, 34, 0, 30, 2, 2, W); p.b(0, 34, 38, 30, 2, 2, W); p.b(0, 34, 0, 2, 2, 40, W); p.b(28, 34, 0, 2, 2, 40, W);
    p.r(1, 0, 1, 28, 5, 38, W); p.r(2, 5, 2, 26, 3, 36, C2, true); p.r(1, 7, 14, 28, 2, 24, C1, true); p.b(1, 7, 14, 28, 2, 2, C3);
    p.r(4, 8, 3, 10, 2, 7, C2, true); p.r(16, 8, 3, 10, 2, 7, C2, true);
    p.b(2, 8, 0, 26, 12, 1, C1); for (let x = 2; x < 28; x += 3) p.b(x, 20, 0, 2, 14, 1, C1); // cortina atrás
    for (const x of [0, 28]) for (const z of [0, 38]) p.b(x, 14, z, 2, 2, 2, C3);
    for (let x = 3; x < 28; x += 4) p.b(x, 32, 39, 2, 2, 1, C1);
  }),
];

export const MESAS: MovelNovo[] = [
  movel("mesa-cha-redonda", "Mesinha redonda de chá", "mesa", { c: [2, 2, 1], preco: 180, tampo: 0.4 }, cores("Madeira #a8774c #7c5334", "Branca #f6f1ea #f4a6c1", "Laca #c2352b #2a2230"), (p) => {
    p.cil(10, 10, 9.7, 7, 1, C1); p.cil(10, 10, 8, 6, 1, C2); for (const [x, z] of [[4, 4], [14, 4], [4, 14], [14, 14]]) p.b(x, 0, z, 2, 6, 2, C2);
  }),
  movel("balcao-cafe", "Balcão de cafeteria", "mesa", { c: [3, 1, 2], preco: 420, tampo: 0.95, tema: "cafe" }, cores("Café #7c5334 #f1e4d0 #4f9d5b", "Morango #f4a6c1 #ffffff #c2352b", "Menta #8fd9c4 #ffffff #2e8b57"), (p) => {
    p.b(1, 0, 1, 28, 1, 8, K); p.b(0, 1, 1, 30, 16, 8, C1); p.b(0, 17, 0, 30, 2, 10, C2);
    for (let x = 1; x < 29; x += 4) p.b(x, 3, 9, 3, 11, 1, C2);
    p.r(11, 5, 9, 8, 7, 1, C1); p.tela(12, 6, 9, [".xxxx.", ".xxxxx", ".xxxx.", "xxxxxx"], { x: C3 });
  }),
  movel("penteadeira-estrela", "Penteadeira com espelho", "mesa", { c: [2, 1, 3], preco: 380, tampo: 0.75, celulas: "0,0;1,0", pontos: [{ tipo: "usar", p: [0, 0, 0.5], r: 180 }] }, cores("Rosa #f7c6d8 #ffffff #ffd166", "Branca #f6f1ea #c9b8ff #ffd166", "Preta #3a3542 #c2352b #ffd166"), (p) => {
    p.b(0, 13, 0, 20, 2, 9, C1); p.b(0, 0, 0, 5, 13, 9, C1); p.b(15, 0, 0, 5, 13, 9, C1);
    for (const x of [1, 16]) for (const y of [2, 6, 10]) { p.b(x, y, 9, 3, 2, 1, C2); p.b(x + 1, y + 1, 9, 1, 1, 1, C3); }
    p.b(5, 11, 0, 10, 2, 8, C2); p.cil(10, 0.5, 0.1, 0, 0, C1);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const r = Math.hypot(x - 6.5, y - 6.5); if (r < 7.2) p.b(3 + x, 15 + y, 0, 1, 1, r > 5.8 ? 2 : 1, r > 5.8 ? C1 : "#cfeaf5"); }
    p.b(5, 23, 0, 2, 2, 1, "#ffffff"); p.b(9, 28, 0, 2, 2, 2, C3);
  }),
  movel("mesa-gamer-led", "Mesa gamer com LED", "mesa", { c: [3, 2, 2], preco: 520, tampo: 0.75, pontos: [{ tipo: "usar", p: [0, 0, 0.6], r: 180 }] }, cores("Roxa #2a2230 #b388eb #6a4fc4", "Vermelha #2a2230 #ff5a4f #c2352b", "Ciano #f6f1ea #5fe0f0 #4fb3e8"), (p) => {
    p.b(0, 13, 1, 30, 2, 17, C1); for (const x of [1, 27]) { p.b(x, 0, 2, 2, 13, 2, C1); p.b(x, 0, 14, 2, 13, 2, C1); p.b(x, 0, 2, 2, 1, 14, C1); p.b(x, 6, 2, 2, 1, 14, C3); }
    p.b(4, 15, 8, 22, 1, 8, "x"); p.b(4, 15, 8, 22, 1, 8, ""); p.b(6, 14, 7, 18, 1, 9, C3);
    p.em("luz"); p.b(0, 13, 18, 30, 1, 1, C2); p.b(3, 10, 2, 24, 1, 1, C2);
  }),
  movel("aparador-ripado", "Aparador ripado", "mesa", { c: [3, 1, 2], preco: 300, tampo: 0.7 }, cores("Natural #c9a06d #7c5334", "Preto #3a3542 #1f1a24", "Branco #f6f1ea #d9cfc2"), (p) => {
    p.b(0, 2, 0, 30, 12, 9, C1); for (const x of [1, 27]) for (const z of [1, 7]) p.b(x, 0, z, 2, 2, 2, C2);
    for (let x = 1; x < 29; x += 2) p.b(x, 3, 9, 1, 10, 1, C2); p.b(14, 3, 9, 2, 10, 1, C1);
  }),
];

export const CADEIRAS: MovelNovo[] = [
  movel("banquinho-cogumelo", "Banquinho de cogumelo", "cadeira", { c: [1, 1, 1], preco: 120, pontos: [sentar(0, 0.42, 0)] }, cores("Vermelho #d9443a #fff3dc", "Rosa #f4a6c1 #ffffff", "Azul #4f8fe0 #ffffff"), (p) => {
    p.e(5, 4.6, 5, 5, 4, 5, C1); p.b(0, 0, 0, 10, 4, 10, ""); p.cil(5, 5, 3, 0, 4, CREME); for (const [x, y, z] of [[2, 7, 3], [6, 8, 5], [4, 7, 7], [8, 5, 6], [1, 5, 7]]) p.b(x, y, z, 2, 1, 2, C2);
    p.b(3, 2, 7, 1, 1, 1, K); p.b(6, 2, 7, 1, 1, 1, K);
  }),
  movel("poltrona-ursinho", "Poltrona de ursinho", "cadeira", { c: [2, 2, 2], preco: 360, pontos: [sentar(0, 0.4, 0.1)] }, cores("Caramelo #c98e5c #f1d9b5", "Rosa #f4a6c1 #ffffff", "Panda #f6f1ea #3a3542"), (p) => {
    p.r(1, 0, 1, 18, 4, 17, C1); p.r(4, 4, 5, 12, 4, 13, C2, true); p.r(1, 4, 1, 4, 8, 17, C1, true); p.r(15, 4, 1, 4, 8, 17, C1, true); p.r(3, 4, 1, 14, 12, 4, C1, true);
    for (const x of [2, 14]) { p.e(x + 2, 17, 3, 2.4, 2.4, 1.8, C1); p.b(x + 1, 16, 4, 2, 2, 1, C2); }
    p.b(6, 12, 4, 1, 2, 1, K); p.b(13, 12, 4, 1, 2, 1, K); p.r(8, 9, 4, 4, 3, 2, C2); p.b(9, 11, 5, 2, 1, 1, K);
  }),
  movel("cadeira-escolar", "Carteira escolar", "cadeira", { c: [1, 2, 2], preco: 140, tema: "escola", tampo: 0.7, celulas: "0,1", pontos: [sentar(0, 0.42, -0.25)] }, cores("Clássica #d9a86c #9aa5b1", "Azul #4f8fe0 #9aa5b1", "Rosa #f4a6c1 #ffffff"), (p) => {
    p.b(1, 7, 1, 8, 1, 7, C1); p.b(1, 11, 0, 8, 5, 1, C1); for (const x of [1, 8]) { p.b(x, 0, 0, 1, 16, 1, C2); p.b(x, 0, 7, 1, 7, 1, C2); }
    p.b(0, 13, 10, 10, 1, 9, C1); for (const x of [0, 9]) { p.b(x, 0, 11, 1, 13, 1, C2); p.b(x, 0, 18, 1, 13, 1, C2); } p.b(1, 10, 11, 8, 1, 7, C2);
  }),
  movel("balanco-ovo", "Balanço de ovo", "cadeira", { c: [2, 2, 4], preco: 620, pontos: [sentar(0, 0.55, 0.05)] }, cores("Natural #c9a06d #fff3dc", "Branco #f6f1ea #f4a6c1", "Preto #3a3542 #b388eb"), (p) => {
    p.cil(10, 9, 8, 0, 1, K); p.b(9, 1, 0, 2, 36, 2, K); p.b(9, 36, 0, 2, 2, 11, K); p.b(9, 32, 9, 2, 4, 1, G);
    for (let y = 0; y < 26; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 20; x++) { const q = ((x - 9.5) / 8.8) ** 2 + ((y - 12.5) / 12.7) ** 2 + ((z - 7) / 7.4) ** 2; if (q <= 1 && q > 0.68 && !(z > 8 && y > 5) && (x + y) % 3) p.b(x, y + 7, z + 1, 1, 1, 1, C1); }
    p.r(4, 9, 3, 12, 3, 10, C2, true); p.r(6, 12, 3, 8, 7, 2, C2, true);
  }),
  movel("trono-nuvem", "Trono de cristal", "cadeira", { c: [2, 2, 4], preco: 880, tema: "magia", semana: true, pontos: [sentar(0, 0.55, 0.05)] }, cores("Gelo #9fd8f2 #ffffff #4f8fe0", "Ametista #b388eb #ffffff #6a4fc4", "Rubi #f08a9b #ffffff #c2352b"), (p) => {
    p.r(1, 0, 1, 18, 3, 18, C3); p.r(3, 3, 3, 14, 7, 14, C1); p.r(4, 10, 4, 12, 1, 12, C2);
    p.em("brilho"); for (const [x, h] of [[2, 12], [4, 18], [6, 23], [8, 28], [10, 28], [12, 23], [14, 18], [16, 12]]) p.b(x, 9, 2, 2, h, 2, x % 4 ? C1 : C3);
    for (const x of [2, 16]) { p.b(x, 10, 4, 2, 5, 11, C3); p.b(x, 15, 13, 2, 3, 2, C1); }
  }),
];

export const SOFAS: MovelNovo[] = [
  movel("sofa-retro", "Sofá retrô de pés palito", "sofa", { c: [4, 2, 2], preco: 460, pontos: [sentar(-0.45, 0.43, 0.1), sentar(0.45, 0.43, 0.1)] }, cores("Mostarda #e0a83a #a8774c #f6f1ea", "Verde #4f8a6a #a8774c #ffd166", "Vinho #9b3446 #7c5334 #f4a6c1"), (p) => {
    for (const x of [2, 36]) for (const z of [2, 15]) p.b(x, 0, z, 2, 4, 2, C2); p.b(1, 4, 1, 38, 2, 17, C2);
    p.r(3, 6, 5, 17, 3, 13, C1, true); p.r(20, 6, 5, 17, 3, 13, C1, true); p.r(1, 6, 1, 38, 11, 4, C1, true); p.r(1, 6, 1, 3, 7, 17, C1, true); p.r(36, 6, 1, 3, 7, 17, C1, true);
    for (let x = 8; x < 36; x += 6) p.b(x, 13, 5, 1, 1, 1, C2); p.r(5, 9, 5, 6, 6, 3, C3, true);
  }),
  movel("pufe-onigiri", "Pufe de onigiri", "sofa", { c: [1, 1, 1], preco: 130, pontos: [sentar(0, 0.4, 0)] }, cores("Nori #ffffff #2f3b2f", "Salmão #ffd9cc #2f3b2f", "Matcha #dfecc8 #3f5b3a"), (p) => {
    p.r(0, 0, 0, 10, 3, 10, C1); p.r(0, 3, 0, 10, 2, 10, C1); p.r(1, 5, 1, 8, 2, 8, C1); p.r(2, 7, 2, 6, 1, 6, C1); p.b(3, 0, 9, 4, 4, 1, C2); p.b(2, 4, 9, 1, 1, 1, K); p.b(7, 4, 9, 1, 1, 1, K);
  }),
  movel("puff-planeta", "Pufe de planeta", "sofa", { c: [2, 2, 1], preco: 280, semana: true, pontos: [sentar(0, 0.44, 0)] }, cores("Saturno #e0b35a #f6e3b0", "Netuno #4f8fe0 #c9e6ff", "Rosa #f08ab0 #ffe0ec"), (p) => {
    p.e(10, 4.5, 10, 6.6, 5.4, 6.6, C1); p.b(3, -2, 3, 14, 2, 14, ""); for (let z = 0; z < 20; z++) for (let x = 0; x < 20; x++) { const r = Math.hypot(x - 9.5, z - 9.5); if (r > 7.6 && r < 9.8) p.b(x, 3, z, 1, 1, 1, C2); }
    p.e(10, 6.4, 10, 6.4, 0.6, 6.4, C2);
  }),
];

export const ESTANTES: MovelNovo[] = [
  movel("nicho-colmeia", "Estante de nichos", "estante", { c: [2, 1, 4], preco: 340 }, cores("Branca #f6f1ea #d9cfc2", "Natural #c9a06d #7c5334", "Preta #3a3542 #1f1a24"), (p) => {
    p.b(0, 0, 0, 20, 38, 8, C1); for (const y of [2, 14, 26]) for (const x of [1, 11]) { p.b(x, y, 1, 8, 10, 7, ""); p.b(x, y, 0, 8, 10, 1, C2); }
    livros(p, 1, 8, 2, 2, 8, 4); livros(p, 12, 18, 14, 2, 8, 4); livros(p, 1, 6, 26, 2, 7, 4);
    p.cil(15, 4, 2, 2, 3, LAR); p.e(15, 7, 4, 2.8, 2.4, 2.4, VERDE); p.b(3, 14, 3, 4, 4, 3, ROSA); p.b(3, 18, 3, 1, 1, 1, ROSA); p.b(6, 18, 3, 1, 1, 1, ROSA); p.b(4, 16, 6, 1, 1, 1, K); p.b(6, 16, 6, 1, 1, 1, K);
    p.b(14, 26, 3, 3, 1, 3, K); p.b(15, 27, 4, 1, 4, 1, OURO); p.b(14, 31, 3, 3, 3, 3, OURO);
  }),
  movel("escada-plantas", "Escadinha de plantas", "estante", { c: [2, 1, 3], preco: 260 }, cores("Madeira #a8774c #ffffff", "Branca #f6f1ea #f4a6c1", "Preta #3a3542 #ffd166"), (p) => {
    for (const [i, y] of [[0, 4], [1, 13], [2, 22]]) p.b(1, y, 0, 18, 1, 8 - i * 2, C1); for (const x of [0, 19]) { p.b(x, 0, 0, 1, 26, 1, C1); p.b(x, 0, 7, 1, 6, 1, C1); p.b(x, 6, 5, 1, 9, 1, C1); p.b(x, 15, 3, 1, 9, 1, C1); }
    for (const [x, y, z] of [[4, 5, 4], [13, 5, 4], [8, 14, 3], [15, 14, 3], [4, 23, 2], [12, 23, 2]]) { p.cil(x + 1, z, 1.8, y, 3, C2); p.e(x + 1, y + 4.5, z, 2.3, 2.2, 1.9, (x + y) % 2 ? VERDE : FOLHA); if (y === 23) p.b(x + 2, y - 3, z + 1, 1, 6, 1, FOLHA); }
  }),
  movel("armario-escolar", "Armário de escola", "estante", { c: [2, 1, 4], preco: 320, tema: "escola" }, cores("Azul #5b8fc9 #dfe8f2", "Verde #6aa88a #e6f2ea", "Vermelho #c25a50 #f6e5e2"), (p) => {
    p.b(0, 0, 0, 20, 38, 8, C1); for (const x of [0, 7, 14]) { p.b(x, 2, 8, 6, 34, 1, C1); p.b(x + 6, 2, 8, 1, 34, 1, ""); for (const y of [30, 32]) p.b(x + 1, y, 8, 4, 1, 1, K); p.b(x + 5, 18, 8, 1, 3, 1, C2); }
    p.b(1, 23, 9, 3, 3, 1, OURO); p.b(9, 21, 9, 3, 4, 1, W); p.b(9, 23, 9, 3, 1, 1, ROSA); p.b(2, 38, 1, 6, 2, 5, ME);
  }),
  movel("guarda-roupa", "Guarda-roupa com pelúcias", "estante", { c: [3, 1, 4], preco: 540 }, cores("Creme #f1e4d0 #c9a06d", "Rosa #f7c6d8 #ffffff", "Nogueira #7c5334 #c9a06d"), (p) => {
    p.b(0, 0, 0, 30, 2, 9, C2); p.b(0, 2, 0, 30, 33, 9, C1); p.b(0, 35, 0, 30, 1, 10, C2);
    for (const x of [1, 11]) p.b(x, 4, 9, 9, 30, 1, C1); p.b(10, 3, 9, 1, 32, 1, C2); p.b(9, 17, 9, 1, 4, 1, OURO); p.b(11, 17, 9, 1, 4, 1, OURO);
    p.b(21, 14, 1, 8, 20, 8, ""); p.b(21, 14, 0, 8, 20, 1, C2); p.b(21, 32, 4, 8, 1, 1, G); for (const [i, c] of [VERM, AZUL, OURO, ROSA].entries()) p.b(21 + i * 2, 20, 3, 1, 12, 4, c);
    for (const y of [4, 9]) { p.b(21, y, 9, 8, 4, 1, C1); p.b(24, y + 2, 9, 2, 1, 1, OURO); }
    p.r(3, 36, 2, 5, 4, 5, W, true); p.r(12, 36, 2, 5, 3, 5, "#c98e5c", true);
  }),
  movel("banca-manga", "Banca de revistas", "estante", { c: [2, 1, 3], preco: 280, semana: true }, cores("Vermelha #c2352b #f6f1ea", "Azul #2f5fd0 #f6f1ea", "Verde #2e8b57 #f6f1ea"), (p) => {
    p.b(0, 0, 0, 20, 27, 3, C1); for (const [i, y] of [[0, 3], [1, 11], [2, 19]]) { p.b(0, y - 1, 3, 20, 1, 5 - i, C1); p.b(0, y, 7 - i, 20, 1, 1, C2); for (let x = 1; x < 18; x += 5) { p.b(x, y, 5 - i, 4, 6, 1, LOMBADAS[p.acaso(7, x, y)]); p.b(x + 1, y + 1, 6 - i, 2, 3, 1, LOMBADAS[p.acaso(7, y, x, 3)]); } }
    p.b(1, 25, 3, 18, 2, 1, C2);
  }),
];

export const COLECAO: MovelNovo[] = [
  movel("fliperama", "Fliperama retrô", "colecao", { c: [2, 2, 4], preco: 850, pontos: [{ tipo: "usar", p: [0, 0, 0.75], r: 180 }] }, cores("Rosa #e75480 #2a2230 #5fe0f0", "Azul #2f5fd0 #2a2230 #ffd166", "Preto #2a2230 #6a4fc4 #7ac74f"), (p) => {
    p.b(3, 0, 1, 14, 14, 16, C1); p.b(3, 14, 1, 14, 18, 9, C1); p.b(3, 32, 1, 14, 5, 12, C1); p.b(3, 14, 10, 14, 2, 8, C2);
    p.b(3, 16, 10, 1, 16, 3, C1); p.b(16, 16, 10, 1, 16, 3, C1); p.b(4, 1, 17, 12, 11, 1, C2); p.b(8, 5, 17, 4, 3, 1, G); p.b(6, 16, 13, 1, 2, 1, K); p.e(6.5, 18.5, 13.5, 1.2, 1.2, 1.2, VERM);
    for (const [x, c] of [[10, OURO], [12, AZUL], [14, FOLHA]] as const) p.b(x, 16, 13, 1, 1, 1, c);
    p.em("luz"); p.b(4, 18, 9, 12, 12, 1, "#1d2a52"); p.b(4, 33, 13, 12, 3, 1, C3);
    p.tela(5, 24, 9, ["x.x.x.x.x.", "..........", ".x.x.x.x.."], { x: C3 }); p.b(9, 19, 9, 2, 1, 1, "#ffffff"); p.b(10, 21, 9, 1, 1, 1, OURO);
  }),
  movel("maquina-garra", "Máquina de garra", "colecao", { c: [2, 2, 4], preco: 950, tema: "festival", pontos: [{ tipo: "usar", p: [0, 0, 0.75], r: 180 }] }, cores("Rosa #ff8fb5 #ffffff", "Azul #4f8fe0 #ffffff", "Amarela #ffc93c #c2352b"), (p) => {
    p.r(1, 0, 1, 18, 14, 18, C1); p.r(1, 32, 1, 18, 5, 18, C1); for (const [x, z] of [[1, 1], [17, 1], [1, 17], [17, 17]]) p.b(x, 14, z, 2, 18, 2, C2); p.b(3, 14, 1, 14, 18, 1, C2);
    p.b(3, 6, 19, 5, 5, 1, K); p.b(10, 11, 18, 7, 2, 2, C2); p.b(12, 13, 19, 1, 2, 1, K); p.b(15, 13, 19, 1, 1, 1, VERM);
    p.b(9, 28, 9, 2, 4, 2, G); p.b(8, 26, 8, 4, 2, 4, G); p.b(8, 24, 8, 1, 2, 1, G); p.b(11, 24, 11, 1, 2, 1, G);
    for (const [x, z, c] of [[4, 4, ROSA], [13, 5, AZUL], [4, 11, FOLHA], [12, 11, OURO]] as const) { p.e(x + 1.5, 16, z + 1.5, 2.4, 2.4, 2.4, c); p.b(x, 18, z, 1, 1, 1, c); p.b(x + 2, 18, z, 1, 1, 1, c); p.b(x + 1, 16, z + 4, 1, 1, 1, K); }
    p.em("luz"); for (let x = 2; x < 18; x += 3) p.b(x, 34, 19, 2, 1, 1, x % 2 ? OURO : "#ffffff"); p.em("vidro"); p.b(3, 14, 18, 14, 18, 1, "#dff3fb"); p.b(18, 14, 3, 1, 18, 14, "#dff3fb"); p.b(1, 14, 3, 1, 18, 14, "#dff3fb");
  }),
  movel("suporte-katanas", "Suporte de katanas", "colecao", { c: [2, 1, 2], preco: 380, tema: "ninja" }, cores("Clássico #2a2230 #c2352b", "Nobre #3b3570 #ffd166", "Branco #7c5334 #f6f1ea"), (p) => {
    p.b(1, 0, 2, 18, 2, 6, ME); for (const x of [3, 15]) p.b(x, 2, 3, 2, 14, 2, ME);
    for (const [i, y] of [4, 9, 14].entries()) { const c = i % 2 ? C2 : C1; p.b(0, y, 5, 13, 1, 1, c); p.b(13, y - 1, 4, 1, 3, 3, OURO); p.b(14, y, 5, 6, 1, 1, i % 2 ? C1 : C2); for (const x of [15, 17]) p.b(x, y, 5, 1, 1, 1, W); }
  }),
  movel("trofeu-campeao", "Troféu de campeão", "colecao", { c: [1, 1, 1], preco: 220, peq: true }, cores("Ouro #ffc93c #7c5334", "Prata #c9d3dd #3a3542", "Bronze #d08a4a #3a3542"), (p) => {
    p.r(5, 0, 5, 10, 3, 10, C2); p.b(8, 1, 14, 4, 1, 1, OURO); p.cil(10, 10, 1.2, 3, 4, C1); p.cil(10, 10, 2.4, 7, 8, C1, 5); p.cil(10, 10, 5, 15, 1, C1); p.cil(10, 10, 3.6, 15, 1, "#a87a1f");
    for (const s of [3, 16]) { p.b(s, 9, 9, 1, 5, 2, C1); p.b(s === 3 ? 4 : 14, 13, 9, 2, 1, 2, C1); p.b(s === 3 ? 4 : 14, 9, 9, 2, 1, 2, C1); } p.b(9, 11, 14, 2, 2, 1, "#ffffff");
  }),
  movel("capacete-piloto", "Capacete de piloto de mecha", "colecao", { c: [1, 1, 1], preco: 260, peq: true, tema: "mecha" }, cores("Branco #f6f1ea #2f5fd0 #ff8c42", "Vermelho #c2352b #2a2230 #ffd166", "Verde #4f9d5b #2a2230 #5fe0f0"), (p) => {
    p.r(4, 0, 4, 12, 2, 12, K); p.e(10, 9, 10, 7.4, 7.6, 7.4, C1); p.b(2, -1, 2, 16, 3, 16, ""); p.r(4, 0, 4, 12, 2, 12, K); p.b(9, 13, 3, 2, 4, 13, C2); p.b(2, 6, 8, 1, 4, 4, C2); p.b(17, 6, 8, 1, 4, 4, C2); p.b(17, 10, 9, 1, 6, 1, G);
    p.em("brilho"); p.b(4, 7, 15, 12, 4, 2, C3); p.b(5, 10, 16, 3, 1, 1, "#ffffff");
  }),
  movel("orbe-magica", "Orbe mágica", "colecao", { c: [1, 1, 1], preco: 240, peq: true, tema: "magia" }, cores("Ametista #b388eb #ffd166", "Mar #5fc9e8 #c9d3dd", "Fogo #ff7a4f #7c5334"), (p) => {
    p.r(5, 0, 5, 10, 2, 10, C2); p.cil(10, 10, 4, 2, 2, C2, 3); p.em("luz"); p.e(10, 9, 10, 5.4, 5.4, 5.4, C1); for (const [x, y, z] of [[8, 11, 14], [11, 8, 15], [6, 8, 14], [12, 12, 13]]) p.b(x, y, z, 1, 1, 1, "#ffffff");
  }),
  movel("caixa-surpresa", "Caixas de figures", "colecao", { c: [1, 1, 2], preco: 200 }, cores("Coloridas #e75480 #4fb3e8 #ffd166", "Heróis #c2352b #2f5fd0 #f6f1ea", "Pastel #f7c6d8 #c9e6ff #dfecc8"), (p) => {
    for (const [i, [x, y, z, c]] of ([[0, 0, 1, C1], [1, 6, 2, C2], [0, 12, 1, C3]] as const).entries()) { p.b(x, y, z, 9, 6, 7, c); p.b(x + 1, y + 1, z + 7, 5, 4, 1, "#e8f6fb"); p.b(x + 3, y + 1, z + 7, 1, 2, 1, i % 2 ? VERM : K); p.b(x + 3, y + 3, z + 7, 1, 1, 1, "#f7c6a3"); p.b(x + 7, y + 1, z + 7, 1, 4, 1, W); }
  }),
  movel("tanque-esferas", "Baú do tesouro", "colecao", { c: [2, 1, 1], preco: 340, tema: "magia" }, cores("Clássico #8b5a2b #ffc93c", "Real #6a4fc4 #ffd166", "Marinho #2f6f8a #ffd166"), (p) => {
    p.b(2, 0, 1, 16, 6, 8, C1); p.b(3, 6, 2, 14, 1, 6, OURO); p.b(2, 6, 0, 16, 4, 2, C1); for (const x of [2, 9, 17]) { p.b(x, 0, 9, 1, 6, 1, C2); p.b(x, 6, 2, 1, 4, 1, C2); } p.b(9, 3, 9, 2, 2, 1, C2);
    for (const [x, z, c] of [[5, 4, VERM], [8, 6, AZUL], [12, 4, FOLHA], [14, 6, W]] as const) p.b(x, 7, z, 1, 1, 1, c); p.b(10, 7, 4, 1, 2, 1, OURO);
  }),
];

/** Tapete: grade de 1 cubo de altura com a borda e o miolo. */
function tapete(p: Pintor, w: number, d: number, borda: string, fundo: string, redondo = false) {
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    const r = redondo ? Math.hypot((x + 0.5 - w / 2) / (w / 2), (z + 0.5 - d / 2) / (d / 2)) : Math.max(Math.abs(x + 0.5 - w / 2) / (w / 2), Math.abs(z + 0.5 - d / 2) / (d / 2));
    if (r <= 1) p.b(x, 0, z, 1, 1, 1, r > (redondo ? 0.9 : 1 - 4 / Math.max(w, d)) ? borda : fundo);
  }
}
const LISO = { cor1: "liso", cor2: "liso", cor3: "liso" } as const;
/** O tapete usa cubos deitados: o que se vê é só o topo, em desenho. */
const TAP = { rec: LISO };
export const TAPETES: MovelNovo[] = [
  movel("tapete-patinha", "Tapete de patinha", "tapete", { c: [3, 3, 1], preco: 160, ...TAP }, cores("Rosa #ffd9e6 #e75480", "Caramelo #f1d9b5 #a8774c", "Cinza #d9dce3 #6b7280"), (p) => {
    tapete(p, 30, 30, C1, C1, true); for (const [x, z, r] of [[15, 18, 5.5], [6.5, 12, 2.6], [12, 8, 2.8], [18, 8, 2.8], [23.5, 12, 2.6]]) for (let a = 0; a < 30; a++) for (let b = 0; b < 30; b++) if (Math.hypot(a + 0.5 - x, (b + 0.5 - z) * (r > 4 ? 1.2 : 0.85)) <= r) p.b(a, 0, b, 1, 1, 1, C2);
  }),
  movel("tapete-lua-estrelas", "Tapete de lua e estrelas", "tapete", { c: [4, 4, 1], preco: 260, tema: "magia", ...TAP }, cores("Noite #2b2f63 #ffd166 #8f8bd6", "Aurora #5b3f86 #ffe9a8 #f4a6c1", "Dia #bfe3f7 #ffffff #ffd166"), (p) => {
    tapete(p, 40, 40, C3, C1, true); for (let z = 8; z < 32; z++) for (let x = 8; x < 32; x++) if (Math.hypot(x - 18.5, z - 20) < 10 && Math.hypot(x - 23, z - 17) > 8.5) p.b(x, 0, z, 1, 1, 1, C2);
    for (const [x, z] of [[27, 12], [30, 22], [24, 28], [8, 12], [22, 19]]) { p.b(x, 0, z, 3, 1, 1, C2); p.b(x + 1, 0, z - 1, 1, 1, 3, C2); }
  }),
  movel("tatame", "Tatame", "tapete", { c: [4, 4, 1], preco: 200, ...TAP }, cores("Verde #c9cf94 #4f6b3a", "Palha #dcc98f #7c5334", "Índigo #c9c39a #2f3e7a"), (p) => {
    p.b(0, 0, 0, 40, 1, 40, C1); for (const [x, z, w, d] of [[0, 0, 20, 40], [20, 0, 20, 20], [20, 20, 20, 20]]) { p.b(x, 0, z, w, 1, 1, C2); p.b(x, 0, z + d - 1, w, 1, 1, C2); if (w === 20 && d === 40) { p.b(x, 0, z, 1, 1, d, C2); p.b(x + w - 1, 0, z, 1, 1, d, C2); } }
  }),
  movel("tapete-nuvem", "Tapete de nuvem", "tapete", { c: [4, 3, 1], preco: 170, ...TAP }, cores("Branca #ffffff #dfe9f5", "Rosa #ffd9e6 #f7b3cb", "Azul #cfe6fa #9fc9ee"), (p) => {
    for (const cor of [C2, C1]) { const k = cor === C2 ? 0 : 1.3; for (let z = 0; z < 30; z++) for (let x = 0; x < 40; x++) if ([[11, 18, 9.5], [21, 11, 10.5], [30, 18, 9.5], [20, 20, 9.5]].some(([a, b, r]) => Math.hypot(x + 0.5 - a, z + 0.5 - b) <= r - k)) p.b(x, 0, z, 1, 1, 1, cor); }
  }),
  movel("tapete-coracao-pixel", "Tapete de coração pixelado", "tapete", { c: [3, 3, 1], preco: 180, ...TAP }, cores("Vermelho #d9443a #7a1f24 #ffffff", "Rosa #f77fa8 #b83a68 #ffffff", "Azul #4f8fe0 #23427a #ffffff"), (p) => {
    const D = [".bbb...bbb.", "bwwab.baaab", "bwaaabaaaab", "baaaaaaaaab", "baaaaaaaaab", ".baaaaaaab.", "..baaaaab..", "...baaab...", "....bab....", ".....b....."];
    D.forEach((l, z) => [...l].forEach((c, x) => { if (c !== ".") p.b(x * 2.72 | 0, 0, z * 3 | 0, 3, 1, 3, c === "a" ? C1 : c === "b" ? C2 : C3); }));
  }),
  movel("tapete-xadrez", "Tapete xadrez", "tapete", { c: [4, 3, 1], preco: 150, ...TAP }, cores("Preto e branco #f6f1ea #3a3542", "Rosa #ffe6ef #f4a6c1", "Lilás #efe6ff #b388eb"), (p) => {
    for (let z = 0; z < 30; z++) for (let x = 0; x < 40; x++) p.b(x, 0, z, 1, 1, 1, (Math.floor(x / 5) + Math.floor(z / 5)) % 2 ? C2 : C1);
  }),
  movel("tapete-gato-dormindo", "Tapete de gato dormindo", "tapete", { c: [3, 3, 1], preco: 240, semana: true, ...TAP }, cores("Cinza #aab2c0 #6b7280 #f4a6c1", "Laranja #f0a35a #c46f2e #fff3dc", "Preto #4a4553 #2a2230 #ffb020"), (p) => {
    tapete(p, 30, 28, C2, C1, true); p.chao(4, 0, 6, ["x......x", "xx....xx", "xxxxxxxx", "xxxxxxxx", "xkkxxkkx", "xxxppxxx", ".xxxxxx."].map((l) => l), { x: C2, k: K, p: C3 });
    for (let a = 20; a < 60; a++) { const t = (a / 60) * 6.28; p.b(Math.round(15 + Math.cos(t) * 10), 0, Math.round(14 + Math.sin(t) * 9), 2, 1, 2, C2); }
  }),
];

export const LUZES: MovelNovo[] = [
  movel("abajur-gato", "Luminária de gatinho", "luz", { c: [1, 1, 1], preco: 170, peq: true }, cores("Creme #fff0cf #f4a6c1", "Rosa #ffd0e0 #e75480", "Azul #cfeaff #4f8fe0"), (p) => {
    p.cil(10, 10, 6, 0, 1, W); p.em("luz"); p.e(10, 7, 10, 7.2, 6.4, 6.4, C1); for (const x of [4, 13]) { p.b(x, 12, 9, 3, 2, 2, C1); p.b(x + 1, 14, 9, 1, 1, 2, C1); }
    p.em("normal"); p.b(6, 7, 16, 2, 1, 1, K); p.b(12, 7, 16, 2, 1, 1, K); p.b(9, 5, 16, 2, 1, 1, C2);
  }),
  movel("lampada-lava", "Lâmpada de lava", "luz", { c: [1, 1, 1], preco: 160, peq: true }, cores("Rosa #ff7aa8 #5b2a66", "Verde #8be04f #1f5b4a", "Laranja #ff9a3c #6b2a2a"), (p) => {
    p.cil(10, 10, 5, 0, 4, G, 3.6); p.cil(10, 10, 2.6, 18, 2, G); p.em("luz"); p.cil(10, 10, 3.6, 4, 14, C2, 2.6); for (const [x, y, z, r] of [[10, 6, 12, 2.6], [9, 11, 12, 2], [11, 15, 11.6, 1.6]]) p.e(x, y, z, r, r, 1.6, C1);
  }),
  movel("luminaria-arco", "Luminária de arco", "luz", { c: [2, 1, 4], preco: 290 }, cores("Dourada #d9a441 #fff3cf", "Preta #2a2230 #fff3cf", "Branca #f6f1ea #ffe0ec"), (p) => {
    p.cil(4, 5, 3.8, 0, 1, K); p.b(3, 1, 4, 1, 32, 1, C1); for (const [x, y] of [[4, 33], [5, 34], [6, 35], [7, 36], [8, 36], [9, 36], [10, 36], [11, 35], [12, 35], [13, 34], [14, 33]]) p.b(x, y, 4, 1, 1, 1, C1);
    p.cil(14.5, 4.5, 4.4, 29, 4, C1, 2.2); p.em("luz"); p.cil(14.5, 4.5, 3.2, 28, 1, C2);
  }),
  movel("lanterna-pedra", "Lanterna de pedra", "luz", { c: [1, 1, 3], preco: 260, tema: "festival" }, cores("Pedra #a9adb5 #ffd98a", "Musgo #8a9a7b #ffe9a8", "Clara #dcd9d2 #ffc27a"), (p) => {
    p.r(1, 0, 1, 8, 2, 8, C1); p.cil(5, 5, 2, 2, 8, C1); p.r(1, 10, 1, 8, 2, 8, C1); p.b(2, 12, 2, 6, 6, 6, C1); p.b(3, 13, 2, 4, 4, 6, ""); p.b(2, 13, 3, 6, 4, 4, ""); p.r(0, 18, 0, 10, 2, 10, C1); p.r(1, 20, 1, 8, 1, 8, C1); p.r(3, 21, 3, 4, 2, 4, C1); p.em("luz"); p.b(3, 12, 3, 4, 5, 4, C2);
  }),
  movel("varal-luzes", "Varal de luzinhas", "luz", { c: [4, 1, 3], preco: 180, parede: true }, cores("Quente #ffd98a #7c5334", "Colorido #ff8fb5 #3a3542 #5fe0f0", "Gelo #cfeaff #3a3542"), (p) => {
    const y = (x: number) => Math.round(11 - 5 * Math.sin(((x % 20) / 20) * Math.PI)); for (let x = 0; x < 40; x++) p.b(x, y(x), 0, 1, 1, 1, C2); p.em("luz"); for (let x = 2; x < 40; x += 4) p.b(x, y(x) - 2, 0, 2, 2, 2, (x / 2) % 4 === 1 ? C1 : C3);
  }),
  movel("neon-coracao", "Neon de coração", "luz", { c: [2, 1, 4], preco: 240, parede: true, tema: "idol" }, cores("Rosa #ff5f9a", "Vermelho #ff4a4a", "Roxo #b06cff"), (p) => {
    p.em("luz"); p.tela(1, 2, 1, ["...xxx....xxx...", "..x...x..x...x..", ".x.....xx.....x.", ".x............x.", ".x............x.", ".x............x.", "..x..........x..", "...x........x...", "....x......x....", ".....x....x.....", "......x..x......", ".......xx......."], { x: C1 });
    p.em("normal"); p.b(8, 13, 0, 2, 1, 1, K);
  }),
  movel("neon-gato", "Neon de gatinho", "luz", { c: [2, 1, 4], preco: 260, parede: true }, cores("Ciano #4fe6ff", "Rosa #ff7ab8", "Verde #8dff7a"), (p) => {
    p.em("luz"); p.tela(2, 2, 1, [".xx..........xx.", "x..x........x..x", "x...x......x...x", "x....xxxxxx....x", "x..............x", "x..............x", "x...x......x...x", "x...x......x...x", "x..............x", "x......xx......x", ".x...x.xx.x...x.", "..x...x..x...x..", "...xxxxxxxxxx..."], { x: C1 }); p.em("normal"); p.b(9, 6, 0, 2, 1, 1, K);
  }),
];

export const PLANTAS: MovelNovo[] = [
  movel("cacto-florido", "Cacto florido", "planta", { c: [1, 1, 1], preco: 80, peq: true }, cores("Rosa #ff8fb5 #c46f3e", "Amarelo #ffd166 #4f8fe0", "Vermelho #e2554b #f6f1ea"), (p) => {
    p.cil(10, 10, 4, 0, 5, C2, 5); p.cil(10, 10, 4.2, 5, 1, ME); p.e(10, 11, 10, 4.4, 6.6, 4.4, VERDE); for (let y = 6; y < 17; y += 3) for (const [x, z] of [[7, 13], [12, 13], [10, 14]]) p.b(x, y, z, 1, 1, 1, W); p.b(8, 17, 9, 4, 2, 3, C1); p.b(9, 18, 10, 2, 1, 1, OURO); p.b(8, 10, 14, 1, 2, 1, K); p.b(11, 10, 14, 1, 2, 1, K);
  }),
  movel("costela-adao", "Costela-de-adão", "planta", { c: [1, 1, 3], preco: 170 }, cores("Branco #f6f1ea #3f8f52", "Terracota #c46f3e #4f9d5b", "Preto #3a3542 #6ab04c"), (p) => {
    p.cil(5, 5, 3, 0, 6, C1, 3.8); p.b(4, 6, 4, 2, 1, 2, ME); const f = (x: number, y: number, z: number) => { p.r(x, y, z, 5, 1, 5, C2); p.b(x, y, z + 2, 1, 1, 1, ""); p.b(x + 4, y, z + 1, 1, 1, 1, ""); };
    p.b(4, 6, 5, 1, 17, 1, VERDE); p.b(6, 6, 4, 1, 12, 1, VERDE); p.b(3, 6, 4, 1, 10, 1, VERDE); f(0, 15, 1); f(5, 17, 0); f(1, 22, 3); f(5, 13, 5); f(0, 11, 5);
  }),
  movel("bambu", "Vaso de bambu", "planta", { c: [1, 1, 4], preco: 190, tema: "festival" }, cores("Azul #2f5fd0 #7cb55a", "Branco #f6f1ea #7cb55a", "Preto #3a3542 #a9c94f"), (p) => {
    p.r(1, 0, 1, 8, 6, 8, C1); p.b(2, 6, 2, 6, 1, 6, "#c9c0b0"); for (const [x, z, h] of [[3, 3, 30], [6, 4, 26], [4, 6, 34]]) for (let y = 6; y < h + 2; y++) p.b(x, y, z, 1, 1, 1, y % 5 ? C2 : VERDE); for (const [x, y, z] of [[1, 18, 3], [7, 22, 4], [2, 28, 6], [5, 33, 5], [6, 15, 5], [1, 32, 4]]) { p.b(x, y, z, 3, 1, 1, FOLHA); p.b(x + 1, y + 1, z + 1, 2, 1, 1, FOLHA); }
  }),
  movel("girassol", "Girassol em vaso", "planta", { c: [1, 1, 3], preco: 150 }, cores("Amarelo #ffc93c #c46f3e", "Rosa #ff9fc0 #f6f1ea", "Laranja #ff8c42 #2f5fd0"), (p) => {
    p.cil(5, 5, 3, 0, 6, C2, 3.6); p.b(4, 6, 4, 2, 13, 1, VERDE); p.b(1, 10, 4, 3, 1, 2, FOLHA); p.b(6, 13, 4, 3, 1, 2, FOLHA); for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { const r = Math.hypot(x - 4.5, y - 4.5); if (r < 5 && (r > 4.4 ? (x + y) % 2 : true)) p.b(x, 17 + y, 5, 1, 1, r < 2.6 ? 2 : 1, r < 2.6 ? "#6b4226" : C1); }
  }),
  movel("suculentas", "Trio de suculentas", "planta", { c: [1, 1, 1], preco: 60, peq: true }, cores("Pastel #f4a6c1 #cfe6fa", "Terracota #c46f3e #e0a05a", "Branco #f6f1ea #d9dce3"), (p) => {
    for (const [x, z, c, v] of [[5, 6, C1, FOLHA], [14, 7, C2, "#8fd9c4"], [9, 14, C1, VERDE]] as const) { p.cil(x, z, 3, 0, 4, c, 3.4); p.cil(x, z, 3.6, 4, 1, v); p.cil(x, z, 2.6, 5, 1, v); p.cil(x, z, 1.4, 6, 1, v); p.b(x - 1, 6, z - 1, 1, 1, 1, ROSA); }
  }),
  movel("terrario", "Terrário de fada", "planta", { c: [1, 1, 1], preco: 210, peq: true, tema: "magia" }, cores("Floresta #7ac74f #e2554b", "Encanto #b388eb #ffd166", "Neve #e8f4fb #4f8fe0"), (p) => {
    p.cil(10, 10, 7, 0, 1, ME); p.cil(10, 10, 6, 1, 2, C1); p.b(8, 3, 9, 2, 4, 2, W); p.r(6, 6, 7, 6, 2, 6, C2); p.b(12, 3, 11, 1, 2, 1, W); p.b(11, 5, 10, 3, 1, 3, C2); p.b(5, 3, 12, 2, 2, 2, VERDE); p.em("luz"); p.b(12, 11, 8, 1, 1, 1, OURO); p.b(6, 13, 11, 1, 1, 1, OURO); p.em("vidro"); for (let y = 3; y < 18; y++) for (let z = 2; z < 18; z++) for (let x = 2; x < 18; x++) { const q = Math.hypot(x - 9.5, z - 9.5, Math.max(0, y - 10)); if (q <= 7.6 && q > 6.7) p.b(x, y, z, 1, 1, 1, "#e6f7ff"); }
  }),
  movel("vaso-tulipas", "Vaso de tulipas", "planta", { c: [1, 1, 1], preco: 90, peq: true }, cores("Rosa #ff8fb5 #f6f1ea", "Vermelho #d9443a #cfe6fa", "Roxo #a06cd5 #ffe9a8"), (p) => {
    p.cil(10, 10, 3, 0, 7, C2, 4); for (const [x, z, h] of [[6, 9, 13], [13, 9, 14], [10, 12, 11], [9, 6, 16]]) { p.b(x, 7, z, 1, h - 7, 1, VERDE); p.b(x - 1, h, z - 1, 3, 3, 3, C1); p.b(x, h + 3, z, 1, 1, 1, C1); p.b(x - 1, 8, z, 1, 3, 1, FOLHA); }
  }),
];

export const ELETRONICOS: MovelNovo[] = [
  movel("geladeira-retro", "Geladeira retrô", "eletronico", { c: [2, 2, 4], preco: 560 }, cores("Menta #8fd9c4 #ffffff", "Vermelha #d9443a #ffffff", "Creme #f1e4d0 #d9a441"), (p) => {
    p.r(2, 1, 2, 16, 34, 15, C1, true); p.b(3, 0, 3, 14, 1, 13, K); p.b(2, 24, 16, 16, 1, 1, K); p.b(4, 14, 17, 1, 8, 1, G); p.b(4, 26, 17, 1, 5, 1, G); p.b(8, 29, 17, 6, 2, 1, C2);
    p.b(11, 18, 17, 3, 3, 1, OURO); p.b(8, 13, 17, 2, 2, 1, ROSA); p.b(13, 11, 17, 3, 3, 1, W); p.b(14, 13, 17, 1, 1, 1, VERM);
  }),
  movel("maquina-bebidas", "Máquina de bebidas", "eletronico", { c: [2, 2, 4], preco: 720, tema: "festival", pontos: [{ tipo: "usar", p: [0, 0, 0.75], r: 180 }] }, cores("Vermelha #d9443a #ffffff", "Azul #2f6fd0 #ffffff", "Branca #f6f1ea #4f8fe0"), (p) => {
    p.b(1, 0, 2, 18, 38, 14, C1); p.b(2, 17, 16, 16, 19, 1, W); p.b(3, 3, 16, 14, 5, 1, K); p.b(13, 10, 16, 4, 6, 1, G); p.b(3, 11, 16, 8, 3, 1, C2); p.b(1, 38, 2, 18, 1, 14, C2);
    for (const y of [18, 24, 30]) for (let x = 3; x < 17; x += 3) { p.b(x, y, 17, 2, 4, 1, LOMBADAS[p.acaso(6, x, y)]); p.b(x, y + 1, 17, 2, 1, 1, W); } p.em("luz"); for (const y of [22, 28, 34]) p.b(3, y, 16, 14, 1, 1, "#e8fbff"); for (let x = 3; x < 17; x += 3) p.b(x, 17, 17, 1, 1, 1, "#7ee08a");
  }),
  movel("caixa-de-som", "Caixa de som", "eletronico", { c: [1, 1, 2], preco: 180, tema: "idol" }, cores("Preta #2a2230 #6b7280", "Rosa #f4a6c1 #ffffff", "Madeira #a8774c #2a2230"), (p) => {
    p.b(1, 0, 1, 8, 18, 8, C1); for (const [y, r] of [[5, 3.4], [12, 2.6]]) for (let j = -4; j < 4; j++) for (let i = -4; i < 4; i++) { const q = Math.hypot(i + 0.5, j + 0.5); if (q <= r) p.b(5 + i, y + j, 8, 1, 1, 1, q < 1.3 ? K : C2); } p.b(3, 16, 9, 1, 1, 1, OURO); p.em("luz"); p.b(6, 16, 9, 1, 1, 1, "#7ee08a");
  }),
  movel("notebook-adesivado", "Notebook com adesivos", "eletronico", { c: [1, 1, 1], preco: 250, peq: true }, cores("Prata #c9d3dd #2a2230", "Preto #3a3542 #1f1a24", "Rosa #f4a6c1 #ffffff"), (p) => {
    p.b(2, 0, 7, 16, 1, 11, C1); for (let z = 9; z < 14; z += 2) for (let x = 3; x < 17; x += 2) p.b(x, 1, z, 1, 1, 1, C2); p.b(8, 1, 15, 4, 1, 2, C2); p.b(2, 1, 5, 16, 12, 1, C1); p.b(4, 6, 4, 3, 3, 1, ROSA); p.b(11, 4, 4, 4, 2, 1, OURO); p.em("luz"); p.b(3, 2, 6, 14, 10, 1, "#9fd8f2"); p.b(4, 9, 6, 6, 2, 1, "#ffffff"); p.b(4, 6, 6, 9, 1, 1, "#5fa9d6"); p.b(4, 4, 6, 7, 1, 1, "#5fa9d6");
  }),
  movel("console-retro", "Videogame retrô", "eletronico", { c: [1, 1, 1], preco: 190, peq: true }, cores("Cinza #c9c9d1 #6a4fc4", "Preto #2a2230 #c2352b", "Creme #f1e4d0 #9b3446"), (p) => {
    p.b(2, 0, 2, 16, 4, 9, C1); p.b(5, 4, 4, 10, 1, 4, C2); p.b(7, 5, 5, 6, 3, 2, K); p.b(8, 6, 7, 4, 1, 1, OURO); for (const x of [4, 7, 12, 15]) p.b(x, 1, 11, 1, 1, 1, K); p.r(1, 0, 14, 8, 2, 5, C1); p.b(3, 2, 15, 1, 1, 3, K); p.b(2, 2, 16, 3, 1, 1, K); p.b(6, 2, 16, 1, 1, 1, VERM); p.r(11, 0, 14, 8, 2, 5, C1); p.b(13, 2, 15, 1, 1, 3, K); p.b(12, 2, 16, 3, 1, 1, K); p.b(16, 2, 16, 1, 1, 1, VERM);
  }),
  movel("microfone-idol", "Microfone de idol", "eletronico", { c: [1, 1, 3], preco: 200, tema: "idol", pontos: [{ tipo: "usar", p: [0, 0, 0.5], r: 180 }] }, cores("Rosa #ff7ab8 #ffd166", "Prata #c9d3dd #2a2230", "Dourado #ffc93c #c2352b"), (p) => {
    p.cil(5, 5, 3.6, 0, 1, C1); p.b(5, 1, 5, 1, 20, 1, G); p.b(4, 20, 4, 3, 1, 3, C2); p.b(5, 21, 5, 1, 3, 2, C1); p.e(5.5, 25, 7, 1.8, 1.8, 1.8, G); p.b(3, 17, 6, 2, 2, 1, C1); p.b(6, 17, 6, 2, 2, 1, C1); p.b(5, 17, 6, 1, 1, 1, C2);
  }),
  movel("teclado-musical", "Piano de armário", "eletronico", { c: [3, 1, 3], preco: 680, pontos: [{ tipo: "usar", p: [0, 0, 0.5], r: 180 }], tema: "idol" }, cores("Preto #2a2230 #d9a441", "Branco #f6f1ea #f4a6c1", "Nogueira #7c5334 #d9a441"), (p) => {
    p.b(0, 0, 0, 30, 22, 5, C1); p.b(0, 22, 0, 30, 1, 6, C1); p.b(0, 11, 5, 30, 2, 5, C1); for (const x of [0, 28]) p.b(x, 0, 8, 2, 11, 2, C1); p.b(2, 13, 6, 26, 1, 4, "#ffffff"); for (let x = 3; x < 27; x += 2) if (x % 14 !== 7) p.b(x, 14, 6, 1, 1, 2, K); p.b(9, 16, 5, 12, 5, 1, W); for (const y of [17, 19]) p.b(10, y, 5, 10, 1, 1, K); p.b(13, 1, 5, 1, 1, 2, C2); p.b(16, 1, 5, 1, 1, 2, C2);
  }),
  movel("guitarra-suporte", "Guitarra no suporte", "eletronico", { c: [1, 1, 3], preco: 360, tema: "idol" }, cores("Vermelha #d9443a #ffffff", "Azul #2f6fd0 #ffe9a8", "Lilás #b388eb #ffffff"), (p) => {
    p.b(2, 0, 2, 1, 1, 6, K); p.b(7, 0, 2, 1, 1, 6, K); p.b(4, 0, 2, 2, 5, 1, K); p.r(1, 2, 4, 8, 5, 2, C1); p.r(2, 7, 4, 6, 4, 2, C1); p.b(8, 11, 4, 1, 1, 2, C1); p.b(1, 10, 4, 1, 3, 2, C1); p.r(3, 3, 6, 4, 5, 1, C2); p.b(4, 9, 5, 2, 13, 1, "#6b4226"); p.b(4, 9, 6, 1, 13, 1, "#d9dce3"); p.b(3, 22, 5, 4, 4, 1, C1); for (const y of [23, 25]) { p.b(2, y, 5, 1, 1, 1, G); p.b(7, y, 5, 1, 1, 1, G); } p.b(4, 4, 7, 2, 1, 1, K);
  }),
  movel("ventilador", "Ventilador de verão", "eletronico", { c: [1, 1, 2], preco: 130 }, cores("Azul #7cc4ea #ffffff", "Rosa #f7a8c4 #ffffff", "Menta #8fd9c4 #ffffff"), (p) => {
    p.cil(5, 5, 3.6, 0, 1, C2); p.b(4, 1, 4, 2, 8, 2, C2); p.b(4, 11, 2, 2, 3, 3, C2); for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { const r = Math.hypot(x - 4.5, y - 4.5); if (r > 4.2 && r < 5.1) p.b(x, 8 + y, 5, 1, 1, 2, C2); else if (r < 4.2 && (Math.abs(x - 4.5) < 1 || Math.abs(y - 4.5) < 1 || r < 1.6)) p.b(x, 8 + y, 5, 1, 1, 1, C1); } p.b(4, 12, 6, 2, 2, 1, C2);
  }),
  movel("robozinho-limpeza", "Robozinho ajudante", "eletronico", { c: [1, 1, 1], preco: 320, peq: true, tema: "mecha", semana: true }, cores("Branco #f6f1ea #5fe0f0", "Amarelo #ffc93c #5fe0f0", "Rosa #f7a8c4 #ffe9a8"), (p) => {
    p.b(4, 0, 6, 4, 2, 7, K); p.b(12, 0, 6, 4, 2, 7, K); p.r(4, 2, 5, 12, 7, 9, C1); p.b(8, 4, 14, 4, 3, 1, G); p.b(2, 4, 8, 2, 4, 3, G); p.b(16, 4, 8, 2, 4, 3, G); p.b(9, 9, 8, 2, 1, 2, G); p.r(3, 10, 4, 14, 8, 11, C1, true); p.b(9, 18, 9, 1, 2, 1, G); p.b(4, 11, 15, 12, 5, 1, K); p.em("luz"); p.b(6, 13, 16, 2, 2, 1, C2); p.b(12, 13, 16, 2, 2, 1, C2); p.b(9, 11, 16, 2, 1, 1, C2); p.b(8, 19, 8, 3, 1, 3, C2);
  }),
];

export const DECORACAO: MovelNovo[] = [
  movel("aquario", "Aquário", "decoracao", { c: [2, 1, 2], preco: 390 }, cores("Recife #ff8c42 #ffd166", "Neon #ff5f9a #5fe0f0", "Marinho #4f8fe0 #ffffff"), (p) => {
    p.b(0, 0, 0, 20, 6, 9, ME); p.b(1, 6, 1, 18, 1, 7, "#e8d5a8"); p.b(1, 17, 0, 18, 1, 9, K); for (const [x, h] of [[3, 6], [4, 8], [15, 7], [16, 4]]) p.b(x, 7, 3, 1, h, 1, FOLHA); p.b(11, 7, 3, 3, 2, 3, G); p.b(8, 7, 5, 1, 3, 1, ROSA); p.b(7, 9, 5, 1, 1, 1, ROSA);
    for (const [x, y, z, c] of [[6, 12, 4, C1], [12, 13, 3, C2], [10, 10, 6, C1]] as const) { p.b(x, y, z, 3, 2, 1, c); p.b(x - 1, y, z, 1, 1, 1, c); p.b(x + 2, y + 1, z + 1, 1, 1, 1, K); } p.em("vidro"); p.b(1, 7, 8, 18, 10, 1, "#bfe9f7"); p.b(1, 7, 1, 1, 10, 7, "#bfe9f7"); p.b(18, 7, 1, 1, 10, 7, "#bfe9f7"); p.b(1, 7, 0, 18, 10, 1, "#8fd3ee");
  }),
  movel("jogo-de-cha", "Jogo de chá", "decoracao", { c: [1, 1, 1], preco: 80, peq: true, tema: "cafe" }, cores("Azul #4f8fe0 #ffffff", "Rosa #f4a6c1 #ffffff", "Matcha #7a9a55 #f1e4d0"), (p) => {
    p.r(1, 0, 2, 18, 1, 16, ME); p.e(7, 4.5, 8, 4, 3.6, 4, C1); p.b(3, 1, 4, 8, 1, 8, C1); p.b(6, 8, 7, 2, 1, 2, C2); p.b(11, 5, 7, 2, 1, 2, C1); p.b(12, 6, 7, 1, 2, 2, C1); p.b(2, 3, 7, 1, 4, 1, C2); for (const [x, z] of [[14, 12], [8, 14]]) { p.cil(x, z, 2.2, 1, 3, C2, 2.6); p.cil(x, z, 1.5, 3, 1, "#8aa84f"); }
  }),
  movel("tigela-ramen", "Tigela de ramen", "decoracao", { c: [1, 1, 1], preco: 60, peq: true, tema: "cafe" }, cores("Vermelha #d9443a #ffffff", "Preta #2a2230 #c2352b", "Azul #2f5fd0 #ffffff"), (p) => {
    p.cil(10, 10, 3.4, 0, 1, C1); p.cil(10, 10, 4.5, 1, 6, C1, 8); p.cil(10, 10, 8.2, 6, 1, C2); p.cil(10, 10, 7, 6, 1, "#f0c76a"); for (let i = 0; i < 6; i++) p.b(5 + i, 7, 9 + (i % 3), 3, 1, 1, "#ffe6a6"); p.b(12, 7, 6, 3, 1, 3, W); p.b(13, 7, 7, 1, 1, 1, LAR); p.b(5, 7, 5, 4, 1, 3, "#b5533a"); p.b(12, 7, 11, 3, 1, 2, "#ffffff"); p.b(13, 7, 11, 1, 1, 1, ROSA); p.b(9, 6, 3, 1, 5, 2, "#2f3b2f"); p.b(11, 8, 9, 1, 1, 9, ME); p.b(13, 8, 9, 1, 1, 9, ME); for (const [x, z] of [[8, 14], [6, 12]]) p.b(x, 7, z, 1, 1, 1, FOLHA);
  }),
  movel("bandeja-sushi", "Bandeja de sushi", "decoracao", { c: [1, 1, 1], preco: 70, peq: true, tema: "cafe" }, cores("Madeira #a8774c", "Preta #2a2230", "Vermelha #9b3446"), (p) => {
    p.b(1, 1, 4, 18, 1, 13, C1); p.b(3, 0, 5, 2, 1, 11, C1); p.b(15, 0, 5, 2, 1, 11, C1); for (const [x, z, c] of [[2, 6, LAR], [8, 6, VERM], [14, 6, "#ffe08a"]] as const) { p.r(x, 2, z, 4, 2, 3, "#ffffff"); p.b(x, 4, z, 4, 1, 3, c); } for (const [x, c] of [[3, FOLHA], [8, LAR], [13, ROSA]] as const) { p.cil(x + 1.5, 13, 2, 2, 3, "#2f3b2f"); p.cil(x + 1.5, 13, 1.3, 4, 1, "#ffffff"); p.b(x + 1, 4, 12, 1, 1, 1, c); }
  }),
  movel("bolo-morango", "Bolo de morango", "decoracao", { c: [1, 1, 1], preco: 90, peq: true, tema: "cafe" }, cores("Morango #fff6ee #e2554b #f4a6c1", "Chocolate #7c5334 #e2554b #f1e4d0", "Matcha #b9cf8a #e2554b #ffffff"), (p) => {
    p.cil(10, 10, 8.4, 0, 1, G); p.cil(10, 10, 7, 1, 7, C1); p.cil(10, 10, 7.05, 4, 1, C3); for (let a = 0; a < 8; a++) { const x = Math.round(9.5 + Math.cos((a / 8) * 6.28) * 5), z = Math.round(9.5 + Math.sin((a / 8) * 6.28) * 5); p.b(x, 8, z, 1, 1, 1, C3); if (a % 2) { p.b(x, 9, z, 1, 1, 1, C2); } } p.b(9, 8, 9, 2, 2, 2, C2); p.b(9, 10, 9, 1, 1, 1, FOLHA); for (let x = 4; x < 16; x += 3) p.b(x, 7, 16, 1, 1, 1, C3);
  }),
  movel("cha-boba", "Chá com bolinhas", "decoracao", { c: [1, 1, 1], preco: 50, peq: true, tema: "cafe" }, cores("Leite #d9b08c #ff8fb5", "Taro #c3a6e6 #ffd166", "Matcha #a9c97a #4fb3e8"), (p) => {
    p.cil(10, 10, 4, 0, 12, C1, 5); for (const [x, y, z] of [[7, 1, 13], [10, 1, 14], [12, 2, 13], [8, 3, 14], [11, 4, 14], [13, 1, 11], [14, 3, 10]]) p.b(x, y, z, 1, 1, 1, K); p.cil(10, 10, 5.4, 12, 1, W); p.b(10, 12, 9, 2, 7, 2, C2); p.b(8, 7, 14, 1, 1, 1, K); p.b(12, 7, 14, 1, 1, 1, K);
  }),
  movel("daruma", "Daruma da sorte", "decoracao", { c: [1, 1, 1], preco: 100, peq: true, tema: "festival" }, cores("Vermelho #d9443a #fff3dc", "Dourado #e0a83a #fff3dc", "Branco #f6f1ea #ffd9cc"), (p) => {
    p.e(10, 7.5, 10, 7, 7.8, 6.6, C1); p.b(3, -1, 3, 14, 1, 14, ""); p.tela(6, 6, 16, [".xxxxxx.", "xxxxxxxx", "xkkxxkkx", "xkwxxwkx", ".xxxxxx."], { x: C2, k: K, w: W }); p.b(6, 11, 16, 3, 1, 1, K); p.b(11, 11, 16, 3, 1, 1, K); p.b(8, 5, 16, 4, 1, 1, K); p.b(7, 3, 16, 1, 1, 1, OURO); p.b(12, 3, 16, 1, 1, 1, OURO); p.b(9, 2, 16, 2, 2, 1, OURO);
  }),
  movel("biombo", "Biombo pintado", "decoracao", { c: [4, 1, 4], preco: 420, tema: "festival" }, cores("Sakura #7c5334 #fff6ee #f4a6c1", "Onda #2a2230 #eaf3f7 #2f6fd0", "Ouro #7c5334 #f0d58a #4f9d5b"), (p) => {
    for (let i = 0; i < 4; i++) { const z = i % 2 ? 5 : 3; p.b(i * 10, 0, z, 10, 34, 1, C1); p.b(i * 10 + 1, 2, z, 8, 30, 1, C2); for (let j = 0; j < 14; j++) { const x = p.acaso(8, i, j), y = p.acaso(20, j, i, 5) + 8; p.b(i * 10 + 1 + x, 2 + y, z, 1, 1, 1, C3); if (x < 7) p.b(i * 10 + 2 + x, 2 + y, z, 1, 1, 1, C3); } p.b(i * 10 + 1, 4 + i * 3, z, 8, 1, 1, ME); }
  }),
  movel("mini-torii", "Portal torii", "decoracao", { c: [4, 1, 5], preco: 650, tema: "festival" }, cores("Vermelho #d9443a #2a2230", "Laranja #f07a3a #2a2230", "Branco #f6f1ea #9b3446"), (p) => {
    for (const x of [6, 31]) { p.cil(x + 1.5, 5, 2.6, 0, 2, C2); p.cil(x + 1.5, 5, 1.7, 2, 38, C1); } p.b(3, 30, 4, 34, 3, 2, C1); p.b(1, 39, 3, 38, 3, 4, C1); p.b(0, 42, 3, 40, 2, 4, C2); p.b(0, 44, 3, 3, 1, 4, C2); p.b(37, 44, 3, 3, 1, 4, C2); p.b(18, 33, 4, 4, 6, 2, C1); p.b(19, 34, 6, 2, 4, 1, OURO); for (const x of [10, 16, 23, 29]) { p.b(x, 28, 6, 1, 2, 1, W); p.b(x + 1, 26, 6, 1, 2, 1, W); }
  }),
  movel("fonte-bambu", "Fonte de bambu", "decoracao", { c: [2, 2, 2], preco: 440, tema: "festival" }, cores("Pedra #8f959e #7cb55a", "Clara #cfcac0 #a9c94f", "Escura #55525e #7cb55a"), (p) => {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; p.e(10 + Math.cos(a) * 7.6, 1.5, 10 + Math.sin(a) * 7.6, 2, 2, 2, C1); } p.b(0, -2, 0, 20, 2, 20, ""); p.b(3, 0, 3, 2, 14, 2, C2); p.b(4, 11, 4, 8, 2, 2, C2); p.b(12, 11, 4, 1, 2, 2, K); p.e(16, 3, 4, 2, 2.4, 2, FOLHA); p.em("brilho"); p.cil(10, 10, 6.6, 0, 1, "#8fd8ee"); p.b(12, 1, 4, 1, 10, 1, "#c9f0fb"); p.b(7, 1, 12, 3, 1, 1, W);
  }),
  movel("pelucia-urso", "Urso de pelúcia gigante", "decoracao", { c: [2, 2, 3], preco: 480 }, cores("Caramelo #c98e5c #f1d9b5 #c2352b", "Branco #f6f1ea #ffd9e6 #4f8fe0", "Rosa #f4a6c1 #ffe6ef #e75480"), (p) => {
    p.e(10, 7, 9, 7, 7.6, 6, C1); p.b(2, -2, 2, 16, 2, 16, ""); p.e(10, 7, 13, 4, 5, 2.6, C2); for (const x of [4, 16]) { p.e(x, 3, 15, 3, 3, 4, C1); p.b(x - 1, 2, 18, 2, 2, 1, C2); p.e(x + (x < 10 ? -1 : 1), 9, 12, 2.4, 3.6, 3, C1); } p.e(10, 19, 9, 6.6, 6, 5.6, C1); for (const x of [4, 16]) { p.e(x, 24, 8, 2.6, 2.6, 1.8, C1); p.b(x - 1, 23, 9, 2, 2, 1, C2); } p.e(10, 17.5, 14, 2.8, 2, 1.6, C2); p.b(9, 18, 15, 2, 1, 1, K); p.b(6, 20, 13, 2, 2, 1, K); p.b(12, 20, 13, 2, 2, 1, K); p.b(6, 13, 14, 3, 2, 1, C3); p.b(11, 13, 14, 3, 2, 1, C3); p.b(9, 13, 14, 2, 2, 2, C3);
  }),
  movel("pelucia-coelho", "Coelho de pelúcia", "decoracao", { c: [1, 1, 1], preco: 120, peq: true }, cores("Rosa #ffd0e0 #e75480", "Branco #ffffff #f4a6c1", "Lilás #d9c9ff #6a4fc4"), (p) => {
    p.e(10, 4, 10, 4.4, 4.4, 4, C1); p.b(3, -1, 3, 14, 1, 14, ""); p.e(10, 11, 10, 4.6, 4, 4, C1); for (const x of [7, 11]) { p.b(x, 14, 9, 2, 6, 2, C1); p.b(x, 15, 11, 1, 4, 1, C2); } p.b(7, 11, 13, 1, 2, 1, K); p.b(12, 11, 13, 1, 2, 1, K); p.b(9, 10, 14, 2, 1, 1, C2); for (const x of [5, 12]) p.e(x + 1.5, 1.5, 14, 2, 2, 2.4, C1); p.b(8, 7, 13, 4, 1, 1, C2);
  }),
  movel("globo-luminoso", "Globo terrestre", "decoracao", { c: [1, 1, 1], preco: 140, peq: true, tema: "escola" }, cores("Azul #4f9fe0 #6ab04c", "Antigo #d9b98a #a8774c", "Lua #d9dce3 #9aa5b1"), (p) => {
    p.cil(10, 10, 4.4, 0, 1, ME); p.b(9, 1, 9, 2, 3, 2, OURO); p.e(10, 10, 10, 6, 6, 6, C1); for (let i = 0; i < 40; i++) { const x = 5 + p.acaso(6, Math.floor(i / 6)) + (i % 3), y = 6 + p.acaso(7, Math.floor(i / 6), 2) + ((i / 3) | 0) % 2; const z = Math.floor(9.5 + Math.sqrt(Math.max(0, 34 - (x - 9.5) ** 2 - (y - 9.5) ** 2))); if ((x - 9.5) ** 2 + (y - 9.5) ** 2 < 28) p.b(x, y, z, 1, 1, 1, C2); } p.b(3, 10, 9, 1, 1, 2, OURO); p.b(16, 10, 9, 1, 1, 2, OURO);
  }),
  movel("kit-desenho", "Mesa digital de desenho", "decoracao", { c: [1, 1, 1], preco: 130, peq: true }, cores("Preta #2a2230 #5fe0f0", "Branca #f6f1ea #ff8fb5", "Lilás #b388eb #ffe9a8"), (p) => {
    for (let i = 0; i < 11; i++) p.b(1, 1 + (10 - i > 5 ? 2 : 1), 4 + i, 18, 1, 1, C1); p.b(1, 0, 4, 18, 3, 11, C1); p.em("luz"); p.b(3, 3, 5, 14, 1, 9, "#f7fbff"); p.chao(6, 3, 6, ["..x..x..", ".xxxxxx.", ".xkxxkx.", ".xxxxxx.", "..x..x.."], { x: C2, k: K }); p.em("normal"); p.b(4, 0, 17, 12, 1, 1, W); p.b(16, 0, 17, 1, 1, 1, K); p.b(2, 1, 17, 0, 0, 0, W);
  }),
];

export const PAREDE: MovelNovo[] = [
  movel("quadro-onda", "Quadro da grande onda", "poster", { c: [3, 1, 4], preco: 180, parede: true }, cores("Clássico #7c5334 #2f5f9a #f1e4d0", "Rosa #ffffff #e75480 #ffe6ef", "Noite #2a2230 #4f8fe0 #2b2f63"), (p) => {
    quadro(p, 30, 20, C1, C3); p.tela(1, 1, 1, ["............................", "....................rrr.....", "...................rrrrr....", ".....wwww..........rrrrr....", "...wwbbbbww.........rrr.....", "..wbbbbwwbbw................", ".wbbbbw..wwbw...............", ".bbbbw.....w................", "bbbbbw..............www.....", "bbbbbbw...........wwbbbw....", "bbbbbbbww.......wwbbbbbbww..", "bbbbbbbbbwwwwwwwbbbbbbbbbbww", "bbbwwbbbbbbbbbbbbbbwwbbbbbbb", "bbbbbbbbwwwbbbbbbbbbbbbwwbbb", "bbbbbbbbbbbbbbbbbbbbbbbbbbbb"], { b: C2, w: W, r: VERM });
  }),
  movel("poster-lua-cheia", "Pôster da lua cheia", "poster", { c: [2, 1, 6], preco: 140, parede: true, tema: "ninja" }, cores("Azul #1f2a5a #ffe9a8 #0f1433", "Vermelho #8a1f2a #ffd9a8 #2a0f18", "Roxo #4a2a7a #ffd9f0 #1c1036"), (p) => {
    quadro(p, 20, 29, W, C1); for (let y = 0; y < 27; y++) for (let x = 0; x < 18; x++) if (Math.hypot(x - 9, y - 17) < 6.4) p.b(1 + x, 1 + y, 1, 1, 1, 1, C2); p.tela(1, 1, 1, ["......kk..........", ".....kkkk.....k...", ".....kkkk....k....", "......kk....k.....", "....kkkkkk.k......", "...kkkkkkkk.......", "...k.kkkk.........", "....kkkkkk........", "..kkkkkkkkkkkk....", "kkkkkkkkkkkkkkkkkk", "kkkkkkkkkkkkkkkkkk"], { k: C3 });
  }),
  movel("poster-show", "Pôster de show", "poster", { c: [2, 1, 6], preco: 140, parede: true, tema: "idol" }, cores("Rosa #ff7ab8 #ffe9a8 #6a2a7a", "Azul #4fb3e8 #ffffff #23427a", "Laranja #ff8c42 #fff3cf #7a2a3a"), (p) => {
    quadro(p, 20, 29, W, C1); for (let i = 0; i < 27; i++) for (let x = 0; x < 18; x++) if (((x - 9) * 2 + (i - 27) * (x < 9 ? -1 : 1) * 0.6 + 60) % 9 < 3) p.b(1 + x, 1 + i, 1, 1, 1, 1, C2); p.tela(3, 1, 1, ["..kkkkkkkk....", ".kkkkkkkkkk...", ".kkppppppkk...", ".kpkppppkpk.s.", ".kppppppppk.s.", "..kpprrppk.ss.", "...ppppp..ssp.", "..cccccccccp..", ".ccccccccc....", ".pcccccccc....", ".p.cccccc.....", "...cccccc.....", "..cccccccc....", ".cccccccccc...", "...pp..pp.....", "...pp..pp.....", "...kk..kk....."], { k: C3, p: "#f7c6a3", r: VERM, c: "#ffffff", s: G }); p.b(3, 23, 1, 14, 3, 1, C3); for (const x of [4, 6, 9, 11, 14]) p.b(x, 24, 1, 1, 1, 1, "#ffffff");
  }),
  movel("relogio-gato", "Relógio de gatinho", "parede", { c: [1, 1, 5], preco: 150, parede: true }, cores("Preto #3a3542 #fff3dc", "Rosa #f4a6c1 #ffffff", "Laranja #f0a35a #fff3dc"), (p) => {
    p.r(0, 11, 0, 10, 10, 2, C1); for (const x of [0, 7]) { p.b(x, 21, 0, 3, 1, 2, C1); p.b(x + (x > 5 ? 1 : 0), 22, 0, 2, 1, 2, C1); p.b(x + (x > 5 ? 2 : 0), 23, 0, 1, 1, 2, C1); } p.r(1, 12, 2, 8, 8, 1, C2); p.b(5, 16, 3, 1, 3, 1, K); p.b(5, 15, 3, 3, 1, 1, VERM); p.b(2, 17, 3, 1, 1, 1, K); p.b(4, 5, 0, 1, 7, 1, C1); p.b(5, 3, 0, 1, 3, 1, C1); p.b(6, 2, 0, 1, 2, 1, C1);
  }),
  movel("prateleira-figures", "Prateleira com bonequinhos", "parede", { c: [3, 1, 3], preco: 220, parede: true }, cores("Branca #ffffff #e75480 #4fb3e8", "Madeira #a8774c #c2352b #ffd166", "Preta #2a2230 #b388eb #7ac74f"), (p) => {
    p.b(0, 2, 0, 30, 1, 7, C1); for (const x of [4, 24]) p.b(x, 0, 0, 1, 2, 4, C1); for (const [i, x] of [2, 8, 21, 26].entries()) { const c = i % 2 ? C2 : C3; p.b(x, 3, 2, 3, 2, 2, c); p.b(x, 5, 2, 3, 3, 3, "#f7c6a3"); p.b(x, 7, 1, 3, 2, 4, i % 3 ? K : LAR); p.b(x, 5, 1, 3, 3, 1, i % 3 ? K : LAR); p.b(x, 6, 4, 1, 1, 1, K); p.b(x + 2, 6, 4, 1, 1, 1, K); } livros(p, 13, 19, 3, 1, 7, 4);
  }),
  movel("espelho-lua", "Espelho de lua", "parede", { c: [2, 1, 4], preco: 200, parede: true, tema: "magia" }, cores("Dourado #e0b04a", "Prata #c9d3dd", "Rosa #f4a6c1"), (p) => {
    for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) { const r = Math.hypot(x - 9, y - 9); if (r < 9.4) { const lua = Math.hypot(x - 12, y - 11) > 7; p.b(x, y, 0, 1, 1, lua ? 2 : 1, lua ? C1 : r > 8.4 ? C1 : "#cfeaf5"); } } p.b(12, 13, 0, 3, 1, 1, "#ffffff"); p.b(10, 8, 0, 2, 1, 1, "#ffffff");
  }),
  movel("mascara-raposa", "Máscara de raposa na parede", "parede", { c: [1, 1, 2], preco: 130, parede: true, tema: "festival" }, cores("Branca #ffffff #d9443a", "Preta #2a2230 #ffd166", "Vermelha #c2352b #ffffff"), (p) => {
    p.tela(0, 0, 0, ["xr......rx", "xxr....rxx", ".xxxrrxxx.", ".xrxxxxrx.", ".xkkxxkkx.", ".xxxxxxxx.", "rrxxxxxxrr", "..xxkkxx..", "...xxxx..."], { x: C1, r: C2, k: K }); p.b(3, 1, 1, 4, 3, 1, C1); p.b(4, 1, 2, 2, 2, 1, C1); p.b(4, 2, 3, 2, 1, 1, K);
  }),
  movel("leque-gigante", "Leque de parede", "parede", { c: [3, 1, 3], preco: 160, parede: true, tema: "festival" }, cores("Sol #d9443a #fff3dc", "Onda #2f6fd0 #eaf3f7", "Sakura #f4a6c1 #ffffff"), (p) => {
    for (let y = 0; y < 15; y++) for (let x = 0; x < 30; x++) { const r = Math.hypot(x - 14.5, y); const a = Math.atan2(y, x - 14.5); if (r < 14.8 && r > 2 && y > Math.abs(x - 14.5) * 0.12) p.b(x, y, 0, 1, 1, Math.floor(a * 7) % 2 ? 1 : 2, r > 12.8 ? C1 : r < 5 ? ME : Math.hypot(x - 14.5, y - 9) < 3.2 ? C1 : C2); }
  }),
  movel("sino-do-vento", "Sino do vento", "parede", { c: [1, 1, 3], preco: 90, parede: true, tema: "festival" }, cores("Peixinho #bfe9f7 #ff7a4f", "Sakura #ffe0ec #e75480", "Folha #dff2c9 #4f9d5b"), (p) => {
    p.b(4, 13, 0, 1, 2, 3, ME); p.em("vidro"); p.e(4.5, 10, 2.5, 2.8, 2.8, 2.5, C1); p.b(1, 7, 0, 7, 1, 6, ""); p.em("normal"); p.b(3, 10, 5, 2, 1, 1, C2); p.b(5, 11, 5, 1, 1, 1, C2); p.b(4, 5, 2, 1, 4, 1, K); p.b(3, 0, 2, 3, 5, 1, W); p.b(4, 1, 3, 1, 3, 1, C2);
  }),
  movel("mural-fotos", "Mural de fotos", "parede", { c: [3, 1, 3], preco: 120, parede: true }, cores("Cortiça #d2a56d #7c5334", "Branco #f6f1ea #c9b8ff", "Preto #3a3542 #6b7280"), (p) => {
    quadro(p, 30, 15, C2, C1); for (const [i, [x, y]] of ([[2, 8], [8, 7], [15, 9], [21, 8], [3, 2], [11, 2], [18, 3], [24, 2]] as const).entries()) { p.b(x, y, 2, 4, 5, 1, "#ffffff"); p.b(x + 1, y + 2, 2, 2, 2, 1, [AZUL, ROSA, OURO, FOLHA, LAR, "#b388eb", VERM, AZUL][i]); p.b(x + 1, y + 4, 3, 1, 1, 1, i % 2 ? VERM : OURO); }
  }),
  movel("bandeirinhas-sol", "Cortininha noren", "parede", { c: [3, 1, 3], preco: 130, parede: true, tema: "cafe" }, cores("Índigo #2f3e7a #ffffff", "Vermelha #c2352b #ffffff", "Verde #2e6b4f #ffe9a8"), (p) => {
    p.b(0, 13, 0, 30, 1, 1, ME); for (let i = 0; i < 3; i++) p.b(i * 10 + 1, 1, 0, 9, 12, 1, C1); p.tela(12, 4, 1, ["...x...", "..xxx..", ".xxxxx.", "xxkkkxx", ".xkkkx."], { x: C2, k: C1 }); for (const x of [4, 24]) p.cil(x + 0.5, 0.5, 0, 0, 0, C2); p.b(4, 6, 0, 3, 3, 1, C2); p.b(23, 6, 0, 3, 3, 1, C2);
  }),
  movel("escudo-heroi", "Escudo e espada", "parede", { c: [2, 1, 5], preco: 280, parede: true, tema: "magia", semana: true }, cores("Azul #2f5fd0 #ffd166", "Vermelho #c2352b #c9d3dd", "Verde #2e8b57 #ffd166"), (p) => {
    for (let i = 0; i < 22; i++) { const x = Math.round(2 + i * 0.7); p.b(x, i + 1, 0, 2, 1, 1, i > 17 ? ME : i === 17 ? OURO : "#d9dce3"); } p.b(12, 17, 0, 6, 2, 1, OURO); for (let y = 0; y < 16; y++) { const m = y < 7 ? Math.min(7, 1 + y) : 7; p.b(10 - m, 3 + y, 1, m * 2, 1, 2, C2); if (m > 1 && y > 0 && y < 15) p.b(11 - m, 3 + y, 2, m * 2 - 2, 1, 2, C1); } p.b(9, 6, 3, 2, 10, 2, C2); p.b(6, 11, 3, 8, 2, 2, C2);
  }),
];

type Bicho = { corpo?: string; barriga?: string; focinho?: string; orelha: "ponta" | "redonda" | "longa" | "caida" | "nenhuma"; rabo?: "fino" | "enrolado" | "peludo" | "bola" | "nenhum"; patas?: string; olhos?: string; deitado?: boolean };
/** Bichinho sentado de frente, em cubos de 2,5 cm (20 × 20 de pegada). */
function bicho(p: Pintor, o: Bicho) {
  const c = o.corpo ?? C1, b = o.barriga ?? C2, f = o.focinho ?? C2, pt = o.patas ?? c;
  p.e(10, 6, 9, 5, 6.4, 5.4, c); p.b(3, -1, 2, 14, 1, 16, ""); p.e(10, 6, 12.5, 3, 4.6, 2.2, b);
  for (const x of [6, 12]) { p.r(x, 0, 12, 2, 5, 2, pt); p.b(x, 0, 14, 2, 1, 1, pt); } for (const x of [4, 13]) p.r(x, 0, 7, 3, 3, 5, c);
  p.r(4, 10, 6, 12, 9, 9, c, true); p.r(3, 11, 7, 14, 6, 7, c);
  p.r(7, 11, 15, 6, 3, 1, f); p.b(9, 13, 16, 2, 1, 1, o.olhos === "claro" ? ROSA : K); p.b(5, 14, 15, 2, 2, 1, K); p.b(13, 14, 15, 2, 2, 1, K); p.b(5, 15, 15, 1, 1, 1, "#ffffff"); p.b(13, 15, 15, 1, 1, 1, "#ffffff");
  if (o.orelha === "ponta") for (const x of [3, 13]) { p.b(x, 18, 9, 4, 1, 2, c); p.b(x, 19, 9, 3 + (x > 10 ? 1 : 0), 2, 2, c); p.b(x + 1, 21, 9, 2, 1, 2, c); p.b(x + 1, 19, 11, 2, 1, 1, ROSA); }
  if (o.orelha === "redonda") for (const x of [4.5, 15.5]) p.e(x, 19, 9, 2.4, 2.4, 1.6, pt);
  if (o.orelha === "longa") for (const x of [5, 12]) { p.b(x, 18, 9, 3, 8, 2, c); p.b(x + 1, 19, 11, 1, 6, 1, ROSA); }
  if (o.orelha === "caida") for (const x of [2, 16]) p.b(x, 11, 8, 2, 7, 4, pt);
  if (o.rabo === "fino") { p.b(15, 1, 4, 2, 2, 3, c); p.b(16, 2, 4, 2, 7, 2, c); }
  if (o.rabo === "enrolado") p.e(10, 9, 3, 2.6, 2.6, 1.8, b);
  if (o.rabo === "peludo") { p.e(16, 4, 5, 3, 3.6, 3, c); p.e(17, 8, 5, 2.4, 2.6, 2.4, b); }
  if (o.rabo === "bola") p.e(10, 3, 3, 2, 2, 1.8, b);
}
const PET = { c: [1, 1, 2] as [number, number, number], t: 0.025 };
export const MASCOTES: MovelNovo[] = [
  movel("mascote-gato", "Gatinho", "mascote", { ...PET, preco: 400 }, cores("Laranja #f0a35a #fff3dc", "Preto #3f3a49 #6b6478", "Branco #ffffff #ffe6ef", "Cinza #9aa1ae #e6e8ee"), (p) => { bicho(p, { orelha: "ponta", rabo: "fino" }); for (const x of [8, 10, 12]) p.b(x - 0, 18, 8, 1, 1, 4, C2); p.b(8, 9, 14, 4, 1, 1, VERM); p.b(9, 8, 15, 2, 1, 1, OURO); }),
  movel("mascote-shiba", "Shiba", "mascote", { ...PET, preco: 450 }, cores("Caramelo #e0954a #fff3dc", "Preto #3a3542 #f1d9b5", "Creme #f6e3c4 #ffffff"), (p) => { bicho(p, { orelha: "ponta", rabo: "enrolado" }); p.b(3, 11, 14, 4, 2, 1, C2); p.b(13, 11, 14, 4, 2, 1, C2); p.b(5, 17, 15, 2, 1, 1, C2); p.b(13, 17, 15, 2, 1, 1, C2); p.b(8, 9, 14, 4, 1, 1, "#2f5fd0"); }),
  movel("mascote-coelho", "Coelhinho", "mascote", { ...PET, preco: 380 }, cores("Branco #ffffff #ffe6ef", "Marrom #b98a63 #f1e0c9", "Cinza #b7bcc6 #f2f3f6"), (p) => bicho(p, { orelha: "longa", rabo: "bola", olhos: "claro" })),
  movel("mascote-raposa", "Raposinha", "mascote", { ...PET, preco: 520, tema: "festival" }, cores("Vermelha #e07a3a #ffffff", "Ártica #f3f6fb #cfe0f0", "Noite #4a4570 #c9b8ff"), (p) => { bicho(p, { orelha: "ponta", rabo: "peludo", patas: K }); p.b(3, 11, 14, 3, 3, 1, C2); p.b(14, 11, 14, 3, 3, 1, C2); }),
  movel("mascote-panda", "Pandinha", "mascote", { ...PET, preco: 520 }, cores("Clássico #ffffff #ffffff #2a2230", "Rosa #ffffff #ffffff #f4a6c1", "Ruivo #f6e3c4 #c46f3e #8a4526"), (p) => { bicho(p, { orelha: "redonda", patas: C3, rabo: "bola" }); p.b(4, 13, 15, 3, 3, 1, C3); p.b(13, 13, 15, 3, 3, 1, C3); p.b(5, 14, 16, 1, 1, 1, "#ffffff"); p.b(14, 14, 16, 1, 1, 1, "#ffffff"); p.b(5, 7, 13, 10, 2, 1, C3); p.b(13, 1, 15, 1, 10, 1, FOLHA); }),
  movel("mascote-capivara", "Capivara zen", "mascote", { ...PET, preco: 600 }, cores("Marrom #a8774c #c99a6a", "Clara #c9a27a #e6cdae", "Escura #7c5334 #a8774c"), (p) => {
    p.r(5, 0, 1, 10, 9, 16, C1, true); for (const [x, z] of [[5, 2], [13, 2], [5, 14], [13, 14]]) p.b(x, 0, z, 2, 1, 2, ME); p.r(5, 7, 11, 10, 8, 8, C1, true); p.b(6, 8, 19, 8, 5, 1, C2); p.b(7, 11, 19, 1, 1, 1, K); p.b(12, 11, 19, 1, 1, 1, K); p.b(4, 12, 15, 1, 1, 2, K); p.b(15, 12, 15, 1, 1, 2, K); for (const x of [5, 13]) p.b(x, 15, 11, 2, 1, 2, ME); p.e(10, 17, 14, 2.6, 2.4, 2.6, LAR); p.b(9, 19, 14, 2, 1, 1, FOLHA);
  }),
  movel("mascote-pinguim", "Pinguim", "mascote", { ...PET, preco: 460 }, cores("Azul #3f5f9a #ffffff #ffb020", "Preto #2a2a36 #ffffff #ff8c42", "Rosa #f08ab0 #ffffff #ffd166"), (p) => {
    p.e(10, 9, 10, 6.4, 9.4, 6, C1); p.b(2, -1, 2, 16, 1, 16, ""); p.e(10, 8, 13.5, 4.6, 7, 3, C2); p.b(5, 15, 15, 0, 0, 0, C1); p.b(7, 13, 16, 1, 2, 1, K); p.b(12, 13, 16, 1, 2, 1, K); p.b(9, 11, 16, 2, 1, 2, C3); for (const x of [5, 12]) p.b(x, 0, 13, 3, 1, 5, C3); for (const x of [2, 17]) p.b(x, 5, 9, 1, 7, 3, C1); p.b(4, 9, 14, 12, 1, 2, VERM); p.b(12, 5, 16, 2, 4, 1, VERM);
  }),
  movel("mascote-dragao", "Dragãozinho", "mascote", { ...PET, preco: 750, tema: "magia" }, cores("Verde #6ab86a #f6e9b0 #ffb020", "Vermelho #d9544a #ffe0b0 #ffd166", "Azul #5a9fe0 #e0f2ff #c9b8ff"), (p) => { bicho(p, { orelha: "nenhuma", rabo: "nenhum" }); for (const x of [5, 13]) { p.b(x, 19, 8, 2, 2, 2, C3); p.b(x, 21, 7, 1, 2, 1, C3); } for (const [y, z] of [[19, 5], [15, 4], [11, 3], [7, 2]]) p.b(9, y, z, 2, 2, 2, C3); for (const s of [0, 1]) { const x = s ? 15 : 2; p.b(x, 9, 4, 3, 5, 1, C2); p.b(s ? 18 : 0, 11, 4, 2, 5, 1, C2); p.b(x, 14, 4, 3, 1, 1, C1); } p.b(15, 1, 3, 3, 2, 3, C1); p.b(17, 3, 3, 2, 3, 2, C3); }),
  movel("mascote-axolote", "Axolote", "mascote", { ...PET, preco: 560 }, cores("Rosa #ffc4d6 #ff7a9f", "Azul #a9d4f5 #4f8fe0", "Dourado #ffe08a #ff9a3c"), (p) => {
    p.r(6, 0, 0, 8, 5, 12, C1, true); p.b(9, 5, 0, 2, 2, 8, C2); p.r(3, 1, 9, 14, 9, 8, C1, true); for (const [i, y] of [3, 6, 9].entries()) { p.b(0 + (i === 1 ? 0 : 1), y, 10, 3 - (i === 1 ? 0 : 1), 1, 2, C2); p.b(17, y, 10, 3 - (i === 1 ? 0 : 1), 1, 2, C2); } p.b(5, 5, 17, 1, 2, 1, K); p.b(14, 5, 17, 1, 2, 1, K); p.b(8, 4, 17, 4, 1, 1, K); p.b(4, 4, 17, 1, 1, 1, C2); p.b(15, 4, 17, 1, 1, 1, C2); for (const x of [4, 14]) { p.b(x, 0, 13, 2, 1, 5, C1); p.b(x, 0, 2, 2, 1, 3, C1); }
  }),
  movel("mascote-hamster", "Hamster", "mascote", { c: [1, 1, 1], peq: true, preco: 300 }, cores("Caramelo #e8b06a #fff3dc", "Cinza #b7bcc6 #ffffff", "Branco #ffffff #ffe6ef"), (p) => {
    p.e(10, 5.5, 9.5, 5.6, 5.8, 5, C1); p.b(3, -1, 2, 14, 1, 16, ""); p.e(10, 5, 12.4, 4.2, 4.4, 2.6, C2); for (const x of [6, 14]) p.e(x, 11, 9, 1.6, 1.6, 1.2, ROSA); p.b(7, 7, 14, 1, 2, 1, K); p.b(12, 7, 14, 1, 2, 1, K); p.b(9, 6, 15, 2, 1, 1, ROSA); p.b(8, 3, 15, 4, 2, 1, "#6b4226"); p.b(9, 3, 15, 1, 2, 1, W); for (const x of [7, 11]) p.b(x, 0, 13, 2, 1, 3, ROSA);
  }),
  movel("mascote-coruja", "Corujinha", "mascote", { c: [1, 1, 1], peq: true, preco: 320, tema: "magia" }, cores("Marrom #9a6a45 #f1d9b5", "Branca #f6f6fa #d9dce3", "Roxa #7a5fb5 #e0d3ff"), (p) => {
    p.e(10, 7, 10, 5.4, 7.2, 5, C1); p.b(3, -1, 3, 14, 1, 14, ""); p.e(10, 5, 13, 3.6, 4.4, 2.2, C2); for (const x of [6, 11]) { p.b(x, 9, 14, 3, 3, 1, "#ffffff"); p.b(x + 1, 10, 15, 1, 1, 1, K); } p.b(9, 8, 15, 2, 1, 1, OURO); for (const x of [5, 13]) p.b(x, 13, 10, 2, 2, 1, C1); for (const x of [7, 11]) p.b(x, 0, 14, 2, 1, 2, OURO);
  }),
  movel("mascote-polvo", "Polvinho", "mascote", { c: [1, 1, 1], peq: true, preco: 280 }, cores("Coral #ff8a75 #ffc2b5", "Roxo #a68be0 #dccfff", "Menta #7fd4bd #d0f5ea"), (p) => {
    p.e(10, 8.5, 10, 6, 6.4, 5.8, C1); p.b(3, 0, 3, 14, 3, 14, ""); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28 + 0.4; const x = Math.round(9 + Math.cos(a) * 5.5), z = Math.round(9 + Math.sin(a) * 5.5); p.b(x, 0, z, 2, 5, 2, C1); p.b(x + (x > 9 ? 1 : -1), 0, z, 2, 1, 2, C2); } p.b(7, 8, 15, 1, 2, 1, K); p.b(12, 8, 15, 1, 2, 1, K); p.b(9, 7, 15, 2, 1, 1, K); p.b(5, 7, 14, 2, 1, 1, C2); p.b(13, 7, 14, 2, 1, 1, C2);
  }),
];

export const MOVEIS_NOVOS: MovelNovo[] = [...MASCOTES, ...CAMAS, ...MESAS, ...CADEIRAS, ...SOFAS, ...ESTANTES, ...COLECAO, ...TAPETES, ...LUZES, ...PLANTAS, ...ELETRONICOS, ...DECORACAO, ...PAREDE];
