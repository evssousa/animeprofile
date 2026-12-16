// Botão de ação pago, no fim da matéria do anunciante.
import { ExternalLink } from "lucide-react";
import { BOTAO_MARCA } from "~/components/base";

export function BotaoAnunciante({ url, label }: { url: string; label: string }) {
  return (
    <aside className="mt-8 flex flex-col items-start gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card">
      <p className="text-[11px] font-bold tracking-[0.18em] text-ink-soft uppercase">Link do anunciante</p>
      <a href={url} target="_blank" rel="sponsored noopener" className={`${BOTAO_MARCA} w-full sm:w-auto`}>
        {label}
        <ExternalLink className="size-4 shrink-0" aria-hidden />
      </a>
    </aside>
  );
}
