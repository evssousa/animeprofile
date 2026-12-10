// Recursos de personalização da Loja (docs/plano-loja-personalizacao.md). Cada um é um "sistema" `p-<recurso>` com os dois
// interruptores (Para mim / Para todos). Puro: serve ao servidor e ao navegador.
import type { VisualConta } from "~/server/loja/visual.server";

export const RECURSOS = [
  "moldura", "cor", "emblema", "visita", "cartao", "titulo", "comentario", "capa", "efeito",
  "aura", "pilula", "curtida", "fundo", "fonte", "status", "favoritos", "modelo", "assinatura", "marca",
] as const;
export type Recurso = (typeof RECURSOS)[number];

/** Id do sistema que liga e desliga o recurso. */
export const sistemaDoRecurso = (r: Recurso) => `p-${r}` as const;

/**
 * Tira do visual os campos dos recursos que estão fechados para quem pede. Só esconde: nada é apagado do banco,
 * então religar o recurso devolve tudo como estava. (Os campos dos recursos novos entram com as fatias deles.)
 */
export function filtrarVisual(v: VisualConta, abertos: ReadonlySet<Recurso>): VisualConta {
  const out: VisualConta = { ...v, especiais: abertos.has("emblema") ? v.especiais : [] };
  if (!abertos.has("moldura")) delete out.moldura;
  if (!abertos.has("cor")) delete out.cor;
  if (!abertos.has("emblema")) delete out.emblema;
  if (!abertos.has("visita")) delete out.visita;
  if (!abertos.has("titulo")) delete out.titulo;
  if (!abertos.has("comentario")) delete out.comentario;
  return out;
}

/** O visual tem algo para mostrar? */
export const temVisual = (v: VisualConta | null | undefined) => Boolean(v && (v.moldura || v.cor || v.emblema || v.titulo || v.comentario || v.especiais.length));
