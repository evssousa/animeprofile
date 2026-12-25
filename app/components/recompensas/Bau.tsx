// O baú das recompensas (check-in e missões), desenhado por nós em SVG: fechado (dá uns pulinhos) e aberto (moedas e cristais de XP).
// Só mostra o que o baú dá de verdade: AP Coins e XP. As cores são fixas de propósito: a cena é a mesma no tema claro e no escuro.
import { useId, type ReactNode } from "react";

/** Moeda de AP. Decorativa: escreva "AP" ou use texto para leitor de tela ao lado. */
export const Moeda = ({ className = "size-[1em]" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={`inline-block shrink-0 ${className}`} aria-hidden>
    <circle cx="12" cy="12" r="11" fill="#e08a12" />
    <circle cx="12" cy="11.3" r="10.3" fill="#ffc83f" />
    <circle cx="12" cy="11.3" r="7.6" fill="#f5a623" />
    <path d="M12 5.600l1.700 3.700 4 .5-3 2.700.8 4L12 14.500l-3.500 2 .8-4-3-2.700 4-.5z" fill="#fff3c4" />
  </svg>
);

const MoedaSolta = ({ x, y, r, g = 0 }: { x: number; y: number; r: number; g?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${g})`}>
    <circle r={r} cy={r * 0.12} fill="#b56a0a" />
    <circle r={r} fill="#ffc83f" />
    <circle r={r * 0.72} fill="#f2a01f" />
    <path transform={`scale(${r / 13})`} d="M0-7l2 4.400 4.800.6-3.600 3.200 1 4.800L0 3.600-4.200 6l1-4.800L-6.800-2l4.800-.6z" fill="#fff3c4" />
  </g>
);

const Gema = ({ x, y, g, atraso }: { x: number; y: number; g: number; atraso: number }) => (
  <g className="bau-sobe" style={{ animationDelay: `${atraso}s` }}>
    <g transform={`translate(${x} ${y}) rotate(${g})`}>
      <path d="M-20-30H20L34-10 0 34-34-10Z" fill="#4f7df0" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
      <path d="M-20-30L-13-10H-34Z M20-30L13-10H34Z" fill="#2f55c4" />
      <path d="M-20-30H20L13-10H-13Z" fill="#a9c6ff" />
      <path d="M-13-10H13L0 34Z" fill="#7ea6ff" />
    </g>
  </g>
);

const Brilho = ({ x, y, s, atraso = 0 }: { x: number; y: number; s: number; atraso?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path className="bau-brilha" style={{ animationDelay: `${atraso}s` }} d="M0-1Q.16-.16 1 0 .16.16 0 1-.16.16-1 0-.16-.16 0-1Z" fill="#ffe9ae" />
  </g>
);

const Fecho = ({ y, ouro }: { y: number; ouro: string }) => (
  <>
    <path d={`M134 ${y - 22}h52a7 7 0 017 7v28q0 24-33 34q-33-10-33-34v-28a7 7 0 017-7z`} fill={ouro} stroke="#a7610b" strokeWidth="3" />
    <circle cx="160" cy={y + 6} r="19" fill="#a7610b" />
    <image href="/logo-192.png" x="142" y={y - 12} width="36" height="36" style={{ clipPath: "circle(50%)" }} />
  </>
);

const PREGOS = [[80, 160], [83, 194], [85, 236], [240, 160], [237, 194], [235, 236]];
const MONTE = [[70, 126, 15, 0], [100, 118, 17, 20], [132, 124, 16, -12], [160, 114, 19, 8], [192, 123, 16, 30], [222, 117, 17, -20], [250, 127, 14, 10], [116, 134, 14, 0], [204, 134, 14, 0], [84, 138, 13, 0], [238, 138, 13, 9], [146, 136, 14, 0], [176, 136, 14, 14]];

export function Bau({ aberto = false, className = "" }: { aberto?: boolean; className?: string }) {
  const id = useId().replace(/[^\w-]/g, "");
  const u = (n: string) => `url(#${id}${n})`;
  const grad = (n: string, cores: [number, string][], deLado = false) => (
    <linearGradient id={id + n} x2={deLado ? "1" : "0"} y2={deLado ? "0" : "1"}>
      {cores.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  );
  const corpo = (
    <>
      <path d="M42 142H278L268 236Q267 246 257 246H63Q53 246 52 236Z" fill={u("mad")} />
      <path d="M47 176H273M49.500 208H270.500" stroke="#5d1216" strokeWidth="3" opacity=".6" />
      <path d="M50 180H270M52 212H268" stroke="#ff8d7c" strokeWidth="2" opacity=".25" />
      <path d="M50 226H270L268 236Q267 246 257 246H63Q53 246 52 236Z" fill={u("our")} />
      <path d="M66 142h26l4 104H72z M254 142h-26l-4 104h24z" fill={u("ouv")} />
      {PREGOS.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="4" fill="#a7610b" />
          <circle cx={x - 1} cy={y - 1} r="2" fill="#fff0bd" />
        </g>
      ))}
    </>
  );
  return (
    <svg viewBox={aberto ? "0 -40 320 310" : "0 20 320 250"} className={`block overflow-visible ${className}`} aria-hidden>
      <defs>
        {grad("mad", [[0, "#d9493d"], [1, "#7c1a1d"]])}
        {grad("tam", [[0, "#f1695a"], [0.55, "#cf4136"], [1, "#982522"]])}
        {grad("our", [[0, "#ffe9a3"], [0.5, "#ffbe3b"], [1, "#c87a10"]])}
        {grad("ouv", [[0, "#d98d18"], [0.4, "#ffe08a"], [1, "#d98d18"]], true)}
        {grad("den", [[0, "#3c0d14"], [1, "#e98a2a"]])}
        <linearGradient id={`${id}luz`} x2="0" y1="1" y2="0">
          <stop stopColor="#fff6cf" />
          <stop offset=".4" stopColor="#ffd35c" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffd35c" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="250" rx="138" ry="15" opacity=".4" />
      {aberto ? (
        <>
          <path d="M40 118L58 46Q61 34 74 34H246Q259 34 262 46L280 118Z" fill={u("den")} stroke="#c23d33" strokeWidth="9" strokeLinejoin="round" />
          <path d="M36 118L54 44Q58 29 74 29H246Q262 29 266 44L284 118" fill="none" stroke={u("our")} strokeWidth="6" strokeLinejoin="round" />
          <path d="M58 132L6-40H314L262 132Z" fill={u("luz")} />
          <Gema x={88} y={66} g={-16} atraso={0.15} />
          <Gema x={232} y={66} g={16} atraso={0.25} />
          <g className="bau-sobe">
            <MoedaSolta x={160} y={40} r={44} />
          </g>
          <g className="bau-sobe">
            {MONTE.map(([x, y, r, g]) => (
              <MoedaSolta key={`${x}-${y}`} x={x} y={y} r={r} g={g} />
            ))}
          </g>
          {corpo}
          <rect x="32" y="136" width="256" height="18" rx="7" fill={u("our")} stroke="#a7610b" strokeWidth="2.5" />
          <Fecho y={158} ouro={u("our")} />
          <g className="bau-sobe" style={{ animationDelay: "0.2s" }}>
            <MoedaSolta x={34} y={240} r={15} g={-14} />
            <MoedaSolta x={58} y={254} r={12} g={10} />
            <MoedaSolta x={286} y={244} r={16} g={16} />
            <MoedaSolta x={30} y={34} r={11} g={20} />
            <MoedaSolta x={296} y={14} r={13} g={-20} />
          </g>
          <Brilho x={22} y={84} s={15} />
          <Brilho x={300} y={84} s={18} atraso={0.7} />
        </>
      ) : (
        <>
          <g className="bau-pula">
            {corpo}
            <path d="M34 138V104Q34 48 92 48H228Q286 48 286 104V138Z" fill={u("tam")} />
            <path d="M50 98Q54 62 94 60H226" stroke="#ffb3a6" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".55" />
            <path d="M36 96H284" stroke="#8a1f1f" strokeWidth="3" opacity=".55" />
            <path d="M64 138V96Q64 62 84 48.500Q96 47 106 48Q90 64 90 96V138Z M256 138V96Q256 62 236 48.500Q224 47 214 48Q230 64 230 96V138Z" fill={u("ouv")} />
            <rect x="28" y="128" width="264" height="20" rx="7" fill={u("our")} stroke="#a7610b" strokeWidth="2.5" />
            <Fecho y={140} ouro={u("our")} />
          </g>
          <Brilho x={36} y={60} s={15} />
          <Brilho x={288} y={40} s={20} atraso={0.8} />
          <Brilho x={300} y={178} s={11} atraso={1.4} />
          <Brilho x={20} y={190} s={10} atraso={1.9} />
        </>
      )}
    </svg>
  );
}

/** Fundo da cena: vermelho com raios; `aberta` esquenta a luz. O texto dentro é sempre claro. */
export const Cena = ({ aberta = false, className = "", children, ...resto }: { aberta?: boolean; className?: string; children: ReactNode; "aria-label"?: string }) => (
  <section {...resto} className={`cena ${aberta ? "cena--aberta" : ""} ${className}`}>
    {children}
  </section>
);

/** Botão dourado: nas telas de recompensa, dourado quer dizer "pegue seu prêmio". */
export const BOTAO_OURO = "botao-ouro inline-flex items-center justify-center gap-2 font-display font-bold disabled:opacity-70";
