// NÚCLEO (copiar igual para outro site)
// Reivindicações de direitos autorais do YouTube (docs/plano-reivindicacoes.md, passo 3): ler o texto de "Mais detalhes",
// achar no mapa de fontes de qual item veio cada uma, sugerir a correção e aplicá-la no roteiro. Puro.
import type { FonteTrecho, MapaFontes, TrechoFonte } from "./fontes-video";
import type { BlocoLongo, RoteiroLongo } from "./roteiro-longo";
import type { TipoParte } from "../../../scripts/video/horizontal";

/** O que o YouTube achou: a imagem ("Visual"), o som ("Áudio") ou os dois. */
export type TipoReiv = "imagem" | "som" | "tudo";
/** Efeito no vídeo: bloqueado no mundo todo, em alguns países, ou nenhum (só monetização ou rastreamento). */
export type EfeitoReiv = "mundo" | "paises" | "nenhum";
/** Correção: deixar; tirar o som do trailer do item; item só com imagens; outro vídeo do YouTube no lugar do trailer. */
export type AcaoReiv = "nada" | "mudo" | "imagens" | "outro";

export interface Intervalo {
  ini: number;
  fim: number;
}

export interface Candidato {
  bloco: number;
  nome: string;
  canal?: string;
  youtubeId?: string;
  /** Segundos do trecho reivindicado cobertos pelo trailer deste item. */
  segundos: number;
  fracao: number;
}

export interface Diagnostico {
  candidatos: Candidato[];
  /** O que mais tocava ou aparecia no trecho (trilha, imagem, música do dono...), em segundos. */
  outros: { fonte: FonteTrecho; segundos: number }[];
  /** Onde o trailer do 1º candidato aparece no vídeo inteiro (imagem e/ou som, conforme o tipo): receita para o editor do Studio. */
  aparicoes: (Intervalo & { onde: TipoParte })[];
  sugestao: AcaoReiv;
  aviso?: string;
  aproximado?: boolean;
}

export interface ItemReiv {
  nome: string;
  materia?: number;
  postId?: number;
}

export interface Reivindicacao {
  id: string;
  nome: string;
  tipo: TipoReiv;
  efeito: EfeitoReiv;
  trechos: Intervalo[];
  /** Diagnóstico de quando foi registrada (o mapa muda ao montar de novo). */
  diag: Diagnostico;
  /** Item escolhido (índice no mapa daquela montagem) e as chaves estáveis dele. */
  bloco?: number;
  item?: ItemReiv;
  /** Itens daquela montagem, para o dono trocar o item escolhido. */
  itens: ItemReiv[];
  acao: AcaoReiv;
  /** Ação "outro": id do vídeo do YouTube. */
  youtube?: string;
  criadaEm: string;
  aplicadaEm?: string;
}

// ---------------------------------------------------------------- Ler o texto do YouTube

/** "1:23" → 83; "1:02:03" → 3723; inválido → NaN. */
export function lerTempo(t: string): number {
  const m = /^\s*(?:(\d{1,2}):)?(\d{1,3}):(\d{2})(?:[.,]\d+)?\s*$/.exec(t);
  if (!m) return Number.NaN;
  const [h, min, s] = [Number(m[1] ?? 0), Number(m[2]), Number(m[3])];
  return s >= 60 || (m[1] !== undefined && min >= 60) ? Number.NaN : h * 3600 + min * 60 + s;
}

/** 83 → "1:23"; 3723 → "1:02:03". */
export function mmss(s: number): string {
  const t = Math.max(0, Math.round(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

const TEMPO = String.raw`\d{1,2}(?::\d{2}){1,2}`;
const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ROTULOS = /^(conteudo (reivindicado|protegido|encontrado)|reivindica(cao|nte|r)|titulo|tipo|impacto|politica|segmentos?|trechos?|correspondencia|o que aconteceu|mais detalhes|tomar providencias|direitos autorais|visual|audio|video|seu video)\b/;

/**
 * Lê o texto colado de "Mais detalhes" (ou da linha da reivindicação): trechos de tempo, tipo, efeito e nome. Devolve só o que
 * achou; o dono confere e completa. Trechos: pares "1:23 – 2:10" (ou "1:23 a 2:10"); sem pares, horários soltos dois a dois.
 */
export function lerReivindicacao(texto: string): { nome?: string; tipo?: TipoReiv; efeito?: EfeitoReiv; trechos: Intervalo[] } {
  const n = semAcento(texto);
  const trechos: Intervalo[] = [];
  const par = new RegExp(String.raw`(${TEMPO})\s*(?:-|–|—|a|ate|to|até)\s*(${TEMPO})`, "gi");
  for (const m of texto.matchAll(par)) {
    const ini = lerTempo(m[1]);
    const fim = lerTempo(m[2]);
    if (ini < fim) trechos.push({ ini, fim });
  }
  if (!trechos.length) {
    const soltos = [...texto.matchAll(new RegExp(TEMPO, "g"))].map((m) => lerTempo(m[0])).filter((x) => Number.isFinite(x));
    for (let i = 0; i + 1 < soltos.length; i += 2) if (soltos[i] < soltos[i + 1]) trechos.push({ ini: soltos[i], fim: soltos[i + 1] });
  }
  const temImagem = /\bvisual\b|\bimagem\b/.test(n);
  const temSom = /\baudio\b|\bmusica\b|\bmelodia\b|\bsom\b/.test(n);
  const tipo: TipoReiv | undefined = temImagem && temSom ? "tudo" : temImagem ? "imagem" : temSom ? "som" : undefined;
  const efeito: EfeitoReiv | undefined = /(bloquead[oa]|bloqueio).{0,25}(mundo|todos os paises)|mundo todo|todo o mundo|worldwide/.test(n)
    ? "mundo"
    : /alguns (paises|territorios)|em \d+ (paises|territorios)|territorios/.test(n)
      ? "paises"
      : /nao ha impacto|nenhum impacto|sem impacto|monetiz|rastread|rastrear/.test(n)
        ? "nenhum"
        : undefined;
  // Nome: a linha depois de um rótulo "Conteúdo reivindicado"/"Título", ou a 1ª linha que não é rótulo, tempo nem frase de efeito.
  const linhas = texto.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  let nome: string | undefined;
  const iRot = linhas.findIndex((x) => /^(conteudo reivindicado|titulo)\b/.test(semAcento(x)));
  if (iRot >= 0) {
    const resto = linhas[iRot].replace(/^[^:]*:\s*/, "");
    nome = resto && resto !== linhas[iRot] ? resto : linhas[iRot + 1];
  }
  nome ??= linhas.find((x) => {
    const s = semAcento(x);
    return x.length >= 3 && x.length <= 140 && !ROTULOS.test(s) && !new RegExp(TEMPO).test(x) && !/bloquead|impacto|monetiz|advertencia|nenhum|seu video/.test(s);
  });
  return { ...(nome ? { nome: nome.slice(0, 140) } : {}), ...(tipo ? { tipo } : {}), ...(efeito ? { efeito } : {}), trechos };
}

// ---------------------------------------------------------------- Diagnóstico

const sobra = (a: Intervalo, b: Intervalo) => Math.max(0, Math.min(a.fim, b.fim) - Math.max(a.ini, b.ini));
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Trechos do mapa que contam para o tipo: imagem, som ou os dois. */
const listaDoTipo = (m: MapaFontes, tipo: TipoReiv): TrechoFonte[] => (tipo === "imagem" ? m.imagem : tipo === "som" ? m.som : [...m.imagem, ...m.som]);

export function diagnosticar(m: MapaFontes, rv: { tipo: TipoReiv; efeito: EfeitoReiv; trechos: Intervalo[] }): Diagnostico {
  const total = rv.trechos.reduce((a, t) => a + Math.max(0, t.fim - t.ini), 0);
  // "tudo": conta a imagem (é o que aparece o tempo todo); o som entra só se a imagem não tiver trailer nenhum.
  const contar = (lista: TrechoFonte[]) => {
    const porBloco = new Map<number, number>();
    const outros = new Map<FonteTrecho, number>();
    for (const t of lista)
      for (const c of rv.trechos) {
        const s = sobra(t, c);
        if (!s) continue;
        if (t.fonte === "trailer" && t.bloco !== undefined) porBloco.set(t.bloco, (porBloco.get(t.bloco) ?? 0) + s);
        else outros.set(t.fonte, (outros.get(t.fonte) ?? 0) + s);
      }
    return { porBloco, outros };
  };
  let { porBloco, outros } = contar(rv.tipo === "som" ? m.som : m.imagem);
  if (rv.tipo === "tudo" && !porBloco.size) ({ porBloco, outros } = contar(m.som));
  const candidatos: Candidato[] = [...porBloco.entries()]
    .map(([bloco, segundos]) => {
      const it = m.itens[bloco];
      return { bloco, nome: it?.nome ?? `Item ${bloco + 1}`, ...(it?.canal ? { canal: it.canal } : {}), ...(it?.youtubeId ? { youtubeId: it.youtubeId } : {}), segundos: r1(segundos), fracao: total ? Math.min(1, segundos / total) : 0 };
    })
    .sort((a, b) => b.segundos - a.segundos);
  const topo = candidatos[0];
  const aparicoes = topo
    ? juntarIntervalos(listaDoTipo(m, rv.tipo).filter((t) => t.fonte === "trailer" && t.bloco === topo.bloco)).map((t) => ({ ...t, ini: r1(t.ini), fim: r1(t.fim) }))
    : [];
  const outrosLista = [...outros.entries()].map(([fonte, segundos]) => ({ fonte, segundos: r1(segundos) })).sort((a, b) => b.segundos - a.segundos);
  let aviso: string | undefined;
  if (!total) aviso = "Sem trecho: copie os horários que o YouTube mostra em “Mais detalhes”.";
  else if (!topo) {
    const f = outrosLista[0]?.fonte;
    aviso =
      f === "musica"
        ? `Esse trecho tem a música de fundo${m.musica ? ` (${m.musica})` : ""}, não um trailer. Troque ou tire essa faixa.`
        : rv.tipo === "som"
          ? "Esse trecho não tem som de trailer, só a nossa trilha e a voz. Confira o horário no YouTube."
          : f === "imagem"
            ? "Esse trecho só tem imagens (capa e banner do anime), não trailer. Confira o horário no YouTube."
            : "Nada de terceiros nesse trecho no mapa. Confira o horário no YouTube.";
  } else if (m.aproximado) aviso = "Vídeo montado antes do mapa: o item foi deduzido pelos capítulos, sem contar abertura e fechamento.";
  const sugestao: AcaoReiv = !topo || rv.efeito === "nenhum" ? "nada" : rv.tipo === "som" ? "mudo" : "imagens";
  return { candidatos, outros: outrosLista, aparicoes, sugestao, ...(aviso ? { aviso } : {}), ...(m.aproximado ? { aproximado: true } : {}) };
}

/** Junta intervalos que se tocam (ordem por início), ignorando a parte de cada um. */
function juntarIntervalos(lista: TrechoFonte[]): (Intervalo & { onde: TipoParte })[] {
  const ord = [...lista].sort((a, b) => a.ini - b.ini);
  const out: (Intervalo & { onde: TipoParte })[] = [];
  for (const t of ord) {
    const u = out[out.length - 1];
    if (u && t.ini - u.fim <= 0.05) {
      u.fim = Math.max(u.fim, t.fim);
      if (u.onde !== "bloco" && t.onde === "bloco") u.onde = "bloco";
    } else out.push({ ini: t.ini, fim: t.fim, onde: t.onde });
  }
  return out;
}

// ---------------------------------------------------------------- Correção no roteiro

/** Acha no roteiro atual o bloco de uma reivindicação: pela matéria, pelo post e, por último, pelo nome. */
export function blocoDoItem(r: RoteiroLongo, item: Reivindicacao["item"]): number {
  if (!item) return -1;
  const i = r.blocos.findIndex((b) => (item.materia !== undefined && b.materia === item.materia) || (item.materia === undefined && item.postId !== undefined && b.postId === item.postId));
  return i >= 0 ? i : r.blocos.findIndex((b) => (b.jogo || b.titulo_curto) === item.nome);
}

/** Aplica as ações das reivindicações no roteiro. "imagens" vence "outro", que vence "mudo" (no mesmo item). */
export function aplicarCorrecoes(r: RoteiroLongo, lista: Reivindicacao[]): { roteiro: RoteiroLongo; aplicadas: string[]; semItem: string[] } {
  const blocos: BlocoLongo[] = r.blocos.map((b) => ({ ...b }));
  const aplicadas: string[] = [];
  const semItem: string[] = [];
  const peso: Record<AcaoReiv, number> = { nada: 0, mudo: 1, outro: 2, imagens: 3 };
  const escolha = new Map<number, Reivindicacao>();
  for (const rv of lista) {
    if (rv.acao === "nada" || (rv.acao === "outro" && !rv.youtube)) continue;
    const i = blocoDoItem(r, rv.item);
    if (i < 0) {
      semItem.push(rv.id);
      continue;
    }
    const atual = escolha.get(i);
    if (!atual || peso[rv.acao] > peso[atual.acao]) escolha.set(i, rv);
    aplicadas.push(rv.id);
  }
  // Som: qualquer reivindicação de som no item tira o som, mesmo que outra troque o vídeo.
  const mudos = new Set(lista.filter((rv) => rv.acao === "mudo").map((rv) => blocoDoItem(r, rv.item)).filter((i) => i >= 0));
  for (const [i, rv] of escolha) {
    if (rv.acao === "imagens") blocos[i].trailerUso = "sem";
    if (rv.acao === "outro" && rv.youtube) {
      blocos[i].trailerYoutube = rv.youtube;
      delete blocos[i].trailerUso;
    }
  }
  for (const i of mudos) blocos[i].somTrailer = "mudo";
  return { roteiro: { ...r, blocos }, aplicadas, semItem };
}
