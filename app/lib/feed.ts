// Regras e tipos do Feed (docs/plano-feed.md). Sem nada de servidor: o navegador também usa.
import { chaveTexto, contarLinks, normalizarTexto, type AutorExibido } from "./comentarios-regras";

export const REGRAS_FEED = {
  max: 500,
  maxLinhas: 15,
  maxLinks: 2,
  fotos: 4,
  fotoBytes: 8 * 1024 * 1024,
  editarMin: 15,
  intervaloSeg: 30,
  porDia: 10,
  porDiaIp: 30,
  denunciasPorDia: 20,
  ocultarCom: 3, // denúncias de contas diferentes que ocultam sozinhas
  porPagina: 15,
  momentosDias: 3,
  diasSequencia: 30,
} as const;

export type Foto = { url: string; largura: number; altura: number };
export type Peca =
  | { tipo: "figurinha"; nome: string; raridade: "comum" | "raro" | "epico" | "lendario"; imagem: string | null; album: string | null; url: string | null }
  | { tipo: "quarto"; imagem: string; url: string };
export type AnimeDoFeed = { id: number; titulo: string; capa: string | null };
export type Publicacao = {
  id: string;
  autor: AutorExibido;
  texto: string;
  criadoEm: string;
  editado: boolean;
  spoiler: boolean;
  /** Spoiler sem o conteúdo: texto, fotos e peça vêm vazios até a pessoa pedir para ver. */
  fechado: boolean;
  curtidas: number;
  respostas: number;
  pergunta: string | null;
  anime: AnimeDoFeed | null;
  fotos: Foto[];
  peca: Peca | null;
  ultima: { nome: string; username: string | null; avatar: string | null; texto: string } | null;
};
export type PerguntaDoDia = { dia: string; texto: string; artes: string[]; respostas: number; rostos: { nome: string; avatar: string | null }[] };
export type Momento = { chave: string; autor: AutorExibido; texto: string; destaque: string; url: string | null; parabens: number };
export type AnimeNoPapo = AnimeDoFeed & { n: number };

export type Visao = "tudo" | "seguindo" | "pergunta";
export const visaoDe = (v: string | null): Visao => (v === "seguindo" || v === "pergunta" ? v : "tudo");
export const publicacaoUrl = (id: string) => `/feed/post/${id}`;

/** Confere o texto. Com foto, peça ou anime (`temAlgo`) o texto pode faltar; resposta à pergunta sempre tem texto. */
export function conferirPublicacao(bruto: string, temAlgo: boolean): { ok: true; texto: string } | { ok: false; erro: string } {
  const texto = normalizarTexto(bruto);
  const n = [...texto].length;
  if (n < 2 && !(n === 0 && temAlgo)) return { ok: false, erro: "Escreva alguma coisa para publicar." };
  if (n > REGRAS_FEED.max) return { ok: false, erro: `Máximo de ${REGRAS_FEED.max} caracteres.` };
  if (texto.split("\n").length > REGRAS_FEED.maxLinhas) return { ok: false, erro: `Máximo de ${REGRAS_FEED.maxLinhas} linhas.` };
  if (contarLinks(texto) > REGRAS_FEED.maxLinks) return { ok: false, erro: `No máximo ${REGRAS_FEED.maxLinks} links por publicação.` };
  if (/(.)\1{19,}/su.test(texto)) return { ok: false, erro: "Texto repetitivo." };
  return { ok: true, texto };
}

export const chavePublicacao = (texto: string) => chaveTexto(texto);

/** Título curto da publicação, para avisos e compartilhamento. Spoiler nunca mostra o texto. */
export function tituloDaPublicacao(p: { texto: string; spoiler: boolean }): string {
  if (p.spoiler) return "Publicação com spoiler";
  const t = p.texto.replace(/\s+/g, " ").trim();
  return t ? (t.length > 60 ? `${t.slice(0, 59)}…` : t) : "Publicação no Feed";
}
