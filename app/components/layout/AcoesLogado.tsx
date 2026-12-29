// Ações do topo de quem está logado, como no site antigo: Check-in do dia, Mensagens e Notificações (sino com painel).
// O HTML público não leva nada disto (só depois de o navegador saber que há sessão), então não vira link indexável.
// Saldos (AP Coins, Rubis) e nível voltam com a economia; hoje não há dado e nunca mostramos "0" falso.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { Bell } from "lucide-react";
import { definirContagem, useContagemMensagens } from "~/components/mensagens/contagem";
import { ItemAviso, marcarNoServidor } from "~/components/notificacoes/avisos";
import { HEADER_ACOES } from "~/lib/nav";
import { agrupar, type Aviso, type Grupo } from "~/lib/notificacoes";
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
        .then((j: { naoLidas?: number; mensagens?: number } | null) => {
          if (typeof j?.naoLidas === "number") setNaoLidas(j.naoLidas);
          if (typeof j?.mensagens === "number") definirContagem(j.mensagens);
        })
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
    fetch("/api/eu/notificacoes?limite=16", { credentials: "same-origin" })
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

  async function abrir(g: Grupo) {
    const ids = g.avisos.filter((a) => !a.lida).map((a) => a.id);
    if (!ids.length) return;
    setAvisos((l) => (Array.isArray(l) ? l.map((x) => (ids.includes(x.id) ? { ...x, lida: true } : x)) : l));
    const n = await marcarNoServidor({ ids });
    if (n !== null) setNaoLidas(n);
  }
  async function marcarTodas() {
    setAvisos((l) => (Array.isArray(l) ? l.map((x) => ({ ...x, lida: true })) : l));
    const n = await marcarNoServidor({ todas: true });
    if (n !== null) setNaoLidas(n);
  }

  return (
    <div ref={raiz} className="sm:relative">{/* no celular a janela se alinha ao topo inteiro, não ao sino: sem isso ela sai da tela */}
      <button ref={gatilho} type="button" aria-label={total > 0 ? `Notificações (${total} não lidas)` : "Notificações"} aria-haspopup="dialog" aria-expanded={aberto} aria-controls="painel-notificacoes" onClick={() => setAberto((a) => !a)} className={`${botao} relative`}>
        <Bell className="size-5" aria-hidden />
        {total > 0 && (
          <span aria-hidden className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[0.7rem] font-bold text-white ring-2 ring-paper">
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>
      {aberto && (
        <div
          id="painel-notificacoes"
          role="dialog"
          aria-labelledby="titulo-notificacoes"
          className="absolute top-[calc(100%+8px)] right-0 z-40 w-[26rem] max-sm:inset-x-3 max-sm:w-auto overflow-hidden rounded-[26px] bg-surface text-ink shadow-[0_26px_70px_rgb(0_0_0/0.5)] ring-1 ring-line"
        >
          <div className="flex items-center justify-between px-4.5 pt-3 pb-1">
            <h2 id="titulo-notificacoes" ref={titulo} tabIndex={-1} className="font-display text-xl font-bold outline-none">
              Notificações
            </h2>
            {total > 0 && (
              <button type="button" onClick={marcarTodas} className="min-h-10 text-sm font-semibold text-link hover:underline">
                Marcar tudo como lido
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
              <p className="mt-3 font-semibold">Nada por aqui ainda</p>
              <p className="mt-1 text-[0.85rem] text-ink-soft">Siga um anime para receber o aviso do próximo episódio.</p>
            </div>
          ) : (
            <ul className="max-h-[min(27rem,62dvh)] overflow-y-auto px-2 py-1">
              {agrupar(avisos).slice(0, 8).map((g) => (
                <ItemAviso key={g.chave} g={g} agora={Date.now()} onAbrir={abrir} curto />
              ))}
            </ul>
          )}
          <Link to="/notificacoes" className="block px-4 py-3.5 text-center text-[0.95rem] font-semibold text-link hover:bg-sunken">
            Ver todas
          </Link>
        </div>
      )}
    </div>
  );
}

/** O ícone de Mensagens com o mesmo selo do sino: conversas com novidade mais pedidos. */
function IconeMensagens({ a, previa }: { a: (typeof HEADER_ACOES)[number]; previa: boolean }) {
  const v = useViewer();
  const total = useContagemMensagens(v.fase === "pronto" ? (v.mensagens ?? 0) : 0);
  const rotulo = total > 0 ? `${a.label} (${total} não lidas)` : a.label;
  return (
    <Link to={a.to!} aria-label={rotulo} title={a.label} className={`${botao} relative`}>
      <a.icon className="size-5" aria-hidden />
      {total > 0 ? (
        <span aria-hidden className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[0.7rem] font-bold text-white ring-2 ring-paper">
          {total > 9 ? "9+" : total}
        </span>
      ) : previa && <PontoPrevia />}
    </Link>
  );
}

export function AcoesLogado() {
  const { logado } = useMarcador();
  const sistema = useSistemas();
  if (!logado) return null;
  return (
    <div className="flex items-center gap-0.5 sm:gap-1">
      {HEADER_ACOES.filter((a) => sistema(a.sistema).visivel).map((a) =>
        a.to ? (
          <IconeMensagens key={a.id} a={a} previa={sistema(a.sistema).previa} />
        ) : (
          <Sino key={a.id} />
        ),
      )}
    </div>
  );
}
