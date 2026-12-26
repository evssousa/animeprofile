// Tema do pacotinho de cada álbum: cores, símbolo (vira estampa, marca d'água e papel picado), recorte da capa e frase.
// Álbum novo sem tema aqui ganha um automático (cor pelo endereço do álbum). Para criar um: uma linha em TEMAS com o endereço (slug).
// Os símbolos são desenhos nossos, genéricos: nunca o logotipo nem a marca oficial do anime.
import type { ReactNode } from "react";
import type { TipoPacote } from "~/lib/economia/pacotes";

/** `corte`: diagonal; `faixa`: a capa de ponta a ponta. */
export type Recorte = "faixa" | "circulo" | "corte" | "losango" | "hexagono" | "arco";
export type TemaPacote = {
  /** Papel do pacote, do centro para a borda. */
  cores: [string, string, string];
  /** Cor do contorno da capa, da frase e do papel picado. */
  tinta: string;
  simbolo: ReactNode;
  /** Símbolo da marca d'água grande e do papel picado, quando o da estampa não serve. */
  marca?: ReactNode;
  recorte: Recorte;
  frase: string;
};

// Símbolos em viewBox "-12 -12 24 24", pintados com currentColor.
const gira = (n: number, forma: ReactNode) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${(360 / n) * i})`}>{forma}</g>);
const traco = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const trevo = <g fill="currentColor">{gira(5, <path d="M0 -0.6 C-5.6 -4.2 -4.6 -11.4 0 -8.4 C4.6 -11.4 5.6 -4.2 0 -0.6Z" />)}</g>;
const lua = <path fill="currentColor" d="M3.5 -10.5 A10.6 10.6 0 1 0 10.4 4.2 A8.6 8.6 0 0 1 3.5 -10.5Z" />;
const xadrez = <path fill="currentColor" d="M-10 -10H0V0H-10Z M0 0H10V10H0Z" />;
const chama = <path fill="currentColor" d="M0.5 -11 C2 -6.5 7.8 -4 7.8 2.6 A7.8 8 0 0 1 -7.8 2.6 C-7.8 -0.6 -6 -2.6 -4.6 -4.6 C-4.2 -2.6 -3.4 -1.6 -2.2 -1 C-2.8 -4.8 -1.6 -8.6 0.5 -11Z M0.4 1 C-1.2 3 -3 4 -3 6.2 A3.1 3.1 0 0 0 3.2 6.2 C3.2 4 1.4 3 0.4 1Z" fillRule="evenodd" />;
const espiral = <path {...traco} strokeWidth={2.3} d="M0.4 0.3 A1.9 1.9 0 0 1 -2.6 -1.6 A4 4 0 0 1 4.4 -2.6 A6 6 0 0 1 -2.4 6.2 A8 8 0 0 1 -5.6 -7.4 A9.6 9.6 0 0 1 9.4 -3" />;
const ondas = (
  <g {...traco}>
    <path d="M-10 8 A10 10 0 0 1 10 8" />
    <path d="M-6.4 8 A6.4 6.4 0 0 1 6.4 8" />
    <path d="M-2.8 8 A2.8 2.8 0 0 1 2.8 8" />
  </g>
);
const raio = <path fill="currentColor" d="M3.2 -11 L-7.5 1.8 H-1.2 L-3.4 11 L7.6 -3 H1.1Z" />;
const floco = <g {...traco}>{gira(6, <path d="M0 0V-10.4 M-2.8 -8.6 L0 -5.8 L2.8 -8.6" />)}</g>;
const circuloMagico = (
  <g {...traco} strokeWidth={1.3}>
    <circle r={10.4} />
    <circle r={7.6} />
    <path d="M0 -7.6 L6.6 3.8 H-6.6Z M0 7.6 L-6.6 -3.8 H6.6Z" />
    <circle r={1.6} fill="currentColor" />
  </g>
);
const gemeos = (
  <g>
    <path fill="currentColor" d="M0 -10 A10 10 0 0 0 0 10 A5 5 0 0 0 0 0 A5 5 0 0 1 0 -10Z" />
    <circle r={10} {...traco} strokeWidth={1.2} />
    <circle cy={5} r={1.5} fill="currentColor" />
  </g>
);
const estrela = <path fill="currentColor" d="M0 -11 L3 -3.6 L10.8 -3.2 L4.8 1.8 L6.8 9.4 L0 5.2 L-6.8 9.4 L-4.8 1.8 L-10.8 -3.2 L-3 -3.6Z" />;

const TEMAS: Record<string, TemaPacote> = {
  "black-clover": { cores: ["#3f8f4e", "#17502c", "#071d12"], tinta: "#d8f26b", simbolo: trevo, recorte: "circulo", frase: "Supere seus limites" },
  bleach: { cores: ["#4a5468", "#171b26", "#05060a"], tinta: "#ff8a2a", simbolo: lua, recorte: "corte", frase: "Além do véu" },
  "demon-slayer": { cores: ["#27a08a", "#0d5a50", "#04231f"], tinta: "#ff9bb5", simbolo: xadrez, marca: chama, recorte: "circulo", frase: "Respire fundo" },
  naruto: { cores: ["#ffa13d", "#e0601a", "#6d2106"], tinta: "#fff1c9", simbolo: espiral, recorte: "losango", frase: "O caminho do ninja" },
  "one-piece": { cores: ["#3bb4e8", "#1567ad", "#07274f"], tinta: "#ffd65a", simbolo: ondas, recorte: "circulo", frase: "Rumo ao tesouro" },
  pokemon: { cores: ["#ffd84a", "#ef8f12", "#a3260f"], tinta: "#fff7c2", simbolo: raio, recorte: "hexagono", frase: "Quem vai aparecer?" },
  "re-zero": { cores: ["#c3a8f5", "#6f55c4", "#251a56"], tinta: "#dff4ff", simbolo: floco, recorte: "hexagono", frase: "Recomeçando do zero" },
  "tongari-boushi-no-atelier": { cores: ["#3c7fa8", "#1a4460", "#0a1c2e"], tinta: "#f3cf7a", simbolo: circuloMagico, recorte: "arco", frase: "Desenhe a sua magia" },
  "yomi-no-tsugai": { cores: ["#b8324a", "#5c1226", "#1b050c"], tinta: "#f4e6d3", simbolo: gemeos, recorte: "losango", frase: "Sempre em par" },
};

const AUTOMATICOS: TemaPacote["cores"][] = [
  ["#ff7a9c", "#b52a5c", "#470d28"],
  ["#5fd0c0", "#1b7d7a", "#083236"],
  ["#8aa0ff", "#3a49c0", "#131a55"],
  ["#ffb35c", "#c25a14", "#4d1f05"],
  ["#c98bff", "#7430bd", "#2b0d4f"],
  ["#9bd45c", "#46801f", "#173208"],
];

export function temaDoAlbum(slug: string): TemaPacote {
  if (Object.hasOwn(TEMAS, slug)) return TEMAS[slug];
  const n = [...slug].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { cores: AUTOMATICOS[n % AUTOMATICOS.length], tinta: "#fff3d6", simbolo: estrela, recorte: (["circulo", "corte", "hexagono"] as const)[n % 3], frase: "Edição do álbum" };
}
// Pacotes gerais por raridade (os de álbum não têm): o papel vai do aço ao preto com ouro. No lugar da capa vai o emblema da raridade.
const moeda = (
  <g>
    <circle r={10} {...traco} strokeWidth={1.8} />
    <circle r={6.6} fill="currentColor" />
  </g>
);
const gema = <path fill="currentColor" fillRule="evenodd" d="M-6.6 -8.6 H6.6 L11 -2.4 L0 10.6 L-11 -2.4Z M-5.6 -6.6 L-8 -3.2 H-4.4Z M-2.6 -3.2 H2.6 L0 -6.8Z M5.6 -6.6 L4.4 -3.2 H8Z M-7.4 -1.2 L-2.2 5 L-4.2 -1.2Z M7.4 -1.2 L4.2 -1.2 L2.2 5Z" />;
const cometa = <path fill="currentColor" d="M0 -11.4 C1.2 -3.4 3.4 -1.2 11.4 0 C3.4 1.2 1.2 3.4 0 11.4 C-1.2 3.4 -3.4 1.2 -11.4 0 C-3.4 -1.2 -1.2 -3.4 0 -11.4Z M7.6 -10.4 C8 -8 8.6 -7.4 11 -7 C8.6 -6.6 8 -6 7.6 -3.6 C7.2 -6 6.6 -6.6 4.2 -7 C6.6 -7.4 7.2 -8 7.6 -10.4Z" />;
const coroa = <path fill="currentColor" d="M-10.4 -5.6 L-5 -0.8 L0 -9.6 L5 -0.8 L10.4 -5.6 L8.2 5.4 H-8.2Z M-8.2 7 H8.2 V9.6 H-8.2Z" />;
const sol = (
  <g>
    <circle r={4.6} fill="currentColor" />
    <path {...traco} strokeWidth={2.2} strokeLinecap="round" d="M0 -7.4 V-10.6 M0 7.4 V10.6 M-7.4 0 H-10.6 M7.4 0 H10.6 M-5.2 -5.2 L-7.5 -7.5 M5.2 -5.2 L7.5 -7.5 M-5.2 5.2 L-7.5 7.5 M5.2 5.2 L7.5 7.5" />
  </g>
);
const RARIDADES: Partial<Record<TipoPacote, TemaPacote & { /** Estrelinhas em cima do nome. */ estrelas: number }>> = {
  diario: { cores: ["#6db7ff", "#2563c9", "#0b2358"], tinta: "#e3f1ff", simbolo: sol, recorte: "circulo", frase: "Grátis todo dia", estrelas: 0 },
  geral5_comum: { cores: ["#a9b9ca", "#566a80", "#1d2935"], tinta: "#f1f6fb", simbolo: moeda, recorte: "circulo", frase: "Comuns ou melhores", estrelas: 1 },
  geral5_raro: { cores: ["#2fd3c4", "#0c6f86", "#062a45"], tinta: "#b9fff0", simbolo: gema, recorte: "hexagono", frase: "Só raras ou melhores", estrelas: 2 },
  geral5_epico: { cores: ["#c07bff", "#6b2ad3", "#210a56"], tinta: "#f6cfff", simbolo: cometa, recorte: "losango", frase: "Só épicas ou lendárias", estrelas: 3 },
  geral5_lendario: { cores: ["#6e4a0c", "#231705", "#050301"], tinta: "#ffd45e", simbolo: coroa, recorte: "circulo", frase: "Todas lendárias", estrelas: 4 },
};
export const temaDaRaridade = (tipo?: TipoPacote) => (tipo ? RARIDADES[tipo] : undefined);

/** Endereços com tema próprio (para o teste conferir). */
export const ALBUNS_COM_TEMA = Object.keys(TEMAS);

export const Simbolo = ({ tema, className }: { tema: TemaPacote; className?: string }) => (
  <svg viewBox="-12 -12 24 24" className={className} aria-hidden>
    {tema.marca ?? tema.simbolo}
  </svg>
);
