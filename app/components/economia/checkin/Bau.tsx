// Baú do dia em SVG: a cor segue o nível; "tremendo" e "aberto" são as duas animações do resgate.
import type { NivelBau } from "~/lib/economia/regras";

const COR: Record<NivelBau, string> = {
  comum: "text-ink-soft",
  bom: "text-info",
  incomum: "text-ok",
  raro: "text-[#7c5ce6] dark:text-[#c8b6ff]",
  lendario: "text-coin drop-shadow-[0_0_18px_rgba(255,179,48,.55)]",
};

export function Bau({ nivel, fase, className = "size-20" }: { nivel: NivelBau; fase: "fechado" | "tremendo" | "aberto"; className?: string }) {
  return (
    <span className={`inline-block ${COR[nivel]}`} aria-hidden>
      <svg viewBox="0 0 64 64" className={`${className} ${fase === "tremendo" ? "animate-[ap-bau-tremer_500ms_ease-in-out] motion-reduce:animate-none" : ""}`}>
        <rect x="8" y="28" width="48" height="28" rx="5" fill="currentColor" />
        <rect x="8" y="37" width="48" height="4" fill="black" opacity=".18" />
        <g style={{ transformOrigin: "8px 28px", transformBox: "view-box" }} className={fase === "aberto" ? "animate-[ap-bau-tampa_280ms_cubic-bezier(.2,.9,.3,1.3)_forwards] motion-reduce:animate-none" : ""}>
          <path d="M8 28v-6a12 10 0 0 1 12-10h24a12 10 0 0 1 12 10v6z" fill="currentColor" />
          <path d="M14 20h36" stroke="white" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
        </g>
        <rect x="28" y="30" width="8" height="10" rx="2" fill="var(--coin)" />
      </svg>
    </span>
  );
}
