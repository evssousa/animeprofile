// Regras e tipos das Mensagens (docs/plano-mensagens.md). Sem nada de servidor: o navegador também usa.
import { contarLinks, normalizarTexto } from "./comentarios-regras";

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
} as const;

export const PRIVACIDADES = ["mutuals", "everyone", "none"] as const;
export type Privacidade = (typeof PRIVACIDADES)[number];
export const privacidadeDe = (v: string | null | undefined): Privacidade => (v === "everyone" || v === "none" ? v : "mutuals");

/** Como `eu` pode COMEÇAR uma conversa com a outra pessoa, que escolheu `privacidade`. */
export function quemPode(privacidade: Privacidade, r: { euSigo: boolean; meSegue: boolean }): "direto" | "pedido" | "nao" {
  if (privacidade === "none") return "nao";
  if (r.euSigo && r.meSegue) return "direto";
  if (privacidade === "everyone") return r.meSegue ? "direto" : "pedido"; // quem a pessoa segue entra direto
  return "nao";
}

export function conferirMensagem(bruto: string, pedido: boolean): { ok: true; texto: string } | { ok: false; erro: string } {
  const texto = normalizarTexto(bruto);
  const n = [...texto].length;
  const max = pedido ? REGRAS_MENSAGENS.maxPedido : REGRAS_MENSAGENS.max;
  if (!n) return { ok: false, erro: "Escreva alguma coisa para enviar." };
  if (n > max) return { ok: false, erro: pedido ? `Um pedido de conversa vai até ${max} caracteres.` : `Máximo de ${max} caracteres.` };
  if (texto.split("\n").length > REGRAS_MENSAGENS.maxLinhas) return { ok: false, erro: `Máximo de ${REGRAS_MENSAGENS.maxLinhas} linhas.` };
  const links = contarLinks(texto);
  if (pedido && links) return { ok: false, erro: "Um pedido de conversa não pode ter link." };
  if (links > REGRAS_MENSAGENS.maxLinks) return { ok: false, erro: `No máximo ${REGRAS_MENSAGENS.maxLinks} links por mensagem.` };
  if (/(.)\1{19,}/su.test(texto)) return { ok: false, erro: "Texto repetitivo." };
  return { ok: true, texto };
}

export type Pessoa = { username: string | null; nome: string; avatar: string | null };
export type Citacao = { id: string; minha: boolean; texto: string | null };
export type Mensagem = { id: string; seq: number; minha: boolean; texto: string | null; apagada: boolean; em: string; envio: string | null; resposta: Citacao | null };
/** aceita: conversa normal; recebido: pedido esperando a minha resposta; enviado: meu pedido. */
export type Situacao = "aceita" | "recebido" | "enviado";
export type ItemLista = { id: string; pessoa: Pessoa; situacao: Situacao; trecho: string; minha: boolean; em: string; novas: number; silenciada: boolean };
export type Conversa = {
  id: string;
  pessoa: Pessoa;
  situacao: Situacao;
  /** Por que não dá para escrever (nunca diz se foi bloqueio, suspensão ou saída). */
  podeEscrever: boolean;
  silenciada: boolean;
  rev: number;
  mensagens: Mensagem[];
  temAntes: boolean;
};
export const NAO_DA_AGORA = "Não dá para enviar mensagem nesta conversa agora.";
