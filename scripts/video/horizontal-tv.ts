// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts)
// Estilo "programa de TV" do vídeo horizontal (docs/video-formato-tv.md): linha do tempo (sting, gancho, desfile de todos os
// jogos, cartão-título, blocos com trailer em tela cheia, fechamento, tela final) e áudio (o som do trailer fica baixo sob a voz e
// sobe quando o locutor se cala, sem música de fundo). Funções puras: não rodam nada, não leem disco.
import { cartoesDisponiveis, type FatosVideo, type TipoCartao } from "../../app/video/cartoes";
import { indiceDoAlvo, type BlocoLongo, type RoteiroLongo, type TipoCartaoLongo } from "../../app/video/longo/roteiro-longo";
import { FPS_H, s3, type Parte, type PlanoLongo, type VisualPlano, type VozPlano } from "./horizontal";

export const TV = {
  stingS: 1.0,
  /** Instante (no vídeo) em que a voz do gancho começa: dentro do sting. */
  vozNoStingS: 0.6,
  ganchoSobraS: 1.5,
  desfileSobraS: 0.8,
  desfileMinS: 1.2,
  /** A troca de jogo acontece um pouco antes de a voz dizer o nome. */
  desfileAntecipaS: 0.2,
  tituloS: 3.5,
  /** Tela dividida (trailer à esquerda, cartão de informação à direita) enquanto o locutor fala: janela de 2,5 a 5,5 s, 1 por bloco. */
  divididoMinS: 2.5,
  divididoMaxS: 5.5,
  abreS: 2,
  abreDestaqueS: 3,
  fechaS: 5,
  fechaDestaqueS: 9,
  pausaFraseS: 0.35,
  pausaCurtaS: 2,
  pausaLongaS: 4.5,
  /** Pula logos e classificação indicativa do começo do trailer. */
  pularInicioS: 4,
  /** A faixa do nome entra depois do cartão do número (1,6 s). */
  faixaIni: 1.7,
  faixaS: 4,
  fechamentoClipeS: 3,
  /** O locutor fala quase até o fim do fechamento (trailer baixo até a tela final). */
  fechamentoSobraS: 0.3,
  telaFinalS: 12,
  /** Pausas do locutor mais próximas que isso não deixam o trailer subir (não "bombeia" entre frases). */
  juntarS: 1.3,
  /** Rampas do ganho do trailer: desce antes de a voz entrar e sobe depois de ela sair. */
  descidaIniS: 0.55,
  descidaFimS: 0.05,
  subidaIniS: 0.1,
  subidaFimS: 0.7,
  /** Nível (LUFS) do som do trailer quando está "cheio"; o ganho de cada trailer é medido contra ele. */
  cheioLufs: -18,
  /** Trailer com menos que isso (LUFS), ou sem faixa de áudio, vira trilha sintetizada (plano B). */
  mudoLufs: -45,
  planoBLufs: -24,
  /** "baixo": trailer com diálogo que briga com o locutor, 6 dB abaixo do normal. */
  somBaixoDb: -6,
  /** Legenda queimada: letra menor que a do clássico (72) e base em y 840, acima da faixa do nome (872) e dos selos (846). */
  legenda: { tamanho: 60, margemV: 240 },
  geo: {
    faixa: { x: 64, y: 872, icone: 112, barraX: 176, barraY: 884, barraAltura: 88, nome: 56, nomeLongo: 46, nomeMax: 40, larguraMax: 1100, creditoY: 982 },
    selos: { direita: 1856, dataY: 846, dataAltura: 88, chipsY: 944, chipAltura: 56, maxChips: 5 },
    margemBaixoY: 1000,
  },
};

export interface DuracoesVozTV {
  gancho: number;
  desfile: number;
  /** Instante (s, relativo ao início da fala do desfile) em que cada jogo é citado; −1 = não achou. Um por bloco. */
  nomesDesfile: number[];
  blocos: { gancho: number; cenas: number[] }[];
  /** Resumo + pergunta + "comenta aqui" + despedida, numa fala só. */
  fechamento: number;
}

export interface TrailerInfo {
  /** Duração do trailer (s); 0 = o bloco não tem trailer. */
  dur: number;
  /** Pontos de corte de cena (s), do mais cedo ao mais tarde. */
  pts: number[];
  temAudio: boolean;
  lufs: number | null;
  /** Trechos de tela preta do trailer ([início, fim] em s): o corte não começa neles e o fim do trecho útil os evita. */
  pretos?: [number, number][];
}

export interface OpcoesTV {
  fracaoVozMin: number;
  pausaMaxS: number;
  /** Liga a tela dividida com cartão (padrão: ligada). */
  dividido?: boolean;
  /**
   * Montagem dinâmica (docs/plano-reivindicacoes.md, parte 2): cortes curtos do trailer em pontos sorteados (nunca um trecho
   * longo seguido), ficha técnica em tela cheia e na tela dividida, e a lista de itens no fechamento e na tela final.
   * Padrão: desligada (o comportamento antigo, usado pelos testes antigos).
   */
  dinamico?: boolean;
  /** Semente do sorteio (o mesmo vídeo sorteia sempre igual: a versão corrigida tem a mesma linha do tempo). */
  semente?: number;
}

/** Cartões que o automático escolhe, em ordem de preferência (o de plataformas não: os selos já mostram). */
const ORDEM_CARTAO: TipoCartaoLongo[] = ["nota", "preco", "lancamento", "status", "citacao", "requisitos"];

/** Cartão que o bloco consegue mostrar (tem os dados). */
export function cartaoAutomatico(b: Pick<BlocoLongo, "fatos" | "ficha">): TipoCartaoLongo | null {
  if (b.ficha) return "ficha";
  const f = b.fatos ?? {};
  const disp = new Set<string>(cartoesDisponiveis(f as FatosVideo));
  if (f.status) disp.add("status");
  if (f.citacao) disp.add("citacao");
  return ORDEM_CARTAO.find((t) => disp.has(t)) ?? null;
}

/** Cena (índice) e cartão da tela dividida do bloco: a pedida pelo roteiro (`visual: "dividido"` + `cartao`) ou, sem pedido, a 2ª cena com o cartão automático. Nunca a última (nela entram os selos). */
export function divididoDoBloco(b: BlocoLongo): { cena: number; cartao: TipoCartaoLongo } | null {
  const ate = b.cenas.length - 1;
  const k = b.cenas.findIndex((c, i) => i < ate && c.visual === "dividido" && c.cartao);
  if (k >= 0) return { cena: k, cartao: b.cenas[k].cartao! };
  const auto = cartaoAutomatico(b);
  if (!auto || ate < 1) return null;
  return { cena: Math.min(1, ate - 1), cartao: auto };
}

/** Troca, dentro das janelas, os pedaços de trailer por "dividido" (mesmo trailer e mesmo `ss`, só mudam a tela e o painel). */
export function aplicarDivididos(visuais: VisualPlano[], janelas: { a: number; b: number; cartao: number }[]): VisualPlano[] {
  let atual = visuais;
  for (const j of janelas) {
    const out: VisualPlano[] = [];
    for (const v of atual) {
      const fim = v.ini + v.dur;
      if (v.tipo !== "trailer" || fim <= j.a + 1e-6 || v.ini >= j.b - 1e-6) {
        out.push(v);
        continue;
      }
      const a = Math.max(v.ini, j.a);
      const b = Math.min(fim, j.b);
      if (a - v.ini > 1e-6) out.push({ ...v, dur: a - v.ini });
      out.push({ ...v, tipo: "dividido", ini: a, dur: b - a, ss: (v.ss ?? 0) + (a - v.ini), cartao: j.cartao });
      if (fim - b > 1e-6) out.push({ ...v, ini: b, dur: fim - b, ss: (v.ss ?? 0) + (b - v.ini) });
    }
    atual = out;
  }
  return atual;
}

const quadro = (s: number) => Math.round(s * FPS_H) / FPS_H;

/** Trailer sem som aproveitável: o áudio do bloco vira a trilha sintetizada (plano B). */
export const trailerMudo = (t: TrailerInfo) => !t.temAudio || (t.lufs !== null && t.lufs < TV.mudoLufs);

/** Detecta telas pretas (a 5 quadros por segundo, pequeno: rápido). Resposta no stderr. */
export const comandoPretos = (arquivo: string): string[] => ["-hide_banner", "-nostats", "-i", arquivo, "-an", "-vf", "fps=5,scale=320:-1,blackdetect=d=0.2:pix_th=0.12", "-f", "null", "-"];

/** Lê `black_start`/`black_end` do blackdetect. Preto que vai até o fim do arquivo termina em `dur`. */
export function lerPretos(stderr: string, dur: number): [number, number][] {
  const out: [number, number][] = [];
  for (const m of stderr.matchAll(/black_start:([\d.]+)(?:\s+black_end:([\d.]+))?/g)) out.push([Number(m[1]), m[2] ? Number(m[2]) : dur]);
  return out;
}

/** Fim do trecho aproveitável do trailer: antes do cartão final preto (últimos ~8 s), se houver; senão o fim do arquivo. */
export function fimUtil(t: TrailerInfo): number {
  const fim = t.dur - 0.3;
  const ult = [...(t.pretos ?? [])].reverse().find((p) => p[0] > t.dur * 0.5 && p[1] >= t.dur - 1.5 && p[0] >= t.dur - 8);
  return ult ? Math.max(ult[0] - 0.2, Math.min(fim, t.dur * 0.5)) : fim;
}

/** Empurra o ponto de partida para depois de qualquer tela preta que ocupe os primeiros `janela` segundos do corte. */
export function evitarPreto(t: TrailerInfo, ss: number, janela = 1.5): number {
  let x = ss;
  for (const [a, b] of t.pretos ?? []) if (x < b && x + janela > a) x = b + 0.05;
  return x;
}

/** Primeiro ponto de corte a partir de `de` segundos (ou `de`, se não houver ponto depois). */
function pontoDepois(t: TrailerInfo, de: number): number {
  return t.pts.find((p) => p >= de) ?? de;
}

/**
 * Cortes contínuos que cobrem `dur` segundos do trailer a partir de `ss0`. Se o trailer acaba antes, recomeça num ponto de
 * corte depois do começo (corte seco). Sem trailer, lista vazia (o chamador usa imagens).
 */
export function cortesContinuos(t: TrailerInfo, dur: number, ss0: number): { ss: number; dur: number }[] {
  if (t.dur <= 0 || dur <= 0) return [];
  const fim = fimUtil(t);
  const out: { ss: number; dur: number }[] = [];
  let resta = dur;
  let ss = evitarPreto(t, Math.max(0, Math.min(ss0, fim - Math.min(dur, fim - 0.5))));
  for (let i = 0; i < 8 && resta > 0.001; i++) {
    const disp = Math.max(0, fim - ss);
    if (disp >= resta) {
      out.push({ ss, dur: resta });
      resta = 0;
    } else {
      if (disp > 0.4) {
        out.push({ ss, dur: disp });
        resta -= disp;
      }
      ss = evitarPreto(t, Math.min(pontoDepois(t, TV.pularInicioS), Math.max(0, fim - 1)));
      if (i >= 1 && out.length && Math.abs(out[out.length - 1].ss - ss) < 0.01) ss = Math.max(0, ss - 1.5);
    }
  }
  if (resta > 0.001 && out.length) out[out.length - 1].dur += resta;
  return out;
}

/** Trechos do trailer já usados no vídeo ([início, fim] em s do arquivo), para não repetir cena. */
type Usados = [number, number][];

/** Partes do trailer ainda não usadas, dentro do trecho aproveitável (depois do começo, antes do cartão final), do maior para o menor. */
export function trechosLivres(t: TrailerInfo, usados: Usados): [number, number][] {
  if (t.dur <= 0) return [];
  let livres: [number, number][] = [[Math.min(TV.pularInicioS, t.dur * 0.3), fimUtil(t)]];
  for (const [a, b] of usados) {
    livres = livres.flatMap(([x, y]) => (b <= x || a >= y ? [[x, y] as [number, number]] : [[x, Math.max(x, a)] as [number, number], [Math.min(y, b), y] as [number, number]])).filter(([x, y]) => y - x > 0.05);
  }
  return livres.sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
}

/** Ponto de partida de um trecho de `len` s que ainda não foi usado, o mais perto de `pref`; sem espaço livre do tamanho, o maior livre (ou `pref`). */
export function ssLivre(t: TrailerInfo, usados: Usados, len: number, pref: number): number {
  const livres = trechosLivres(t, usados);
  const cabem = livres.filter(([a, b]) => b - a >= len);
  const alvo = cabem.length ? cabem.reduce((m, x) => (Math.abs(Math.min(Math.max(pref, x[0]), x[1] - len) - pref) < Math.abs(Math.min(Math.max(pref, m[0]), m[1] - len) - pref) ? x : m)) : livres[0];
  if (!alvo) return Math.max(0, Math.min(pref, t.dur - len - 0.3));
  return evitarPreto(t, Math.min(Math.max(pref, alvo[0]), Math.max(alvo[0], alvo[1] - len)));
}

/** Sorteio repetível (mulberry32): a mesma semente dá a mesma sequência. */
export function sorteio(semente: number): () => number {
  let a = semente >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Duração dos cortes da montagem dinâmica (s). */
export const DINAMICO = { corteMin: 1.6, corteMax: 3.2, fichaS: 3.2, margemCorrecaoS: 0.4 };

/**
 * Cortes curtos (1,6 a 3,2 s) que cobrem `dur` segundos, cada um num ponto sorteado do trailer ainda não usado (de preferência
 * num corte de cena), nunca um trecho longo seguido. Marca em `usados` o que pegou. Sem trailer, lista vazia.
 */
export function cortesDinamicos(t: TrailerInfo, dur: number, rnd: () => number, usados: Usados): { ss: number; dur: number }[] {
  if (t.dur <= 0 || dur <= 0) return [];
  const fim = fimUtil(t);
  const ini = Math.min(TV.pularInicioS, t.dur * 0.3);
  const out: { ss: number; dur: number }[] = [];
  let resta = dur;
  for (let i = 0; i < 80 && resta > 0.001; i++) {
    let len = Math.min(resta, DINAMICO.corteMin + rnd() * (DINAMICO.corteMax - DINAMICO.corteMin));
    if (resta - len < DINAMICO.corteMin * 0.6) len = resta; // a sobra curta vai junto
    const livres = trechosLivres(t, usados).filter(([a, b]) => b - a >= len);
    const cenas = t.pts.filter((p) => p >= ini && p <= fim - len && livres.some(([a, b]) => p >= a && p + len <= b));
    const pref = cenas.length ? cenas[Math.floor(rnd() * cenas.length)] : ini + rnd() * Math.max(0, fim - len - ini);
    const ss = Math.max(0, Math.min(ssLivre(t, usados, len, pref), Math.max(0, t.dur - len - 0.05)));
    out.push({ ss, dur: len });
    usados.push([ss, ss + len]);
    resta -= len;
  }
  return out;
}

/**
 * Troca, dentro da janela [a, b] (relativa à parte), os visuais de trailer, dividido e imagem por `novo` (ficha ou lista),
 * cortando os que atravessam a borda (o pedaço de fora mantém o `ss` certo).
 */
export function substituirJanela(visuais: VisualPlano[], a: number, b: number, novo: (v: VisualPlano) => VisualPlano): VisualPlano[] {
  const out: VisualPlano[] = [];
  for (const v of visuais) {
    const fim = v.ini + v.dur;
    if (!["trailer", "dividido", "imagem"].includes(v.tipo) || fim <= a + 1e-6 || v.ini >= b - 1e-6) {
      out.push(v);
      continue;
    }
    const x = Math.max(v.ini, a);
    const y = Math.min(fim, b);
    if (x - v.ini > 1e-6) out.push({ ...v, dur: x - v.ini });
    const n = novo(v);
    const u = out[out.length - 1];
    // Janelas vizinhas do mesmo quadro viram um visual só (sem flash no meio).
    if (u && u.tipo === n.tipo && u.bloco === n.bloco && u.ordem === n.ordem && Math.abs(u.ini + u.dur - x) < 1e-6) u.dur += y - x;
    else out.push({ ...n, ini: x, dur: y - x });
    if (fim - y > 1e-6) out.push({ ...v, ini: y, dur: fim - y, ...(v.ss !== undefined ? { ss: v.ss + (y - v.ini) } : {}) });
  }
  return out;
}

/** Visuais de um trailer (ou imagens, sem trailer) para `dur` segundos da parte, a partir de `ini`. Com `din`, cortes dinâmicos. */
function visuaisDoBloco(bloco: number, t: TrailerInfo, nImagens: number, ini: number, dur: number, ss0: number, ordemBase = 0, din?: { rnd: () => number; usados: Usados }): VisualPlano[] {
  const cortes = din ? cortesDinamicos(t, dur, din.rnd, din.usados) : cortesContinuos(t, dur, ss0);
  if (cortes.length) {
    let x = ini;
    return cortes.map((c, k) => {
      const v: VisualPlano = { tipo: "trailer", ini: x, dur: c.dur, bloco, ordem: ordemBase + k, ss: c.ss };
      x += c.dur;
      return v;
    });
  }
  // Sem trailer: screenshots com movimento (ou o fundo de grade, se nem imagem houver), até 4,5 s cada.
  const out: VisualPlano[] = [];
  let x = ini;
  for (let k = 0; x < ini + dur - 0.001; k++) {
    const d = Math.min(4.5, ini + dur - x);
    out.push(nImagens ? { tipo: "imagem", ini: x, dur: d, bloco, ordem: k % nImagens } : { tipo: "fundo", ini: x, dur: d, bloco, ordem: 0 });
    x += d;
  }
  // A sobra curta demais vai para o visual anterior.
  if (out.length > 1 && out[out.length - 1].dur < 1) {
    const u = out.pop()!;
    out[out.length - 1].dur += u.dur;
  }
  return out;
}

/** Posições das falas de um bloco e a duração total, para uma combinação de pausas. */
function layoutBloco(b: RoteiroLongo["blocos"][number], db: { gancho: number; cenas: number[] }, p: { abre: number; fecha: number; pausaCurta: number; pausaLonga: number; entre: number }) {
  const vozes: { id: string; ini: number; dur: number }[] = [{ id: "gancho", ini: p.abre, dur: db.gancho }];
  let t = p.abre + db.gancho;
  const iniCenas: number[] = [];
  b.cenas.forEach((c, k) => {
    t += k === 0 ? p.entre : 0;
    iniCenas.push(t);
    vozes.push({ id: `c${k}`, ini: t, dur: db.cenas[k] ?? 0 });
    t += db.cenas[k] ?? 0;
    const ultima = k === b.cenas.length - 1;
    if (!ultima) t += c.pausa === "longa" ? p.pausaLonga : c.pausa === "curta" ? p.pausaCurta : p.entre;
  });
  const fimVoz = t;
  const falado = vozes.reduce((a, v) => a + v.dur, 0);
  return { vozes, iniCenas, fimVoz, dur: fimVoz + p.fecha, falado };
}

/**
 * Linha do tempo completa do estilo TV. `trailers` é um por bloco (na ordem do roteiro). Cada visual de trailer leva o `ss`
 * (ponto de partida no arquivo): o áudio do mesmo trecho usa o mesmo valor, e a imagem e o som ficam em sincronia.
 */
export function planoTV(r: RoteiroLongo, d: DuracoesVozTV, trailers: TrailerInfo[], o: OpcoesTV): PlanoLongo {
  const partes: Parte[] = [];
  let ini = 0;
  const alvo = indiceDoAlvo(r);
  const nImg = (i: number) => r.blocos[i].materiais?.imagens.length ?? 0;
  const tr = (i: number) => trailers[i] ?? { dur: 0, pts: [], temAudio: false, lufs: null };
  const usados: Usados[] = r.blocos.map(() => []);
  const rnd = sorteio(o.semente ?? 1);
  const din = (i: number) => (o.dinamico ? { rnd, usados: usados[i] ?? [] } : undefined);
  const push = (p: Parte) => {
    p.dur = quadro(p.dur);
    partes.push(p);
    ini += p.dur;
    for (const v of p.visuais) if ((v.tipo === "trailer" || v.tipo === "dividido") && v.ss !== undefined) usados[v.bloco]?.push([v.ss, v.ss + v.dur]);
  };

  // 1) Sting: 1 s com a voz do gancho já começando (a voz é desta parte, mas passa para a seguinte).
  push({
    tipo: "sting",
    ini,
    dur: TV.stingS,
    vozes: [{ id: "gancho", texto: r.gancho.fala, ini: TV.vozNoStingS, dur: d.gancho }],
    visuais: [{ tipo: "fundo", ini: 0, dur: TV.stingS, bloco: 0, ordem: 0 }],
    cartoes: [],
  });

  // 2) Gancho: o trailer do destaque (a partir de 45% dele), cortes naturais do próprio trailer.
  {
    const dur = TV.vozNoStingS + d.gancho + TV.ganchoSobraS - TV.stingS;
    const t = tr(alvo);
    push({ tipo: "gancho", ini, dur, vozes: [], visuais: visuaisDoBloco(alvo, t, nImg(alvo), 0, dur, pontoDepois(t, t.dur * 0.45), 0, din(alvo)), cartoes: [] });
  }

  // 3) Desfile: um trecho de cada jogo, na ordem em que a fala os cita.
  {
    const vozIni = 0.2;
    const dur = vozIni + d.desfile + TV.desfileSobraS;
    const n = r.blocos.length;
    const starts: number[] = [0];
    for (let i = 1; i < n; i++) {
      const nome = d.nomesDesfile[i] ?? -1;
      const previsto = nome >= 0 ? vozIni + nome - TV.desfileAntecipaS : (dur * i) / n;
      starts.push(Math.min(Math.max(previsto, starts[i - 1] + TV.desfileMinS), dur - TV.desfileMinS * (n - i)));
    }
    const visuais: VisualPlano[] = [];
    starts.forEach((a, i) => {
      const fim = i + 1 < n ? starts[i + 1] : dur;
      const t = tr(i);
      const meio = t.pts.length ? t.pts[Math.floor(t.pts.length * 0.5)] : t.dur * 0.4;
      const v = visuaisDoBloco(i, t, nImg(i), a, fim - a, meio, 50, din(i))[0];
      // Um trecho só por jogo: se o corte contínuo precisou de mais de um visual, mantém o primeiro com a duração toda.
      if (v) visuais.push({ ...v, dur: fim - a });
    });
    push({ tipo: "desfile", ini, dur, vozes: [{ id: "desfile", texto: r.desfile?.fala ?? "", ini: vozIni, dur: d.desfile }], visuais, cartoes: [] });
  }

  // 4) Cartão-título (sem voz).
  push({ tipo: "vinheta", ini, dur: TV.tituloS, vozes: [], visuais: [{ tipo: "fundo", ini: 0, dur: TV.tituloS, bloco: 0, ordem: 0 }], cartoes: [] });

  // 5) Blocos.
  r.blocos.forEach((b, i) => {
    const db = d.blocos[i];
    const t = tr(i);
    const semTrailer = t.dur <= 0;
    const destaque = i === alvo;
    let p = semTrailer
      ? { abre: 1.7, fecha: 2, pausaCurta: 0.6, pausaLonga: 0.6, entre: 0.35 }
      : { abre: destaque ? TV.abreDestaqueS : TV.abreS, fecha: Math.min(destaque ? TV.fechaDestaqueS : TV.fechaS, o.pausaMaxS), pausaCurta: TV.pausaCurtaS, pausaLonga: TV.pausaLongaS, entre: TV.pausaFraseS };
    let lay = layoutBloco(b, db, p);
    // Teto de trailer: a narração cobre pelo menos `fracaoVozMin` do bloco. Encolhe o fim, depois as pausas, depois a abertura.
    const passos: Partial<typeof p>[] = semTrailer
      ? []
      : [{ fecha: 2.5 }, { pausaLonga: TV.pausaCurtaS }, { pausaCurta: 1, pausaLonga: 1.5 }, { abre: 1.8 }];
    for (const mudanca of passos) {
      if (lay.falado / lay.dur >= o.fracaoVozMin) break;
      p = { ...p, ...Object.fromEntries(Object.entries(mudanca).map(([k, v]) => [k, Math.min(v as number, p[k as keyof typeof p] as number)])) } as typeof p;
      lay = layoutBloco(b, db, p);
    }
    const vozes: VozPlano[] = lay.vozes.map((v) => ({ id: `b${i}-${v.id}`, texto: v.id === "gancho" ? b.gancho : b.cenas[Number(v.id.slice(1))].fala, ini: v.ini, dur: v.dur }));
    const dur = lay.dur;
    // Selos: a partir da última cena (a que diz data e plataformas), no mínimo 4 s, até 0,3 s antes do fim.
    const fimSelos = dur - 0.3;
    const iniSelos = Math.max(p.abre, Math.min(lay.iniCenas[lay.iniCenas.length - 1] ?? p.abre, fimSelos - 4));
    const ss0 = Math.min(pontoDepois(t, TV.pularInicioS), Math.max(0, t.dur - dur - 0.5));
    // Tela dividida: durante uma fala (a cena escolhida), o trailer vai para a esquerda e o cartão de informação para a direita.
    const cartoes: Parte["cartoes"] = [];
    const janelasDiv: { a: number; b: number; cartao: number }[] = [];
    const div = o.dividido === false || semTrailer ? null : divididoDoBloco(b);
    if (div) {
      const a = lay.iniCenas[div.cena];
      const fimCena = a + (db.cenas[div.cena] ?? 0);
      const bb = Math.min(fimCena, a + TV.divididoMaxS);
      if (a !== undefined && bb - a >= TV.divididoMinS) {
        janelasDiv.push({ a, b: bb, cartao: 0 });
        cartoes.push({ tipo: div.cartao, ini: a, dur: bb - a, modo: "painel" });
      }
    }
    // Montagem dinâmica com ficha: o bloco inteiro fica com o vídeo à esquerda (cortes curtos) e a ficha fixa à direita
    // (entra uma vez e fica: não pisca a cada corte). Sem tela dividida avulsa e sem selos (o painel já mostra estreia e onde ver).
    const painel = !!(o.dinamico && b.ficha);
    const visuais = painel
      ? visuaisDoBloco(i, t, nImg(i), 0, dur, Math.max(0, ss0), 0, din(i)).map((v) => ({ ...v, lado: "esquerda" as const }))
      : aplicarDivididos(visuaisDoBloco(i, t, nImg(i), 0, dur, Math.max(0, ss0), 0, din(i)), janelasDiv);
    if (painel) cartoes.length = 0;
    push({
      tipo: "bloco",
      ini,
      dur,
      bloco: i,
      vozes,
      visuais,
      cartoes,
      janelas: painel
        ? { faixa: [TV.faixaIni, Math.min(TV.faixaS + TV.faixaIni, dur - 0.5)], painel: [0, dur] }
        : { faixa: [TV.faixaIni, Math.min(TV.faixaS + TV.faixaIni, dur - 0.5)], selos: fimSelos - iniSelos >= 2 ? [iniSelos, fimSelos] : undefined },
    });
  });

  // 6) Fechamento: um trecho de cada jogo (nenhum mais de uma vez), de partes do trailer que ainda não apareceram.
  {
    const dur = 0.3 + d.fechamento + TV.fechamentoSobraS;
    const visuais: VisualPlano[] = [];
    const com = r.blocos.map((_, i) => i).filter((i) => tr(i).dur > 0);
    if (o.dinamico) {
      // A lista de todos os itens, acendendo um de cada vez enquanto o locutor recapitula.
      const n = r.blocos.length;
      const len = dur / Math.max(1, n);
      for (let k = 0; k < n; k++) visuais.push({ tipo: "lista", ini: k * len, dur: len, bloco: k, ordem: k });
    } else if (!com.length) visuais.push({ tipo: "fundo", ini: 0, dur, bloco: 0, ordem: 0 });
    else {
      const n = Math.max(1, Math.min(com.length, Math.round(dur / TV.fechamentoClipeS)));
      const escolhidos = Array.from({ length: n }, (_, k) => com[Math.floor((k * com.length) / n)]);
      const len = dur / n;
      escolhidos.forEach((i, k) => {
        const t = tr(i);
        const ss = ssLivre(t, usados[i], len, t.dur * 0.6);
        usados[i].push([ss, ss + len]);
        visuais.push({ tipo: "trailer", ini: k * len, dur: len, bloco: i, ordem: 200 + k, ss });
      });
    }
    push({ tipo: "fechamento", ini, dur, vozes: [{ id: "fechamento", texto: "", ini: 0.3, dur: d.fechamento }], visuais, cartoes: [] });
  }

  // 7) Tela final: o trailer com mais trecho ainda não usado (a partir de 30% dele), sob a tela final transparente.
  {
    const com = r.blocos.map((_, i) => i).filter((i) => tr(i).dur > 0);
    const melhor = com.length ? com.reduce((m, i) => ((trechosLivres(tr(i), usados[i])[0]?.[1] ?? 0) - (trechosLivres(tr(i), usados[i])[0]?.[0] ?? 0) > (trechosLivres(tr(m), usados[m])[0]?.[1] ?? 0) - (trechosLivres(tr(m), usados[m])[0]?.[0] ?? 0) ? i : m), com[0]) : 0;
    const t = tr(melhor);
    const ss = t.dur > 0 ? ssLivre(t, usados[melhor], TV.telaFinalS, t.dur * 0.3) : 0;
    push({ tipo: "telaFinal", ini, dur: TV.telaFinalS, vozes: [], visuais: o.dinamico ? [{ tipo: "lista", ini: 0, dur: TV.telaFinalS, bloco: 0, ordem: -1 }] : visuaisDoBloco(melhor, t, nImg(melhor), 0, TV.telaFinalS, ss, 300), cartoes: [] });
  }

  return { partes, total: Math.round(ini * 1000) / 1000 };
}

/** Trecho com problema de direitos autorais (tempos do vídeo, em s): "video" = a imagem; "audio" = o som. */
export interface CorrecaoTrecho {
  ini: number;
  fim: number;
  tipo: "video" | "audio";
}

/** Junta intervalos que se tocam ou se cruzam. */
export function juntarIntervalos(l: [number, number][]): [number, number][] {
  const ord = l.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const out: [number, number][] = [];
  for (const [a, b] of ord) {
    const u = out[out.length - 1];
    if (u && a <= u[1] + 1e-6) u[1] = Math.max(u[1], b);
    else out.push([a, b]);
  }
  return out;
}

/**
 * Correção dos trechos reivindicados, sem mudar a linha do tempo (os tempos do YouTube continuam valendo na versão nova):
 * - imagem: nos trechos (com 0,4 s de folga), trailer, tela dividida e imagem viram a ficha técnica do item (no bloco dele, se
 *   houver ficha) ou a lista de todos os itens, com o item daquele trailer aceso;
 * - som (e também a imagem, que leva o som junto): devolve os intervalos em que o som do trailer sai e entra a trilha.
 */
/** Material do dono para os trechos com problema, por bloco: um vídeo substituto (analisado) e quantas imagens há. */
export interface MaterialCorrecao {
  video?: TrailerInfo;
  /** Imagens disponíveis para o bloco (as enviadas pelo dono ou, sem elas, as do catálogo). */
  fotos: number;
}

/** Visuais que cobrem uma janela com o material do item: cortes do vídeo substituto ou as imagens, em rodízio de ~3 s. */
function visuaisDeMaterial(bloco: number, m: MaterialCorrecao | undefined, dur: number, rnd: () => number, usados: [number, number][], lado?: "esquerda"): VisualPlano[] | null {
  const out: VisualPlano[] = [];
  if (m?.video && m.video.dur > 0) {
    let x = 0;
    for (const c of cortesDinamicos(m.video, dur, rnd, usados)) {
      out.push({ tipo: "substituto", ini: x, dur: c.dur, bloco, ordem: 0, ss: c.ss, ...(lado ? { lado } : {}) });
      x += c.dur;
    }
    return out;
  }
  if (m && m.fotos > 0) {
    const n = Math.max(1, Math.round(dur / 3));
    const len = dur / n;
    for (let k = 0; k < n; k++) out.push({ tipo: "foto", ini: k * len, dur: len, bloco, ordem: Math.floor(rnd() * 1000 + k) % m.fotos, ...(lado ? { lado } : {}) });
    return out;
  }
  return null;
}

export function corrigirPlanoTV(plano: PlanoLongo, r: RoteiroLongo, correcoes: CorrecaoTrecho[], materiais: (MaterialCorrecao | undefined)[] = [], semente = 1): { plano: PlanoLongo; semSomTrailer: [number, number][] } {
  const m = DINAMICO.margemCorrecaoS;
  const rnd = sorteio(semente + 7919);
  const usados: [number, number][][] = r.blocos.map(() => []);
  const janelas = juntarIntervalos(correcoes.filter((c) => c.tipo === "video").map((c) => [Math.max(0, c.ini - m), Math.min(plano.total, c.fim + m)]));
  const partes = plano.partes.map((p) => {
    let visuais = p.visuais;
    for (const [a, b] of janelas) {
      const x = Math.max(a, p.ini) - p.ini;
      const y = Math.min(b, p.ini + p.dur) - p.ini;
      if (y - x <= 1e-6) continue;
      // Pedaços da janela por item (cada visual trocado sabe de qual item era o trailer).
      const alvo = visuais.filter((v) => ["trailer", "dividido", "imagem"].includes(v.tipo) && v.ini + v.dur > x + 1e-6 && v.ini < y - 1e-6);
      const itens = [...new Set(alvo.map((v) => v.bloco))];
      const novos: VisualPlano[] = [];
      for (const i of itens) {
        const trechos = alvo.filter((v) => v.bloco === i).map((v) => [Math.max(v.ini, x), Math.min(v.ini + v.dur, y)] as [number, number]);
        for (const [c0, c1] of juntarIntervalos(trechos)) {
          const lado = alvo.find((v) => v.bloco === i)?.lado;
          const mat = visuaisDeMaterial(i, materiais[i], c1 - c0, rnd, usados[i], lado);
          if (mat) for (const v of mat) novos.push({ ...v, ini: v.ini + c0 });
          else novos.push(p.tipo === "bloco" && r.blocos[i]?.ficha ? { tipo: "ficha", ini: c0, dur: c1 - c0, bloco: i, ordem: 0 } : { tipo: "lista", ini: c0, dur: c1 - c0, bloco: i, ordem: i });
        }
      }
      // Troca a janela por um marcador e põe os visuais novos no lugar dele.
      visuais = substituirJanela(visuais, x, y, () => ({ tipo: "fundo", ini: 0, dur: 0, bloco: -1, ordem: -999 }))
        .flatMap((v) => (v.ordem === -999 && v.bloco === -1 ? novos.filter((n) => n.ini >= v.ini - 1e-6 && n.ini < v.ini + v.dur - 1e-6) : [v]));
    }
    return { ...p, visuais };
  });
  const som = juntarIntervalos(correcoes.map((c) => [Math.max(0, c.ini - m), Math.min(plano.total, c.fim + m)]));
  return { plano: { ...plano, partes }, semSomTrailer: som };
}

/**
 * Tira dos trechos de áudio (trailer e trilha) os intervalos dados, cortando o que atravessa a borda (o `ss` do pedaço de
 * depois anda junto). Quem chama põe a trilha nesses intervalos.
 */
export function recortarTrechos(trechos: TrechoAudio[], fora: [number, number][]): TrechoAudio[] {
  let atual = trechos;
  for (const [a, b] of fora) {
    const out: TrechoAudio[] = [];
    for (const t of atual) {
      const fim = t.ini + t.dur;
      if (fim <= a + 1e-6 || t.ini >= b - 1e-6) {
        out.push(t);
        continue;
      }
      if (a - t.ini > 0.05) out.push({ ...t, dur: a - t.ini });
      if (fim - b > 0.05) out.push({ ...t, ini: b, dur: fim - b, ss: t.ss + (b - t.ini) });
    }
    atual = out;
  }
  return atual;
}

/** Capítulos do YouTube no estilo TV: "Abertura" (sting, gancho, desfile, título), um por bloco (sem "#N") e "Fechamento". */
export function capitulosTV(r: RoteiroLongo, p: PlanoLongo): { t: number; rotulo: string }[] {
  const brutos: { t: number; rotulo: string }[] = [];
  for (const parte of p.partes) {
    if (parte.tipo === "sting") brutos.push({ t: 0, rotulo: "Abertura" });
    else if (parte.tipo === "bloco") brutos.push({ t: parte.ini, rotulo: r.blocos[parte.bloco!].titulo_curto });
    else if (parte.tipo === "fechamento") brutos.push({ t: parte.ini, rotulo: "Fechamento" });
  }
  const out: { t: number; rotulo: string }[] = [];
  brutos.forEach((c, i) => {
    const fim = brutos[i + 1]?.t ?? p.total;
    if (out.length && fim - c.t < 10) return;
    out.push(c);
  });
  while (out.length > 1 && p.total - out[out.length - 1].t < 10) out.pop();
  return out;
}

/** Porcentagens para o log: trailer na tela e locutor falando. */
export function medidasTV(p: PlanoLongo): { trailerS: number; fracaoTrailer: number; fracaoVoz: number } {
  let trailer = 0;
  for (const x of p.partes) for (const v of x.visuais) trailer += v.tipo === "trailer" ? v.dur : v.tipo === "dividido" ? 0.6 * v.dur : 0;
  const voz = intervalosDeVoz(p, 0).reduce((a, [x, y]) => a + (y - x), 0);
  return { trailerS: trailer, fracaoTrailer: p.total ? trailer / p.total : 0, fracaoVoz: p.total ? voz / p.total : 0 };
}

// ─── Áudio ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Intervalos globais [início, fim] em que o locutor fala; os separados por menos de `juntarS` viram um só. */
export function intervalosDeVoz(p: PlanoLongo, juntarS = TV.juntarS): [number, number][] {
  const lista: [number, number][] = [];
  for (const x of p.partes) {
    for (const v of x.vozes) {
      // Fechamento: o locutor "vai até o fim" da parte: o trailer só sobe depois da troca para a tela final (sem corte de áudio alto).
      const fim = x.tipo === "fechamento" ? x.ini + x.dur : x.ini + v.ini + v.dur;
      lista.push([x.ini + v.ini, fim]);
    }
  }
  lista.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const iv of lista) {
    const ult = out[out.length - 1];
    if (ult && iv[0] - ult[1] < juntarS) ult[1] = Math.max(ult[1], iv[1]);
    else out.push([iv[0], iv[1]]);
  }
  return out;
}

export interface PontoGanho {
  t: number;
  g: number;
}

/** Curva do ganho do trailer (1 = cheio): desce até `baixoDb` antes de cada intervalo de voz e sobe depois, em rampas de ~0,5 s. */
export function envelopeTrailer(intervalos: [number, number][], total: number, baixoDb: number): PontoGanho[] {
  const baixo = Math.pow(10, baixoDb / 20);
  const bruto: PontoGanho[] = [{ t: 0, g: 1 }];
  for (const [a, b] of intervalos) {
    bruto.push({ t: a - TV.descidaIniS, g: 1 }, { t: a - TV.descidaFimS, g: baixo }, { t: b + TV.subidaIniS, g: baixo }, { t: b + TV.subidaFimS, g: 1 });
  }
  bruto.push({ t: total, g: 1 });
  // Dentro de [0, total], crescente, sem dois pontos no mesmo instante.
  const out: PontoGanho[] = [];
  for (const p of bruto) {
    const t = Math.min(Math.max(p.t, 0), total);
    const ult = out[out.length - 1];
    if (ult && t <= ult.t + 1e-6) {
      if (p.g < ult.g) out[out.length - 1] = { t: ult.t, g: p.g };
      continue;
    }
    out.push({ t: Math.round(t * 1000) / 1000, g: Math.round(p.g * 10000) / 10000 });
  }
  return out;
}

/** Fade-out do som no fim do vídeo (tela final): a curva multiplicada por uma rampa que chega a 0 em `total`. */
export function comFadeFinal(pontos: PontoGanho[], total: number, d: number): PontoGanho[] {
  const ini = Math.max(0, total - d);
  const ts = [...new Set([...pontos.map((p) => p.t).filter((t) => t < ini), ini, total])].sort((a, b) => a - b);
  return ts.map((t) => ({ t, g: Math.round(ganhoEm(pontos, Math.min(t, total - 1e-6)) * Math.max(0, Math.min(1, (total - t) / d)) * 10000) / 10000 }));
}

/** Ganho da curva no instante t (interpolação linear; 1 fora dela). */
export function ganhoEm(pontos: PontoGanho[], t: number): number {
  if (!pontos.length || t < pontos[0].t || t >= pontos[pontos.length - 1].t) return t >= (pontos[pontos.length - 1]?.t ?? 0) ? pontos[pontos.length - 1]?.g ?? 1 : 1;
  for (let i = 0; i + 1 < pontos.length; i++) {
    const a = pontos[i];
    const b = pontos[i + 1];
    if (t >= a.t && t < b.t) return a.g + ((b.g - a.g) * (t - a.t)) / (b.t - a.t);
  }
  return 1;
}

/**
 * Expressão do ffmpeg para o ganho no tempo `t`: 1 mais um termo por trecho que não é plano em 1. `volume='…':eval=frame`.
 * É longa (centenas de trechos): vai num arquivo de script do filtro, não na linha de comando (limite de 32 mil caracteres no Windows).
 */
export function expressaoGanho(pontos: PontoGanho[]): string {
  const termos: string[] = [];
  for (let i = 0; i + 1 < pontos.length; i++) {
    const a = pontos[i];
    const b = pontos[i + 1];
    if (a.g === 1 && b.g === 1) continue;
    const reta = a.g === b.g ? s4(a.g - 1) : `${s4(a.g - 1)}+${s4(b.g - a.g)}*(t-${s3(a.t)})/${s3(b.t - a.t)}`;
    termos.push(`gte(t,${s3(a.t)})*lt(t,${s3(b.t)})*(${reta})`);
  }
  return termos.length ? `1+${termos.join("+")}` : "1";
}
const s4 = (n: number) => n.toFixed(4);

export interface TrechoAudio {
  /** Arquivo do trailer (ou da trilha do plano B). */
  arquivo: string;
  ss: number;
  dur: number;
  /** Instante global em que o trecho entra. */
  ini: number;
  /** Ganho fixo em dB (leva o trailer ao nível "cheio"). */
  ganhoDb: number;
  /** Plano B: normaliza o trecho para este nível (LUFS) em vez de aplicar `ganhoDb`. */
  normalizarLufs?: number;
}

/** Ganho (dB) que leva um trailer de `lufs` ao nível cheio do TV, limitado a ±12 dB; `baixo` tira mais 6 dB. */
export function ganhoDoTrailer(lufs: number | null, somTrailer: string | undefined): number {
  const g = Math.max(-12, Math.min(12, TV.cheioLufs - (lufs ?? TV.cheioLufs)));
  return Math.round((g + (somTrailer === "baixo" ? TV.somBaixoDb : 0)) * 10) / 10;
}

/** Trecho de áudio de um corte: mesmo `-ss` antes do `-i` que o corte da imagem (`comandoCorteH`), para ficarem em sincronia. */
export function comandoTrailerGlobal(o: { trechos: TrechoAudio[]; total: number; saida: string }): { args: string[]; script: string } {
  const args = ["-y", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-t", s3(o.total), "-i", "anullsrc=r=44100:cl=stereo"];
  const f: string[] = [];
  o.trechos.forEach((t, i) => {
    args.push("-ss", s3(t.ss), "-t", s3(t.dur), "-i", t.arquivo);
    const ms = Math.max(0, Math.round(t.ini * 1000));
    const nivel = t.normalizarLufs !== undefined ? `loudnorm=I=${t.normalizarLufs}:TP=-4:LRA=7` : `volume=${t.ganhoDb}dB`;
    // 15 ms de fade nas pontas: o corte seco do trailer não estala.
    f.push(`[${i + 1}:a]aresample=44100,aformat=channel_layouts=stereo,${nivel},afade=t=in:d=0.015,afade=t=out:st=${s3(Math.max(0, t.dur - 0.015))}:d=0.015,adelay=${ms}|${ms},apad=whole_dur=${s3(o.total)}[t${i}]`);
  });
  const n = o.trechos.length + 1;
  // O amix divide pelo número de entradas ativas; como todas duram o vídeo inteiro (apad), a compensação é constante.
  f.push(`[0:a]${o.trechos.map((_, i) => `[t${i}]`).join("")}amix=inputs=${n}:duration=first:dropout_transition=0,volume=${n}[out]`);
  args.push("-filter_complex_script", "trailer-tv.txt", "-map", "[out]", "-ar", "44100", "-ac", "2", o.saida);
  return { args, script: f.join(";\n") };
}

/**
 * Mistura final do estilo TV: voz normalizada (−16 LUFS) + som do trailer com a curva de ganho + efeitos (−6 dB), limitador no
 * fim. SEM `loudnorm` depois da soma (achataria a subida do trailer) e sem sidechain (a curva vem dos tempos conhecidos da voz).
 * Devolve os argumentos (que leem o filtro de `audio-tv.txt`) e o texto desse arquivo.
 */
export function comandoAudioTV(o: { voz: string; trailer?: string; efeitos?: string; pontos: PontoGanho[]; total: number; saida: string }): { args: string[]; script: string } {
  const args = ["-y", "-hide_banner", "-loglevel", "error", "-i", o.voz];
  if (o.trailer) args.push("-i", o.trailer);
  if (o.efeitos) args.push("-i", o.efeitos);
  const iT = o.trailer ? 1 : -1;
  const iE = o.efeitos ? (o.trailer ? 2 : 1) : -1;
  const T = s3(o.total);
  const f: string[] = [`[0:a]loudnorm=I=-16:TP=-2:LRA=11,apad=whole_dur=${T},aformat=channel_layouts=stereo[vz]`];
  const mistura = ["[vz]"];
  if (iT >= 0) {
    f.push(`[${iT}:a]volume='${expressaoGanho(o.pontos)}':eval=frame,apad=whole_dur=${T}[tr]`);
    mistura.push("[tr]");
  }
  if (iE >= 0) {
    f.push(`[${iE}:a]volume=0.5,apad=whole_dur=${T},aformat=channel_layouts=stereo[ef]`);
    mistura.push("[ef]");
  }
  f.push(`${mistura.join("")}amix=inputs=${mistura.length}:duration=first:dropout_transition=0,volume=${mistura.length},alimiter=limit=0.89:level=false[out]`);
  args.push("-filter_complex_script", "audio-tv.txt", "-map", "[out]", "-t", T, "-ar", "44100", "-ac", "2", o.saida);
  return { args, script: f.join(";\n") };
}

/** Medição de loudness integrado de um arquivo (stderr do ebur128). */
export const comandoMedirLufs = (arquivo: string): string[] => ["-hide_banner", "-nostats", "-i", arquivo, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"];

/** Lê "I: −xx LUFS" e o pico ("Peak: xx dBFS") do resumo final do ebur128. null se não houver áudio. */
export function lerLufs(stderr: string): { lufs: number; pico: number | null } | null {
  const resumo = stderr.slice(Math.max(0, stderr.lastIndexOf("Summary:")));
  const i = /I:\s+(-?[\d.]+)\s+LUFS/.exec(resumo);
  if (!i) return null;
  const pico = /Peak:\s+(-?[\d.]+)\s+dBFS/.exec(resumo);
  const lufs = Number(i[1]);
  return Number.isFinite(lufs) ? { lufs, pico: pico ? Number(pico[1]) : null } : null;
}

const MESES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

/** "12/12" ou "12/12/2027" (ou "2026-12-12") → "12 DEZ" (com o ano se for diferente de `anoAtual`). null se não entender. */
export function dataCurta(texto: string | undefined, anoAtual: number): string | null {
  if (!texto) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto.trim());
  const br = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/.exec(texto.trim());
  let dia: number;
  let mes: number;
  let ano: number | null;
  if (iso) [ano, mes, dia] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (br) [dia, mes, ano] = [Number(br[1]), Number(br[2]), br[3] ? (br[3].length === 2 ? 2000 + Number(br[3]) : Number(br[3])) : null];
  else return null;
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  return `${dia} ${MESES[mes - 1]}${ano && ano !== anoAtual ? ` ${ano}` : ""}`;
}
