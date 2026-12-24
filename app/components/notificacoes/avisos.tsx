// Peças comuns dos avisos (painel do sino e página /notificacoes): ícone por tipo, "há 2 h" e a linha do aviso.
import { Link } from "react-router";
import { Album, Award, Bell, Coins, Flame, MessageCircle, Sparkles } from "lucide-react";
import type { Aviso } from "~/server/notificacoes/notificacoes.server";

export function IconeAviso({ tipo }: { tipo: string }) {
  const c = "size-4";
  if (tipo.startsWith("album_near_complete")) return <Album className={c} aria-hidden />;
  if (tipo === "level_reward" || tipo.startsWith("album_")) return <Coins className={c} aria-hidden />;
  if (tipo === "missao_pronta") return <Award className={c} aria-hidden />;
  if (tipo.startsWith("checkin")) return <Flame className={c} aria-hidden />;
  if (tipo.includes("blog")) return <Sparkles className={c} aria-hidden />;
  if (tipo.includes("comment") || tipo.includes("comentario") || tipo.includes("reply")) return <MessageCircle className={c} aria-hidden />;
  return <Bell className={c} aria-hidden />;
}

export function haQuanto(iso: string, agora = Date.now()) {
  const min = Math.max(0, Math.floor((agora - Date.parse(iso)) / 60_000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return d < 30 ? `há ${d} ${d === 1 ? "dia" : "dias"}` : new Date(iso).toLocaleDateString("pt-BR");
}

/** Uma linha de aviso: clicar marca como lido e abre o endereço (se houver). */
export function LinhaAviso({ a, onAbrir, lg = false }: { a: Aviso; onAbrir: (a: Aviso) => void; lg?: boolean }) {
  const corpo = (
    <>
      <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${a.lida ? "bg-sunken text-ink-soft" : "bg-gradient-brand"}`}>
        <IconeAviso tipo={a.tipo} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[0.875rem] ${lg ? "" : "line-clamp-2"} ${a.lida ? "" : "font-semibold"}`}>{a.mensagem}</span>
        <span className="block text-[0.75rem] text-ink-soft">{haQuanto(a.quando)}</span>
      </span>
      {!a.lida && <span aria-label="Não lida" className="mt-2 size-2 shrink-0 rounded-full bg-brand" />}
    </>
  );
  const cls = `flex min-h-16 w-full items-start gap-3 px-4 py-3 text-left hover:bg-sunken ${a.lida ? "" : "bg-brand-soft/50"}`;
  return a.link ? (
    <Link to={a.link} onClick={() => onAbrir(a)} className={cls}>
      {corpo}
    </Link>
  ) : (
    <button type="button" onClick={() => onAbrir(a)} className={cls}>
      {corpo}
    </button>
  );
}

export async function marcarNoServidor(corpo: { ids?: string[]; todas?: boolean }): Promise<number | null> {
  try {
    const r = await fetch("/api/eu/notificacoes", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    return r.ok ? ((await r.json()) as { naoLidas: number }).naoLidas : null;
  } catch {
    return null;
  }
}
