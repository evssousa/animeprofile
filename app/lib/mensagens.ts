// Regras e tipos das Mensagens (docs/plano-mensagens.md). Sem nada de servidor: o navegador também usa.
import type { VisualConta } from "~/server/loja/visual.server";
import { contarLinks, normalizarTexto } from "./comentarios-regras";
import type { Rarity } from "./stickers";

export const REGRAS_MENSAGENS = {
  max: 1000,
  maxLinhas: 30,
  maxLinks: 2,
  maxPedido: 300,
  porMinuto: 20,
  porDia: 300,
  conversasDia: 10,
  conversasDiaNova: 3, // conta com menos de 24 h
  pedidosDia: 5,
  pedidosDiaNova: 0,
  repetidoDe: 15, // caracteres a partir dos quais o mesmo texto para várias pessoas conta como spam
  repetidoConversas: 3, // em 1 hora
  porPagina: 40,
  denunciasDia: 20,
} as const;

export const MOTIVOS_MENSAGEM = ["ofensivo", "assedio", "spam", "menor", "outro"] as const;
export type MotivoMensagem = (typeof MOTIVOS_MENSAGEM)[number];
export const ROTULO_MOTIVO_MENSAGEM: Record<MotivoMensagem, string> = {
  ofensivo: "Ofensivo ou ódio",
  assedio: "Assédio ou insistência",
  spam: "Spam ou golpe",
  menor: "Risco a menor de idade",
  outro: "Outro",
};

export const PRIVACIDADES = ["mutuals", "everyone", "none"] as const;
export type Privacidade = (typeof PRIVACIDADES)[number];
export const privacidadeDe = (v: string | null | undefined): Privacidade => (v === "everyone" || v === "none" ? v : "mutuals");

/** Os textos da escolha em Editar perfil. */
export const ESCOLHAS_PRIVACIDADE: Record<Privacidade, { nome: string; efeito: string }> = {
  mutuals: { nome: "Só amigos", efeito: "Só quem você segue e também segue você." },
  everyone: { nome: "Amigos e pedidos", efeito: "Amigos, e quem você segue, falam direto. Os outros mandam um pedido e você decide." },
  none: { nome: "Ninguém", efeito: "Ninguém começa uma conversa com você. Você ainda pode começar." },
};

/** Como `eu` pode COMEÇAR uma conversa com a outra pessoa, que escolheu `privacidade`. */
export function quemPode(privacidade: Privacidade, r: { euSigo: boolean; meSegue: boolean }): "direto" | "pedido" | "nao" {
  if (privacidade === "none") return "nao";
  if (r.euSigo && r.meSegue) return "direto";
  if (privacidade === "everyone") return r.meSegue ? "direto" : "pedido"; // quem a pessoa segue entra direto
  return "nao";
}

export function conferirMensagem(bruto: string, pedido: boolean, comAnexo = false): { ok: true; texto: string } | { ok: false; erro: string } {
  const texto = normalizarTexto(bruto);
  const n = [...texto].length;
  const max = pedido ? REGRAS_MENSAGENS.maxPedido : REGRAS_MENSAGENS.max;
  if (!n && !comAnexo) return { ok: false, erro: "Escreva alguma coisa para enviar." };
  if (n > max) return { ok: false, erro: pedido ? `Um pedido de conversa vai até ${max} caracteres.` : `Máximo de ${max} caracteres.` };
  if (texto.split("\n").length > REGRAS_MENSAGENS.maxLinhas) return { ok: false, erro: `Máximo de ${REGRAS_MENSAGENS.maxLinhas} linhas.` };
  const links = contarLinks(texto);
  if (pedido && links) return { ok: false, erro: "Um pedido de conversa não pode ter link." };
  if (links > REGRAS_MENSAGENS.maxLinks) return { ok: false, erro: `No máximo ${REGRAS_MENSAGENS.maxLinks} links por mensagem.` };
  if (/(.)\1{19,}/su.test(texto)) return { ok: false, erro: "Texto repetitivo." };
  return { ok: true, texto };
}

export type Pessoa = { username: string | null; nome: string; avatar: string | null; visual?: VisualConta };
export type Anexo =
  | { tipo: "figurinha"; nome: string; raridade: Rarity; imagem: string | null; url: string | null }
  | { tipo: "anime"; titulo: string; capa: string | null; url: string }
  | { tipo: "gif"; url: string; previa: string | null }
  | { tipo: "indisponivel" };
/** O que aparece na lista e na citação quando a mensagem não tem texto. */
export const rotuloAnexo = (tipo: string | null | undefined, gif?: string | null) => (tipo === "figurinha" ? "Figurinha" : tipo === "anime" ? "Anime" : gif ? "GIF" : "");
export type GrupoItem = { id: string; titulo: string; pessoas: number; em: string };
export type MensagemDeGrupo = { id: string; minha: boolean; nome: string; em: string; texto: string | null; anexo: Anexo | null; apagada: boolean; enquete: { pergunta: string; opcoes: { texto: string; votos: number }[] } | null };
export type GrupoAntigo = { titulo: string; pessoas: number; mensagens: MensagemDeGrupo[] };
export type Citacao = { id: string; minha: boolean; texto: string | null };
export type Mensagem = { id: string; seq: number; minha: boolean; texto: string | null; apagada: boolean; em: string; envio: string | null; resposta: Citacao | null; anexo: Anexo | null };
/** aceita: conversa normal; recebido: pedido esperando a minha resposta; enviado: meu pedido. */
export type Situacao = "aceita" | "recebido" | "enviado";
export type ItemLista = { id: string; pessoa: Pessoa; situacao: Situacao; trecho: string; minha: boolean; em: string; novas: number; silenciada: boolean };
export type Conversa = {
  id: string;
  pessoa: Pessoa;
  situacao: Situacao;
  /** Por que não dá para escrever (nunca diz se foi bloqueio, suspensão ou saída). */
  podeEscrever: boolean;
  /** Fui eu que bloqueei (para oferecer o Desbloquear). */
  bloqueada: boolean;
  silenciada: boolean;
  rev: number;
  mensagens: Mensagem[];
  temAntes: boolean;
};
/** Uma linha da janela "Nova mensagem". */
export type PessoaBusca = Pessoa & { amigo: boolean };
/** /mensagens/com/:username: já há conversa, ou o que dá para fazer com esta pessoa. */
export type Comeco = { conversa: string } | { pessoa: Pessoa; boneco: string | null; pode: "direto" | "pedido" | "nao"; motivo: string | null; seguir: boolean };

const FUSO = "America/Sao_Paulo";
const diaDe = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: FUSO });
export const horaDe = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
/** "Hoje", "Ontem" ou "12 de novembro" (com o ano, se for outro). */
export function diaLongo(iso: string, agora: number): string {
  const d = new Date(iso);
  if (diaDe(d) === diaDe(new Date(agora))) return "Hoje";
  if (diaDe(d) === diaDe(new Date(agora - 86_400_000))) return "Ontem";
  const outroAno = diaDe(d).slice(0, 4) !== diaDe(new Date(agora)).slice(0, 4);
  return d.toLocaleDateString("pt-BR", { timeZone: FUSO, day: "numeric", month: "long", ...(outroAno ? { year: "numeric" } : {}) });
}
/** Na lista: "14:20", "ontem" ou "12/11". */
export function quandoCurto(iso: string, agora: number): string {
  const dia = diaLongo(iso, agora);
  if (dia === "Hoje") return horaDe(iso);
  if (dia === "Ontem") return "ontem";
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit" });
}

/** Junta as falas seguidas da mesma pessoa (até 5 minutos) e marca onde muda o dia. */
export function agrupar<T extends { em: string; minha: boolean }>(lista: T[], agora: number) {
  const junto = (a: T | undefined, b: T | undefined) => Boolean(a && b && a.minha === b.minha && diaDe(new Date(a.em)) === diaDe(new Date(b.em)) && Math.abs(Date.parse(b.em) - Date.parse(a.em)) <= 300_000);
  return lista.map((m, i) => ({
    m,
    dia: !lista[i - 1] || diaDe(new Date(lista[i - 1]!.em)) !== diaDe(new Date(m.em)) ? diaLongo(m.em, agora) : null,
    primeiro: !junto(lista[i - 1], m),
    ultimo: !junto(m, lista[i + 1]),
  }));
}

/** O texto em pedaços: só http e https viram link. */
export function partesDoTexto(texto: string): { texto: string; link: boolean }[] {
  return texto
    .split(/(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])/)
    .map((t, i) => ({ texto: t, link: i % 2 === 1 }))
    .filter((p) => p.texto);
}

export const NAO_DA_AGORA = "Não dá para enviar mensagem nesta conversa agora.";
