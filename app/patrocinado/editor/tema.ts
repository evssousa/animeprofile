// Tema do editor do cliente [SITE]: animeprofile (claro e escuro pelos tokens do app.css).
export const TEMA = {
  vars: { "--pe-acc": "var(--brand)", "--pe-suave": "var(--ink-soft)" } as Record<string, string>,
  caixa: "rounded-xl border border-line bg-surface transition-shadow focus-within:ring-2 focus-within:ring-link/40",
  barra: "sticky top-[var(--altura-topo)] z-10 flex flex-wrap items-center gap-x-0.5 gap-y-1 rounded-t-xl border-b border-line bg-surface/95 px-2 py-1.5 backdrop-blur",
  botao: (ativo: boolean) =>
    `grid size-11 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors duration-100 hover:bg-sunken hover:text-ink focus-visible:ring-2 focus-visible:ring-link/60 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 sm:size-8 ${ativo ? "bg-brand-soft !text-brand dark:!text-glow" : ""}`,
  divisor: "mx-0.5 h-5 w-px shrink-0 bg-line max-sm:hidden",
  previa: (ativo: boolean) =>
    `ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-8 ${ativo ? "border-brand bg-brand text-white" : "border-brand text-brand hover:bg-brand-soft dark:text-glow"}`,
  painel: "pe-entra flex flex-col gap-3 border-b border-line bg-sunken/60 px-3 py-3",
  rotuloPainel: "text-xs font-bold tracking-wider text-ink-soft uppercase",
  campo: "h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base focus:ring-2 focus:ring-link/40 focus:outline-none sm:h-9 sm:text-sm",
  acao: "inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:brightness-110 sm:min-h-9",
  acaoSec: "inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-3 text-sm font-semibold hover:bg-sunken sm:min-h-9",
  faixaLink: "flex flex-wrap items-center gap-2 border-b border-line bg-sunken/40 px-3 py-1.5 text-xs",
  folha: "prose-ap min-h-[360px] max-w-none px-4 py-4 focus:outline-none sm:px-6 sm:py-5",
  status: "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-b-xl border-t border-line bg-sunken/50 px-3 py-2 text-xs text-ink-soft tabular-nums",
  ok: "text-ok",
  alerta: "font-semibold text-warn",
  aviso: "border-t border-line bg-warn-soft px-3 py-2 text-sm text-warn",
  miniatura: "relative overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-brand/60 focus-visible:ring-2 focus-visible:ring-link/60 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
  selo: "absolute top-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white",
  seloVideo: "absolute bottom-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white",
  menuNo: "absolute top-2 right-2 z-10 flex gap-0.5 rounded-lg border border-line bg-surface/95 p-1 shadow-[0_8px_24px_-12px_rgba(0,0,0,.35)]",
  legenda: "mt-1.5 text-[0.8rem] text-ink-soft",
  dica: "text-xs text-ink-soft",
  linkDica: "font-semibold text-brand underline underline-offset-4 dark:text-glow",
};
