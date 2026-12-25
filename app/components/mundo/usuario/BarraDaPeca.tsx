// A barra escura sobre o palco: o móvel na mão, o móvel escolhido no quarto ou o que está sendo visto na loja, com as ações dele.
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function Acao({ rotulo, icone: Icone, onClick, ativo = false }: { rotulo: string; icone: LucideIcon; onClick: () => void; ativo?: boolean }) {
  return (
    <button type="button" title={rotulo} aria-label={rotulo} aria-pressed={ativo || undefined} onClick={onClick} className={`grid size-10 shrink-0 place-items-center rounded-full ${ativo ? "bg-white text-[#2a1f1c]" : "bg-white/15 hover:bg-white/25"}`}>
      <Icone className="size-[18px]" aria-hidden />
    </button>
  );
}

export function BarraDaPeca({ nome, detalhe, thumb, children }: { nome: string; detalhe?: ReactNode; thumb: string | null; children: ReactNode }) {
  return (
    <div className="absolute inset-x-3 bottom-3 z-10 mx-auto flex max-w-[400px] items-center gap-1.5 rounded-[20px] bg-[#2a1f1c] p-1.5 text-white shadow-lg xl:bottom-4.5">
      {thumb && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f6efe1]"><img src={thumb} alt="" className="size-9 object-contain" /></span>}
      <span className="min-w-0 flex-1 px-1">
        <b className="block truncate text-sm">{nome}</b>
        {detalhe && <span className="block truncate text-xs text-white/75">{detalhe}</span>}
      </span>
      {children}
    </div>
  );
}
