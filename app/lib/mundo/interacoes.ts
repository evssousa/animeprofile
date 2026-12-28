// Interações entre bonecos no estilo Buddypoke (docs/plano-quarto-otaku-social.md): o que cada uma é, a animação dos dois
// bonecos, o balão de mangá e os limites. Puro: vai para o navegador e para o servidor.
import type { Anim } from "./animacoes";

export type Interacao = {
  id: string;
  rotulo: string;
  /** Completa "Ana ___" no aviso de quem recebe. */
  verbo: string;
  /** Balão de mangá sobre a cena. */
  onomatopeia: string;
  /** Animação de quem manda e de quem recebe. */
  anims: [Anim, Anim];
  /** Distância entre os dois bonecos (m). */
  distancia: number;
  /** Nome do ícone lucide (mapa em app/components/mundo/social/icones.ts). */
  icone: string;
  /** Cor da interação (classe de fundo e texto). */
  cor: string;
  /** Partículas da cena. */
  efeito: "coracoes" | "estrelas" | "notas" | "faiscas" | "nenhum";
};

export const INTERACOES = [
  { id: "oi", rotulo: "Dar oi", verbo: "te deu um oi", onomatopeia: "YO!", anims: ["oi", "oi"], distancia: 1.1, icone: "Hand", cor: "bg-info-soft text-info", efeito: "nenhum" },
  { id: "abraco", rotulo: "Abraço", verbo: "te deu um abraço", onomatopeia: "GYUU!", anims: ["abracar", "abracar"], distancia: 0.52, icone: "HeartHandshake", cor: "bg-brand-soft text-brand dark:text-glow", efeito: "coracoes" },
  { id: "toca_aqui", rotulo: "Toca aqui", verbo: "bateu um toca aqui com você", onomatopeia: "PAH!", anims: ["toca_aqui", "toca_aqui"], distancia: 0.66, icone: "Hand", cor: "bg-coin-soft text-coin", efeito: "estrelas" },
  { id: "cutucar", rotulo: "Cutucar", verbo: "te cutucou", onomatopeia: "POKE!", anims: ["cutucar", "cutucado"], distancia: 0.94, icone: "Pointer", cor: "bg-ok-soft text-ok", efeito: "nenhum" },
  { id: "danca", rotulo: "Dançar juntos", verbo: "dançou com você", onomatopeia: "YAY!", anims: ["dancar", "dancar"], distancia: 1.0, icone: "Music", cor: "bg-info-soft text-info", efeito: "notas" },
  { id: "coracao", rotulo: "Coração", verbo: "te mandou um coração", onomatopeia: "DOKI DOKI", anims: ["coracao", "coracao"], distancia: 1.05, icone: "Heart", cor: "bg-brand-soft text-brand dark:text-glow", efeito: "coracoes" },
  { id: "reverencia", rotulo: "Reverência", verbo: "fez uma reverência para você", onomatopeia: "ARIGATÔ!", anims: ["reverencia", "reverencia"], distancia: 1.05, icone: "Sparkles", cor: "bg-coin-soft text-coin", efeito: "estrelas" },
  { id: "batalha", rotulo: "Pose de batalha", verbo: "te desafiou para uma batalha", onomatopeia: "HAAAA!", anims: ["batalha", "batalha"], distancia: 1.15, icone: "Swords", cor: "bg-warn-soft text-warn", efeito: "faiscas" },
] as const satisfies readonly Interacao[];

export type TipoInteracao = (typeof INTERACOES)[number]["id"];
export const TIPOS_INTERACAO = INTERACOES.map((i) => i.id) as TipoInteracao[];
const POR_ID = new Map<string, Interacao>(INTERACOES.map((i): [string, Interacao] => [i.id, i]));
export const interacaoPorId = (id: string): Interacao | undefined => POR_ID.get(id);
/** As 4 do atalho no perfil. */
export const RAPIDAS: TipoInteracao[] = ["oi", "abraco", "toca_aqui", "cutucar"];

/** Interações enviadas por conta em 24 h. */
export const LIMITE_DIA = 30;
/** Interações para a mesma pessoa em 24 h. */
export const LIMITE_PAR_DIA = 3;

export type ContagemEnvio = { noDia: number; paraEla: number };

/** Motivo para recusar o envio, ou null. */
export function conferirEnvio(o: { tipo: string; deMim: string; paraQuem: string; c: ContagemEnvio }): string | null {
  if (!POR_ID.has(o.tipo)) return "Interação desconhecida.";
  if (o.deMim === o.paraQuem) return "Você não pode interagir com você mesmo.";
  if (o.c.noDia >= LIMITE_DIA) return "Você já interagiu bastante hoje. Volte amanhã!";
  if (o.c.paraEla >= LIMITE_PAR_DIA) return "Você já interagiu 3 vezes com essa pessoa hoje. Que tal visitar outro quarto?";
  return null;
}

/** "Ana te deu um abraço". */
export const frase = (nome: string, tipo: string) => `${nome} ${interacaoPorId(tipo)?.verbo ?? "interagiu com você"}`;
