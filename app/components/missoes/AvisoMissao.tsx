// Faixa flutuante "Missão completa: ... · Resgatar" (5 s). Montada uma vez na raiz; quem completa chama `avisarMissao`.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Award } from "lucide-react";
import { ouvirMissao } from "~/lib/missoes/aviso";

export function AvisoMissao() {
  const [aviso, setAviso] = useState<{ id: number; titulo: string; mais: number } | null>(null);
  useEffect(() => ouvirMissao((t) => setAviso({ id: Date.now(), titulo: t[0], mais: t.length - 1 })), []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(t);
  }, [aviso]);
  if (!aviso) return null;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 lg:bottom-6">
      <Link
        key={aviso.id}
        to="/missoes"
        className="pointer-events-auto inline-flex h-11 max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-coin/40 bg-surface px-4 text-[0.85rem] font-semibold shadow-card motion-safe:animate-[ap-pop_150ms_ease-out]"
      >
        <Award className="size-4 shrink-0 text-coin" aria-hidden />
        <span className="truncate">
          Missão completa: {aviso.titulo}
          {aviso.mais > 0 ? ` e mais ${aviso.mais}` : ""}
        </span>
        <span className="shrink-0 text-coin">· Resgatar</span>
      </Link>
    </div>
  );
}
