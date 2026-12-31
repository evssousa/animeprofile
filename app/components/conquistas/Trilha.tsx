// Uma trilha: medalhas do mesmo assunto, em degraus ligados por um traço que vai enchendo.
import type { CSSProperties } from "react";
import { falta, RARIDADE_MEDALHA, traco, type MedalhaVista, type TrilhaVista } from "~/lib/perfil/trilhas";
import { MedalhaEstado } from "./MedalhaEstado";

const n = (v: number) => v.toLocaleString("pt-BR");

function legenda(m: MedalhaVista, sessao: boolean, semNumero: boolean): string {
  if (m.estado === "tem") return m.reliquia ? "Relíquia" : semNumero ? "Ganha" : n(m.meta);
  if (m.estado === "pronta") return "Chegando";
  if (m.estado === "proxima" && sessao) return falta(m);
  return semNumero && m.meta === 1 ? "Para ganhar" : n(m.meta);
}

export function Trilha({ t, sessao, onAbrir }: { t: TrilhaVista; sessao: boolean; onAbrir: (m: MedalhaVista) => void }) {
  const solta = t.id === "avulsas";
  const qtd = t.medalhas.length;
  const inteira = solta || qtd >= 5;
  const estreita = !solta && qtd <= 2;
  const proxima = !solta && !estreita && sessao ? t.medalhas.find((m) => m.estado === "proxima") : undefined;
  const lado = inteira ? "sm:[--m:88px]" : "sm:[--m:78px]";
  return (
    <article aria-labelledby={`h-trilha-${t.id}`} className={`min-w-0 rounded-[20px] border border-line bg-surface px-3 pt-4 pb-[18px] shadow-card sm:rounded-[22px] sm:px-[22px] sm:pt-5 sm:pb-[22px] ${inteira ? "col-span-12" : estreita ? "col-span-6 lg:col-span-3" : "col-span-12 lg:col-span-6"}`}>
      <header className={`px-1 sm:px-0 ${estreita ? "" : "sm:flex sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-5"}`}>
        <h3 id={`h-trilha-${t.id}`} className="font-display text-xl leading-tight font-bold">{t.titulo}</h3>
        <p className="text-sm text-ink-soft">
          {t.resumo}
          {proxima && <>. Próxima: <b className="font-semibold text-ink">{proxima.nome}</b></>}
        </p>
      </header>
      <ul className={`mt-[18px] grid [--m:min(56px,15vw)] ${lado} ${solta ? "grid-cols-3 gap-x-1 gap-y-[18px] max-sm:[--m:64px] sm:grid-cols-(--n)" : "grid-cols-(--n)"}`} style={{ "--n": `repeat(${qtd}, minmax(0, 1fr))` } as CSSProperties}>
        {t.medalhas.map((m, i) => (
          <li key={m.id} className="relative text-center">
            {i > 0 && !solta && <span aria-hidden className="absolute top-[calc(var(--m)/2-3px)] right-1/2 h-1.5 w-full bg-[#e6e0e0] dark:bg-[#2c2a2b]"><span className="block h-full bg-[#eeb52f]" style={{ width: `${traco(t.medalhas[i - 1], m)}%` }} /></span>}
            <button type="button" onClick={() => onAbrir(m)} aria-label={`${m.nome}, ${RARIDADE_MEDALHA[m.raridade].toLowerCase()}. ${m.estado === "tem" ? "Ganha" : m.estado === "pronta" ? "Chega em até 10 minutos" : sessao ? `${n(m.valor)} de ${n(m.meta)}` : m.como}`} className="group relative z-[1] w-full rounded-[18px]">
              <MedalhaEstado m={m} className="mx-auto w-(--m) transition-transform group-hover:scale-106 motion-reduce:transform-none" />
              <span className={`mt-2 px-1 text-[13px] leading-tight font-semibold text-balance [overflow-wrap:anywhere] sm:block sm:text-sm ${solta ? "block" : "hidden"} ${m.estado === "longe" ? "text-ink-soft" : ""}`}>{m.nome}</span>
              <span className={`mt-1 block text-[13px] tabular-nums sm:mt-0.5 ${m.estado === "tem" || m.estado === "pronta" ? "font-semibold text-ok" : m.estado === "proxima" && sessao ? "font-bold text-coin" : "text-ink-soft"}`}>{legenda(m, sessao, solta || t.id === "nivel")}</span>
            </button>
          </li>
        ))}
      </ul>
    </article>
  );
}
