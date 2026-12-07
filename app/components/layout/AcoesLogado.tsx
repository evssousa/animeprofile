// Ações do topo de quem está logado, como no site antigo: Check-in do dia, Mensagens e Notificações (sino com painel).
// O HTML público não leva nada disto (só depois de o navegador saber que há sessão), então não vira link indexável.
// Saldos (AP Coins, Rubis) e nível voltam com a economia; hoje não há dado e nunca mostramos "0" falso.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { Bell } from "lucide-react";
import { LinhaAviso, marcarNoServidor } from "~/components/notificacoes/avisos";
import { HEADER_ACOES } from "~/lib/nav";
import type { Aviso } from "~/server/notificacoes/notificacoes.server";
import { useMarcador } from "~/lib/use-marcador";
import { PontoPrevia } from "./SeloPrevia";
import { useSistemas, useViewer } from "./UserMenu";

const botao = "grid size-10 place-items-center rounded-full text-ink-soft hover-soft hover:text-ink focus-visible:bg-sunken sm:size-11";

function Sino() {
  const v = useViewer();
  const [aberto, setAberto] = useState(false);
  const [naoLidas, setNaoLidas] = useState<number | null>(null);
  const [avisos, setAvisos] = useState<Aviso[] | "erro" | null>(null);
  const { pathname } = useLocation();
  const raiz = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const inicial = v.fase === "pronto" ? v.economia?.naoLidas ?? 0 : 0;
  const total = naoLidas ?? inicial;

  useEffect(() => setAberto(false), [pathname]);

  // A contagem se atualiza a cada 60 s, só com a aba visível, e ao voltar para a aba.
  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/eu/notificacoes?contagem=1", { credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { naoLidas?: number } | null) => typeof j?.naoLidas === "number" && setNaoLidas(j.naoLidas))
        .catch(() => {});
    };
    const t = setInterval(atualizar, 60_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, []);

  const carregar = () => {
    setAvisos(null);
    fetch("/api/eu/notificacoes?limite=8", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("falhou"))))
      .then((j: { avisos: Aviso[]; naoLidas: number }) => {
        setAvisos(j.avisos);
        setNaoLidas(j.naoLidas);
      })
      .catch(() => setAvisos("erro"));
  };

  useEffect(() => {
    if (!aberto) return;
    carregar();
    titulo.current?.focus();
    const fora = (e: MouseEvent) => !raiz.current?.contains(e.target as Node) && setAberto(false);
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
        gatilho.current?.focus();
      }
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  async function abrir(a: Aviso) {
    if (a.lida) return;
    setAvisos((l) => (Array.isArray(l) ? l.map((x) => (x.id === a.id ? { ...x, lida: true } : x)) : l));
    const n = await marcarNoServidor({ ids: [a.id] });
    if (n !== null) setNaoLidas(n);
  }
  async function marcarTodas() {
    setAvisos((l) => (Array.isArray(l) ? l.map((x) => ({ ...x, lida: true })) : l));
    const n = await marcarNoServidor({ todas: true });
    if (n !== null) setNaoLidas(n);
  }

  return (
    <div ref={raiz} className="relative">
      <button ref={gatilho} type="button" aria-label={total > 0 ? `Notificações (${total} não lidas)` : "Notificações"} aria-haspopup="dialog" aria-expanded={aberto} aria-controls="painel-notificacoes" onClick={() => setAberto((a) => !a)} className={`${botao} relative`}>
        <Bell className="size-5" aria-hidden />
        {total > 0 && (
          <span aria-hidden className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[0.65rem] font-bold text-white ring-2 ring-paper">
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>
      {aberto && (
        <div
          id="painel-notificacoes"
          role="dialog"
          aria-labelledby="titulo-notificacoes"
          className="absolute top-[calc(100%+8px)] right-0 z-40 w-[min(22.5rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-[0_20px_50px_-20px_rgba(0,0,0,.35)]"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 id="titulo-notificacoes" ref={titulo} tabIndex={-1} className="text-[0.95rem] font-bold outline-none">
              Notificações
            </h2>
            {total > 0 && (
              <button type="button" onClick={marcarTodas} className="text-[0.8rem] font-semibold text-link hover:underline">
                Marcar todas como lidas
              </button>
            )}
          </div>
          {avisos === null ? (
            <div className="space-y-3 p-4" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-xl bg-sunken motion-reduce:animate-none" />
              ))}
            </div>
          ) : avisos === "erro" ? (
            <div className="px-6 py-8 text-center">
              <p className="font-semibold">Não deu para carregar.</p>
              <button type="button" onClick={carregar} className="mt-2 text-[0.9rem] font-semibold text-link hover:underline">
                Tentar de novo
              </button>
            </div>
          ) : avisos.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <Bell className="mx-auto size-10 text-ink-soft/40" aria-hidden />
              <p className="mt-3 font-semibold">Nenhuma notificação ainda</p>
              <p className="mt-1 text-[0.85rem] text-ink-soft">Curtidas, respostas e avisos aparecem aqui.</p>
            </div>
          ) : (
            <ul className="max-h-[min(24rem,60dvh)] divide-y divide-line overflow-y-auto">
              {avisos.map((a) => (
                <li key={a.id}>
                  <LinhaAviso a={a} onAbrir={abrir} />
                </li>
              ))}
            </ul>
          )}
          <Link to="/notificacoes" className="block border-t border-line px-4 py-3 text-center text-[0.85rem] font-semibold text-link hover:bg-sunken">
            Ver todas
          </Link>
        </div>
      )}
    </div>
  );
}

export function AcoesLogado() {
  const { logado } = useMarcador();
  const v = useViewer();
  const sistema = useSistemas();
  const checkinPendente = v.fase === "pronto" && v.economia?.checkinDisponivel === true;
  if (!logado) return null;
  return (
    <div className="flex items-center gap-0.5 sm:gap-1">
      {HEADER_ACOES.filter((a) => sistema(a.sistema).visivel).map((a) =>
        a.to ? (
          <Link key={a.id} to={a.to} aria-label={a.id === "checkin" && checkinPendente ? `${a.label} (disponível)` : a.label} title={a.label} className={`${botao} relative`}>
            <a.icon className="size-5" aria-hidden />
            {sistema(a.sistema).previa && <PontoPrevia />}
            {a.id === "checkin" && checkinPendente && <span aria-hidden className="absolute top-2 right-2 size-2.5 rounded-full bg-brand ring-2 ring-paper" />}
          </Link>
        ) : (
          <Sino key={a.id} />
        ),
      )}
    </div>
  );
}
