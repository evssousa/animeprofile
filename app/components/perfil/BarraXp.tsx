// Barra de nível e XP no cabeçalho do perfil. Só o dono vê: o XP vem da sessão no navegador, então o HTML do servidor
// (igual para todos, cacheado) não leva esse dado. Para os outros e para visitantes, não renderiza nada.
import { Sparkles } from "lucide-react";
import { useViewer } from "~/components/layout/UserMenu";

const fmt = new Intl.NumberFormat("pt-BR");

export function BarraXp({ username }: { username: string }) {
  const v = useViewer();
  if (v.fase !== "pronto" || v.username?.toLowerCase() !== username || !v.economia) return null;
  const { nivel, xp, xpProximo } = v.economia;
  const pct = Math.min(100, Math.round((xp / Math.max(1, xpProximo)) * 100));
  return (
    <div className="mt-4 max-w-md">
      <div className="flex items-baseline justify-between gap-3 text-[0.85rem]">
        <span className="inline-flex items-center gap-1.5 font-extrabold">
          <Sparkles className="size-4 text-brand dark:text-glow" aria-hidden /> Nível {nivel}
        </span>
        <span className="text-ink-soft tabular-nums">
          {fmt.format(xp)} / {fmt.format(xpProximo)} XP
        </span>
      </div>
      <div
        className="mt-1.5 h-3 overflow-hidden rounded-full bg-sunken ring-1 ring-line ring-inset"
        role="progressbar"
        aria-label={`Progresso para o nível ${nivel + 1}`}
        aria-valuemin={0}
        aria-valuemax={xpProximo}
        aria-valuenow={xp}
      >
        <div className="h-full rounded-full bg-gradient-to-r from-brand to-[#f2a14e] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.max(pct, xp > 0 ? 4 : 0)}%` }} />
      </div>
      <p className="mt-1 text-[0.75rem] text-ink-soft">{fmt.format(Math.max(0, xpProximo - xp))} XP para o nível {nivel + 1}</p>
    </div>
  );
}
