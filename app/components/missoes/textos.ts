// Textos da tela de missões: contador por tipo e tempo restante.
import type { MissaoVista } from "~/server/missoes/estado.server";

/** "1/2", "Nível 3 de 5", "12 de 30 dias". */
export function contador(m: Pick<MissaoVista, "evento" | "progresso" | "meta">): string {
  if (m.evento === "nivel") return `Nível ${m.progresso} de ${m.meta}`;
  if (m.evento === "sequencia") return `${m.progresso} de ${m.meta} dias`;
  return `${m.progresso}/${m.meta}`;
}

/** "2 d 4 h", "3 h 42 min", "12 min 05 s". */
export function tempoRestante(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const min = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${String(min).padStart(2, "0")} min`;
  return `${min} min ${String(s % 60).padStart(2, "0")} s`;
}
