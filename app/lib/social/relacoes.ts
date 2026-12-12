// Seguir, amigos e bloqueio (docs/plano-quarto-amizades-retorno.md). Puro: pode ir para o navegador.
// Amigos = os dois se seguem.

export type Relacao = "eu" | "nenhuma" | "seguindo" | "te_segue" | "amigos" | "bloqueado";
/** Quem pode interagir comigo. */
export const PRIVACIDADES = ["todos", "seguindo", "amigos"] as const;
export type Privacidade = (typeof PRIVACIDADES)[number];
export const ROTULO_PRIVACIDADE: Record<Privacidade, string> = { todos: "Todos", seguindo: "Quem eu sigo", amigos: "Só amigos" };
export const ehPrivacidade = (v: unknown): v is Privacidade => PRIVACIDADES.includes(v as Privacidade);

export type Ligacoes = { eu: string; outro: string; euSigo: boolean; meSegue: boolean; euBloqueei: boolean; meBloqueou: boolean };

export function relacaoEntre(l: Ligacoes): Relacao {
  if (l.eu === l.outro) return "eu";
  if (l.euBloqueei || l.meBloqueou) return "bloqueado";
  if (l.euSigo && l.meSegue) return "amigos";
  if (l.euSigo) return "seguindo";
  return l.meSegue ? "te_segue" : "nenhuma";
}

/** `relacao` é a de quem MANDA; `privacidade` é a de quem recebe. "Quem eu sigo" = quem recebe segue quem manda. */
export function podeInteragir(relacao: Relacao, privacidade: Privacidade): boolean {
  if (relacao === "eu" || relacao === "bloqueado") return false;
  if (privacidade === "todos") return true;
  if (privacidade === "seguindo") return relacao === "te_segue" || relacao === "amigos";
  return relacao === "amigos";
}
