// Estilos do quarto comprados com AP Coins: pisos, papéis de parede, clima e quarto maior. Cada desenho é um quadro de 20 × 20 pixels
// (1 metro, cubinhos de 5 cm) na cor que a pessoa escolheu, e serve ao 3D e à miniatura. Puro (sem three). docs/plano-quarto-otaku-2.md
import type { EpocaId } from "./epocas";
import { hash, mulberry32 } from "./voxel";

/** Lado do desenho em pixels. */
export const LADO = 20;
/** Um pixel: quanto clarear (+) ou escurecer (−) a cor escolhida, ou uma cor fixa. */
type Ponto = number | string;
type Pintura = (x: number, y: number) => Ponto;
export type EstiloDoQuarto = { id: string; nome: string; preco: number; epoca?: EpocaId; pinta?: Pintura; /** Cor sugerida: entra junto ao escolher. */ cor?: string };

/** Desenhos em texto postos no quadro: cada letra é um Ponto; fora deles vale `fundo`. */
function carimbos(fundo: Ponto | Pintura, lista: { em: [number, number][]; d: string[]; c: Record<string, Ponto> }[]): Pintura {
  const m = new Map<number, Ponto>();
  for (const { em, d, c } of lista) for (const [ox, oy] of em) d.forEach((l, j) => [...l].forEach((ch, i) => c[ch] !== undefined && m.set(((oy + j) % LADO) * LADO + ((ox + i) % LADO), c[ch])));
  return (x, y) => m.get(y * LADO + x) ?? (typeof fundo === "function" ? fundo(x, y) : fundo);
}
/** Granulado fixo (o mesmo em todo lugar): um número de 0 a 1 por pixel. */
function grao(semente: string): (x: number, y: number) => number {
  const r = mulberry32(hash(semente)), v = Array.from({ length: LADO * LADO }, r);
  return (x, y) => v[y * LADO + x];
}
const FLOR = [".x.", "xox", ".x."], CORACAO = ["x.x", "xxx", ".x."], ESTRELA = ["..x..", ".xxx.", "xxxxx", ".xxx.", ".x.x."], PETALA = ["x.", "xx"];
const NUVEM = ["..xxx...", ".xxxxxx.", "xxxxxxxx"], FLOCO = ["x.x.x", ".xxx.", "xxxxx", ".xxx.", "x.x.x"];

const gGrama = grao("grama"), gAreia = grao("areia"), gCarpete = grao("carpete"), gNeve = grao("neve"), gMarmore = grao("marmore");
export const PISOS = [
  { id: "tabuas", nome: "Tábuas", preco: 0 },
  { id: "tatami", nome: "Tatame", preco: 200, cor: "#d9d49a", pinta: (x, y) => (y === 0 || y === 10 ? "#5c7a4a" : (y < 10 ? x === 0 : x === 10) ? -0.12 : x % 2 ? -0.03 : 0.02) },
  { id: "xadrez", nome: "Xadrez", preco: 150, pinta: (x, y) => ((x < 10) === (y < 10) ? 0.05 : -0.24) },
  { id: "tacos", nome: "Tacos", preco: 180, cor: "#c98e64", pinta: (x, y) => { const deitado = (x < 10) === (y < 10), a = deitado ? y : x; return a % 5 === 0 ? -0.2 : Math.floor(a / 5) % 2 ? -0.05 : 0.03; } },
  { id: "marmore", nome: "Mármore", preco: 320, cor: "#eef0f4", pinta: (x, y) => (x === 0 || y === 0 ? -0.18 : (x + y * 2 + (y % 7 > 3 ? 1 : 0)) % 17 === 0 ? -0.1 : gMarmore(x, y) > 0.9 ? -0.04 : 0) },
  { id: "tijolinho", nome: "Tijolinho", preco: 180, cor: "#c47a5e", pinta: (x, y) => (y % 5 === 0 || (x + (Math.floor(y / 5) % 2) * 5) % 10 === 0 ? 0.3 : (x + y) % 7 === 0 ? -0.08 : 0) },
  { id: "azulejo", nome: "Ladrilho", preco: 240, cor: "#f3efe6", pinta: (x, y) => { const a = Math.abs((x % 10) - 4.5) + Math.abs((y % 10) - 4.5); return x % 10 === 0 || y % 10 === 0 ? -0.14 : a < 2 ? "#e08a4a" : a > 3 && a < 5 ? "#3f7fb5" : 0.05; } },
  { id: "carpete", nome: "Carpete", preco: 160, cor: "#b9a3d6", pinta: (x, y) => (gCarpete(x, y) - 0.5) * 0.16 },
  { id: "grama", nome: "Grama", preco: 260, cor: "#8fc46a", pinta: carimbos((x, y) => (gGrama(x, y) > 0.8 ? -0.16 : gGrama(x, y) > 0.55 ? 0.09 : 0), [{ em: [[3, 4]], d: FLOR, c: { x: "#ffffff", o: "#ffd34f" } }, { em: [[13, 13]], d: FLOR, c: { x: "#ffc0d6", o: "#ffd34f" } }]) },
  { id: "areia", nome: "Areia da praia", preco: 240, cor: "#f0dba6", pinta: (x, y) => ((y + Math.round(Math.sin((x / LADO) * Math.PI * 2) * 1.5) + LADO) % 10 === 0 ? -0.09 : gAreia(x, y) > 0.92 ? -0.14 : gAreia(x, y) < 0.08 ? 0.3 : 0) },
  { id: "agua", nome: "Lago", preco: 380, cor: "#6cc4e8", pinta: (x, y) => ((y + Math.round(Math.sin((x / LADO) * Math.PI * 2) * 1.6) + LADO) % 7 === 0 ? 0.4 : (x * 3 + y * 7) % 41 === 0 ? 0.65 : 0) },
  { id: "estrelas", nome: "Noite estrelada", preco: 300, cor: "#2b2f63", pinta: carimbos((x, y) => ((x * 7 + y * 13) % 67 === 0 ? 0.5 : 0), [{ em: [[2, 3], [12, 12]], d: ESTRELA, c: { x: "#ffd34f" } }]) },
  { id: "nuvens", nome: "Nas nuvens", preco: 340, cor: "#a9d8f4", pinta: carimbos(0, [{ em: [[1, 3], [11, 13]], d: NUVEM, c: { x: "#ffffff" } }]) },
  { id: "pixel", nome: "Pista neon", preco: 360, cor: "#3a2f63", pinta: (x, y) => (x % 10 === 0 || y % 10 === 0 ? ((x < 10) === (y < 10) ? "#ff6fae" : "#4fd8f0") : (x < 10) === (y < 10) ? 0 : 0.08) },
  { id: "neve", nome: "Neve fofa", preco: 280, epoca: "natal", cor: "#eef5fc", pinta: (x, y) => (gNeve(x, y) > 0.86 ? -0.08 : gNeve(x, y) < 0.06 ? "#bfe0f7" : 0.1) },
  { id: "confete", nome: "Chão de confete", preco: 220, epoca: "carnaval", cor: "#f6efe1", pinta: (x, y) => { const k = (x * 11 + y * 17) % 53; return k < 4 ? ["#e2454b", "#ffc93c", "#4fb3e8", "#7ac74f"][k] : 0; } },
  { id: "petalas", nome: "Chão de pétalas", preco: 280, epoca: "sakura", cor: "#a9d48a", pinta: carimbos((x, y) => (gGrama(x, y) > 0.75 ? -0.1 : 0), [{ em: [[2, 2], [9, 6], [15, 3], [5, 13], [13, 15], [17, 11]], d: PETALA, c: { x: "#ffc0d6" } }]) },
  { id: "folhas", nome: "Chão de outono", preco: 260, epoca: "halloween", cor: "#a8744a", pinta: carimbos((x, y) => (gGrama(x, y) > 0.7 ? -0.1 : 0), [{ em: [[2, 3], [14, 12]], d: CORACAO, c: { x: "#e8842e" } }, { em: [[10, 5], [5, 14]], d: PETALA, c: { x: "#e2b03c" } }]) },
] as const satisfies readonly EstiloDoQuarto[];

export const PAPEIS = [
  { id: "liso", nome: "Liso", preco: 0 },
  { id: "listras", nome: "Listras", preco: 150, pinta: (x) => (x % 10 < 5 ? 0.18 : -0.04) },
  { id: "bolinhas", nome: "Bolinhas", preco: 150, pinta: carimbos(0, [{ em: [[2, 2], [12, 12]], d: [".xx.", "xxxx", "xxxx", ".xx."], c: { x: 0.5 } }]) },
  { id: "xadrez", nome: "Xadrez", preco: 170, pinta: (x, y) => (x % 10 < 5 ? 0.14 : 0) + (y % 10 < 5 ? 0.14 : 0) - 0.08 },
  { id: "coracoes", nome: "Corações", preco: 200, cor: "#fbe3ea", pinta: carimbos(0, [{ em: [[3, 3], [13, 13]], d: [".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."], c: { x: "#f28aa8" } }]) },
  { id: "estrelas", nome: "Estrelinhas", preco: 200, cor: "#fff3c4", pinta: carimbos(0, [{ em: [[2, 3], [12, 13]], d: ESTRELA, c: { x: "#f2b632" } }]) },
  { id: "floral", nome: "Floral", preco: 220, cor: "#e0f2e9", pinta: carimbos(0, [{ em: [[2, 2], [12, 12]], d: [".xx.", "xoox", "xoox", ".xx.", "..v.", ".vv."], c: { x: "#f28aa8", o: "#ffd34f", v: "#6fa86a" } }]) },
  { id: "tijolos", nome: "Tijolos", preco: 220, cor: "#c47a5e", pinta: (x, y) => (y % 5 === 4 || (x + (Math.floor(y / 5) % 2) * 5) % 10 === 0 ? 0.35 : (x * 3 + y * 5) % 13 === 0 ? -0.1 : 0) },
  { id: "madeira", nome: "Ripas de madeira", preco: 240, cor: "#c98e64", pinta: (x) => (x % 5 === 0 ? -0.35 : x % 5 === 1 ? 0.12 : 0) },
  { id: "nuvens", nome: "Céu com nuvens", preco: 260, cor: "#a9d8f4", pinta: carimbos(0, [{ em: [[1, 3], [11, 13]], d: NUVEM, c: { x: "#ffffff" } }]) },
  { id: "ondas", nome: "Ondas japonesas", preco: 300, cor: "#3f6fa8", pinta: (x, y) => (["...oooo...", ".oo....oo.", "o..oooo..o", "o.o....o.o", "o.o.oo.o.o"][y % 5][(x + (Math.floor(y / 5) % 2) * 5) % 10] === "o" ? "#e8f1f8" : 0) },
  { id: "geometrico", nome: "Triângulos", preco: 240, pinta: (x, y) => { const a = x % 10, b = y % 10; return a + b < 10 ? (a > b ? 0.22 : 0.08) : a > b ? -0.06 : -0.16; } },
  { id: "manga", nome: "Página de mangá", preco: 320, cor: "#f7f5f0", pinta: (x, y) => (x === 0 || y === 0 || (y === 11 && x > 0) || (y < 11 ? x === 12 : x === 7) ? "#2a2230" : y < 11 && x > 12 && (x + y) % 3 === 0 ? -0.35 : y > 11 && x < 7 && (x + y) % 2 === 0 ? -0.22 : y > 11 && x > 7 && (x * 2 + y) % 6 === 0 ? -0.5 : 0) },
  { id: "noite", nome: "Céu estrelado", preco: 340, cor: "#2b2f63", pinta: carimbos((x, y) => ((x * 7 + y * 13) % 59 === 0 ? 0.6 : 0), [{ em: [[3, 4]], d: [".x.", "xxx", ".x."], c: { x: "#ffe9a0" } }, { em: [[13, 11]], d: [".xx", "xx.", "xx.", ".xx"], c: { x: "#ffd34f" } }]) },
  { id: "neon", nome: "Cidade neon", preco: 380, cor: "#2a2147", pinta: (x, y) => { const h = [8, 8, 8, 8, 12, 12, 12, 5, 5, 5, 5, 5, 15, 15, 15, 10, 10, 10, 10, 10][x]; return LADO - y > h ? 0 : LADO - y === h ? "#ff6fae" : x % 2 && y % 3 === 0 ? "#4fd8f0" : -0.35; } },
  { id: "flocos", nome: "Flocos de neve", preco: 260, epoca: "natal", cor: "#3f6fa8", pinta: carimbos(0, [{ em: [[2, 2], [12, 12]], d: FLOCO, c: { x: "#ffffff" } }, { em: [[14, 4], [4, 14]], d: ["x"], c: { x: "#dff0fb" } }]) },
  { id: "natalino", nome: "Pinheirinhos", preco: 260, epoca: "natal", cor: "#c2352b", pinta: carimbos(0, [{ em: [[2, 2], [12, 12]], d: ["..y..", "..x..", ".xxx.", ".xxx.", "xxxxx", "..m.."], c: { x: "#2e8b57", y: "#ffd34f", m: "#6b4226" } }]) },
  { id: "fogos", nome: "Noite de fogos", preco: 280, epoca: "ano-novo", cor: "#1f2350", pinta: carimbos(0, [{ em: [[2, 2]], d: ["x..x..x", ".x.x.x.", "..xxx..", "xxxoxxx", "..xxx..", ".x.x.x.", "x..x..x"], c: { x: "#ffc93c", o: "#ffffff" } }, { em: [[12, 12]], d: ["x.x.x", ".xxx.", "xxoxx", ".xxx.", "x.x.x"], c: { x: "#ff6fae", o: "#ffffff" } }]) },
  { id: "mascaras", nome: "Serpentina", preco: 220, epoca: "carnaval", cor: "#7a4fc4", pinta: (x, y) => { const s = Math.round(Math.sin((y / LADO) * Math.PI * 2) * 2); return (x + s + LADO) % 20 === 4 ? "#ffc93c" : (x - s + LADO) % 20 === 14 ? "#4fd8a0" : (x * 11 + y * 17) % 71 === 0 ? "#ff8fb5" : 0; } },
  { id: "sakura", nome: "Flores de cerejeira", preco: 280, epoca: "sakura", cor: "#fde6ee", pinta: carimbos(0, [{ em: [[2, 2], [12, 12]], d: [".x.x.", "xxxxx", ".xox.", "xxxxx", ".x.x."], c: { x: "#f28fb0", o: "#ffd34f" } }, { em: [[13, 4], [4, 14]], d: PETALA, c: { x: "#f7b3cb" } }]) },
  { id: "ovinhos", nome: "Ovinhos", preco: 220, epoca: "pascoa", cor: "#e6f4ff", pinta: carimbos(0, [{ em: [[2, 2]], d: [".xx.", "xxxx", "oooo", "xxxx", ".xx."], c: { x: "#f28aa8", o: "#ffffff" } }, { em: [[12, 11]], d: [".xx.", "xxxx", "oooo", "xxxx", ".xx."], c: { x: "#7ac7a0", o: "#ffd34f" } }]) },
  { id: "bandeirinhas", nome: "Arraial", preco: 240, epoca: "junina", cor: "#f6e3b8", pinta: (x, y) => { const f = y % 10, c = ["#e2454b", "#ffc93c", "#4fb3e8", "#7ac74f"][Math.floor(x / 5)], a = x % 5; return f === 1 ? "#8a5a35" : f > 1 && f < 6 && a > 0 ? c : f === 6 && (a === 1 || a === 4) ? c : 0; } },
  { id: "tanabata", nome: "Via láctea", preco: 280, epoca: "tanabata", cor: "#232a5c", pinta: (x, y) => { const d = Math.abs(((x - y + 2 * LADO) % LADO) - 10); return (x * 7 + y * 11) % 23 === 0 ? (d < 4 ? "#ffffff" : 0.45) : d < 4 ? 0.22 : 0; } },
  { id: "aboboras", nome: "Abóboras", preco: 260, epoca: "halloween", cor: "#2f2447", pinta: carimbos(0, [{ em: [[2, 3], [12, 13]], d: ["...v..", ".xxxx.", "xoxxox", "xxxxxx", "xoooox", ".xxxx."], c: { x: "#f0862e", o: "#2a1a10", v: "#6fa86a" } }]) },
] as const satisfies readonly EstiloDoQuarto[];

export const CLIMAS = [
  { id: "nenhum", nome: "Nenhum", preco: 0, cor: "#e8e2d4" },
  { id: "petalas", nome: "Pétalas", preco: 380, cor: "#f7b3cb" },
  { id: "neve", nome: "Neve", preco: 380, cor: "#dcefff" },
  { id: "vagalumes", nome: "Vaga-lumes", preco: 420, cor: "#d8f06a" },
  { id: "bolhas", nome: "Bolhas de sabão", preco: 320, cor: "#a9e0f4" },
  { id: "folhas", nome: "Folhas secas", preco: 340, cor: "#e08a3c" },
  { id: "confetes", nome: "Confetes", preco: 360, cor: "#ff8fb5" },
  { id: "estrelas", nome: "Chuva de estrelas", preco: 480, cor: "#ffd34f" },
] as const satisfies readonly EstiloDoQuarto[];

/** Quartos acima de 12 são comprados; os de 8, 10 e 12 continuam grátis. */
export const TAMANHOS = [
  { lado: 8, nome: "Pequeno", preco: 0 },
  { lado: 10, nome: "Médio", preco: 0 },
  { lado: 12, nome: "Grande", preco: 0 },
  { lado: 14, nome: "Enorme", preco: 800 },
  { lado: 16, nome: "Gigante", preco: 1800 },
] as const;

export type PisoId = (typeof PISOS)[number]["id"];
export type PapelId = (typeof PAPEIS)[number]["id"];
export type ClimaId = (typeof CLIMAS)[number]["id"];
export const ID_PISOS = PISOS.map((p) => p.id) as [PisoId, ...PisoId[]];
export const ID_PAPEIS = PAPEIS.map((p) => p.id) as [PapelId, ...PapelId[]];
export const ID_CLIMAS = CLIMAS.map((p) => p.id) as [ClimaId, ...ClimaId[]];

export type TipoEstilo = "piso" | "papel" | "clima";
export const LISTAS: Record<TipoEstilo, readonly EstiloDoQuarto[]> = { piso: PISOS, papel: PAPEIS, clima: CLIMAS };
export type ProdutoEstilo = { codigo: string; nome: string; preco: number; epoca?: EpocaId };

/** "piso:tatami", "papel:listras", "clima:neve" ou "tamanho:14" → o que é e quanto custa; null se não existe. */
export function produtoEstilo(codigo: string): ProdutoEstilo | null {
  const [tipo, id] = codigo.split(":");
  if (tipo === "tamanho") {
    const t = TAMANHOS.find((x) => String(x.lado) === id);
    return t ? { codigo, nome: `Quarto ${t.nome.toLowerCase()}`, preco: t.preco } : null;
  }
  const e = tipo === "piso" || tipo === "papel" || tipo === "clima" ? LISTAS[tipo].find((x) => x.id === id) : undefined;
  return e ? { codigo, nome: e.nome, preco: e.preco, epoca: e.epoca } : null;
}

/** Códigos pagos que um quarto usa. */
export function codigosUsados(estilo: { piso?: string; papel?: string; clima?: string }, lado: number): string[] {
  const l = [...(["piso", "papel", "clima"] as const).flatMap((t) => (estilo[t] ? [`${t}:${estilo[t]}`] : [])), `tamanho:${lado}`];
  return l.filter((c) => (produtoEstilo(c)?.preco ?? 0) > 0);
}

/** Mistura a cor com branco (k > 0) ou preto (k < 0). */
export function clarear(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), alvo = k > 0 ? 255 : 0, f = Math.min(1, Math.abs(k));
  return `#${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * (1 - f) + alvo * f).toString(16).padStart(2, "0")).join("")}`;
}

/** Pinta o quadro num canvas de LADO × LADO. */
export function pintarEstilo(x: CanvasRenderingContext2D, e: EstiloDoQuarto, cor: string) {
  for (let j = 0; j < LADO; j++)
    for (let i = 0; i < LADO; i++) {
      const p = e.pinta?.(i, j) ?? 0;
      x.fillStyle = typeof p === "string" ? p : p ? clarear(cor, p) : cor;
      x.fillRect(i, j, 1, 1);
    }
}
