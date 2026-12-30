// Regras puras das visitas, curtidas, vitrine e denúncias dos quartos otaku (entrega 6, docs/plano-quarto-otaku.md, passo 93).
// Sem banco: o servidor (social.server.ts) e as telas usam as mesmas regras.

export type Visibilidade = "publico" | "privado";
export const VISIBILIDADES: readonly Visibilidade[] = ["publico", "privado"];

/** Qualquer valor desconhecido vira "publico" (o padrão da coluna). */
export function lerVisibilidade(v: unknown): Visibilidade {
  return v === "privado" ? "privado" : "publico";
}

export type AbaVitrine = "em-alta" | "mais-curtidos" | "novos";
export const ABAS_VITRINE: readonly { id: AbaVitrine; rotulo: string; texto: string }[] = [
  { id: "em-alta", rotulo: "Em alta", texto: "Os mais curtidos dos últimos 7 dias." },
  { id: "mais-curtidos", rotulo: "Mais curtidos", texto: "Os favoritos de todos os tempos." },
  { id: "novos", rotulo: "Novos", texto: "Quartos que acabaram de ganhar cara nova." },
];

export function lerAba(v: string | null | undefined): AbaVitrine {
  return ABAS_VITRINE.some((a) => a.id === v) ? (v as AbaVitrine) : "em-alta";
}

export const MIN_PECAS_VITRINE = 5;
export const POR_PAGINA = 24;
export const LIMITE_CURTIDAS_HORA = 60;
export const LIMITE_DENUNCIAS_DIA = 10;
export const DIAS_EM_ALTA = 7;
export const MAX_PAGINA = 50;

export type EstadoQuarto = {
  visibility: Visibilidade;
  hidden: boolean;
  donoAtivo: boolean;
  temUsername: boolean;
  temFoto: boolean;
  pecas: number;
};

/** O dono sempre vê o próprio quarto; os outros, só o público, não escondido, de conta ativa e com @. */
export function podeVisitar(q: EstadoQuarto, ehDono: boolean): boolean {
  if (ehDono) return true;
  return q.visibility === "publico" && !q.hidden && q.donoAtivo && q.temUsername;
}

/** Visitável por todos + com foto + pelo menos 5 peças. */
export function entraNaVitrine(q: EstadoQuarto): boolean {
  return podeVisitar(q, false) && q.temFoto && q.pecas >= MIN_PECAS_VITRINE;
}

export type MotivoDenuncia = "ofensivo" | "menor" | "curtidas" | "outro";
export const MOTIVOS_DENUNCIA: readonly { id: MotivoDenuncia; rotulo: string }[] = [
  { id: "ofensivo", rotulo: "Algo ofensivo montado com os móveis" },
  { id: "menor", rotulo: "Risco a menor de idade" },
  { id: "curtidas", rotulo: "Abuso de curtidas ou contas falsas" },
  { id: "outro", rotulo: "Outro motivo" },
];

export function rotuloMotivo(id: string): string {
  return MOTIVOS_DENUNCIA.find((m) => m.id === id)?.rotulo ?? id;
}

/** Mensagem de erro da denúncia, ou null se está boa. */
export function conferirDenuncia(motivo: unknown, nota: unknown): string | null {
  if (!MOTIVOS_DENUNCIA.some((m) => m.id === motivo)) return "Escolha um motivo.";
  const n = typeof nota === "string" ? nota.trim() : "";
  if (n.length > 300) return "Até 300 caracteres.";
  if (motivo === "outro" && !n) return "Conte em poucas palavras o que aconteceu.";
  return null;
}

/** Página da vitrine: inteiro de 1 a 50 (lixo vira 1). */
export function paginaValida(v: string | null | undefined): number {
  if (!v || !/^\d+$/.test(v)) return 1;
  const n = Number(v);
  return n < 1 ? 1 : Math.min(n, MAX_PAGINA);
}

/** Motivo de esconder um quarto (o dono vê): 5 a 200 caracteres. */
export function conferirMotivoEsconder(m: unknown): string | null {
  const t = typeof m === "string" ? m.trim() : "";
  if (t.length < 5) return "Escreva o motivo (pelo menos 5 caracteres). O dono vê este texto.";
  if (t.length > 200) return "Motivo com até 200 caracteres.";
  return null;
}
