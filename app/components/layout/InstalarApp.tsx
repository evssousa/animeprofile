// "Instalar o app": linha no menu da conta e na gaveta do menu (saiu do topo a pedido do dono, 2026-12-30). Só aparece quando o navegador oferece a instalação
// (ou no Safari do iPhone, onde leva a /como-instalar); some depois de instalar ou de recusar.
import { Link } from "react-router";
import { Download } from "lucide-react";
import { instalarApp, useOfertaInstalar } from "~/lib/pwa";

/** Linha do menu da conta (o do avatar, no topo). */
export function InstalarConta({ className, onNavigate }: { className: string; onNavigate?: () => void }) {
  const oferta = useOfertaInstalar();
  if (oferta === "nenhuma") return null;
  const conteudo = (
    <>
      <Download className="size-[18px] shrink-0 text-ink-soft" aria-hidden /> Instalar o app
    </>
  );
  return oferta === "ios" ? (
    <Link to="/como-instalar" role="menuitem" onClick={onNavigate} className={className}>{conteudo}</Link>
  ) : (
    <button type="button" role="menuitem" onClick={() => (onNavigate?.(), void instalarApp())} className={className}>{conteudo}</button>
  );
}

/** Linha da gaveta do menu (abaixo de 1280 px). */
export function InstalarGaveta({ onNavigate }: { onNavigate: () => void }) {
  const oferta = useOfertaInstalar();
  if (oferta === "nenhuma") return null;
  const classes = "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink/85 hover:bg-sunken";
  return oferta === "ios" ? (
    <Link to="/como-instalar" onClick={onNavigate} className={classes}>
      <Download className="size-[18px] text-ink-soft" aria-hidden /> Instalar o app
    </Link>
  ) : (
    <button
      type="button"
      onClick={() => {
        onNavigate();
        void instalarApp();
      }}
      className={classes}
    >
      <Download className="size-[18px] text-ink-soft" aria-hidden /> Instalar o app
    </button>
  );
}
