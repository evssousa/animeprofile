// Menu do usuário logado (por enquanto, só o administrador). O HTML do topo sai igual para todos (cache da CDN): estes
// blocos nascem escondidos e o CSS (`data-logado`, posto pelo script do <head> quando há o cookie marcador) os mostra.
// Quem está logado vem de GET /api/eu, perguntado só quando há o marcador.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Form, Link, useLocation, useRouteLoaderData } from "react-router";
import { ChevronDown, LogOut } from "lucide-react";
import { USER_MENU } from "~/lib/nav";
import { podeVer } from "~/lib/papeis";
import { clearSessionHint, SESSION_HINT, setPapeisAttr } from "~/lib/session-hint";
import { padroesPublicos, type SistemaId } from "~/lib/sistemas";
import { SeloPrevia } from "./SeloPrevia";

import type { PainelEquipe } from "~/routes/api.eu";
import type { EconomiaTopo } from "~/server/economia-topo.server";

export type Estado = { fase: "carregando" } | { fase: "pronto"; nome: string; inicial: string; papeis: string[]; username?: string | null; avatar?: string | null; painel?: PainelEquipe; economia?: EconomiaTopo; sistemasAdmin?: SistemaId[] } | { fase: "erro" };

// Uma consulta só para o topo e a gaveta.
let estado: Estado = { fase: "carregando" };
let iniciou = false;
const ouvintes = new Set<() => void>();
const publicar = (e: Estado) => {
  estado = e;
  ouvintes.forEach((f) => f());
};
const CARREGANDO: Estado = { fase: "carregando" };

function consultar() {
  // Entrou sem recarregar a página (login pela navegação do site): o script do <head> já rodou sem o marcador; refaz a marcação.
  if (!iniciou && typeof document !== "undefined" && !document.documentElement.dataset.logado && new RegExp(`(?:^|; )${SESSION_HINT}=`).test(document.cookie)) document.documentElement.dataset.logado = "1";
  if (iniciou || typeof document === "undefined" || !document.documentElement.dataset.logado) return;
  iniciou = true;
  buscar();
}

function buscar() {
  fetch("/api/eu", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j: { logado: boolean; nome?: string; inicial?: string; username?: string | null; avatar?: string | null; papeis?: string[]; painel?: PainelEquipe; economia?: EconomiaTopo; sistemasAdmin?: SistemaId[] }) => {
      if (j.logado) {
        setPapeisAttr(j.papeis ?? []); // confirma os papéis no <html> (o menu lateral acompanha)
        publicar({ fase: "pronto", nome: j.nome ?? "Conta", inicial: j.inicial ?? "?", papeis: j.papeis ?? [], username: j.username, avatar: j.avatar, painel: j.painel, economia: j.economia, sistemasAdmin: j.sistemasAdmin });
      } else {
        clearSessionHint(); // sessão vencida: volta ao "Entrar"
        publicar({ fase: "erro" });
      }
    })
    .catch(() => {
      delete document.documentElement.dataset.logado; // erro de rede: "Entrar" só nesta visita, sem apagar o cookie
      publicar({ fase: "erro" });
    });
}

/** Refaz a consulta (ex.: depois de resgatar o check-in, para o topo mostrar os saldos novos). Mantém o estado atual até a resposta. */
export function recarregarViewer() {
  if (typeof document === "undefined" || !document.documentElement.dataset.logado) return;
  iniciou = true;
  buscar();
}

export function useViewer(): Estado {
  const { pathname } = useLocation();
  useEffect(consultar, [pathname]); // a cada página: se o login aconteceu sem recarregar, a consulta começa agora
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => estado,
    () => CARREGANDO,
  );
}

/**
 * Quais sistemas aparecem nos menus (docs/plano-sistemas-interruptores.md). Devolve uma função: `sistema(id)` → { visivel, previa }.
 * Abertos a todos vêm do loader da raiz (igual para todos, o HTML não muda). Os "só para mim" só existem para o admin, montados
 * no navegador pelo /api/eu; no servidor e na hidratação o viewer ainda "carrega", então nunca saem no HTML. Chamar 1 vez por componente.
 */
export function useSistemas() {
  const raiz = useRouteLoaderData("root") as { sistemas?: SistemaId[] } | undefined;
  const v = useViewer();
  const publicos = raiz?.sistemas ?? padroesPublicos();
  const doAdmin = v.fase === "pronto" ? v.sistemasAdmin : undefined;
  return (id?: SistemaId): { visivel: boolean; previa: boolean } => {
    if (!id || publicos.includes(id)) return { visivel: true, previa: false };
    if (doAdmin?.includes(id)) return { visivel: true, previa: true };
    return { visivel: false, previa: false };
  };
}

const legenda = (v: { papeis: string[]; username?: string | null }) => (v.papeis.length ? "Equipe Anime Profile" : v.username ? `@${v.username}` : "Membro da comunidade");

const item = "flex h-10 max-lg:h-11 w-full items-center gap-3 rounded-xl px-3 text-[0.95rem] font-semibold hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none";

function Avatar({ inicial, tamanho, foto }: { inicial: string; tamanho: "g" | "p"; foto?: string | null }) {
  if (foto) {
    const lado = tamanho === "g" ? 40 : 36;
    // Largura e altura fixas (inclusive mínimas): dentro do flex a imagem não pode encolher para um lado só e virar oval.
    return <img src={foto} alt="" width={lado} height={lado} style={{ width: lado, height: lado, minWidth: lado, minHeight: lado }} className={`aspect-square max-w-none shrink-0 rounded-full bg-sunken object-cover ${tamanho === "g" ? "" : "ring-2 ring-brand/40"}`} />;
  }
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-brand font-extrabold text-brand-ink ${tamanho === "g" ? "size-10 text-[1.05rem]" : "size-9 text-[0.95rem] ring-2 ring-brand/40"}`} aria-hidden>
      {inicial}
    </span>
  );
}

function Itens({ papeis, onNavigate, refPrimeiro }: { papeis: string[]; onNavigate?: () => void; refPrimeiro?: React.Ref<HTMLAnchorElement> }) {
  const sistema = useSistemas();
  const blocos = USER_MENU.map((b) => ({ ...b, itens: b.itens.filter((i) => podeVer(i.papeis, papeis) && sistema(i.sistema).visivel) })).filter((b) => b.itens.length > 0);
  const linha = <div className="my-1 h-px bg-line" />;
  return (
    <>
      {linha}
      {blocos.map((bloco, bi) => {
        const equipe = bloco.itens.every((i) => i.papeis);
        return (
          <div key={bi} role="group" aria-label={bloco.titulo}>
            {bloco.titulo && <p aria-hidden className="px-3 pt-2.5 pb-1 text-[0.68rem] font-bold tracking-[0.12em] text-ink-soft uppercase">{bloco.titulo}</p>}
            {bloco.itens.map(({ label, to, icon: Icon, sistema: sid }, i) => (
              <Link key={label} to={to} role="menuitem" onClick={onNavigate} className={item} ref={bi === 0 && i === 0 ? refPrimeiro : undefined}>
                <Icon className={`size-[18px] shrink-0 ${equipe ? "text-brand dark:text-glow" : "text-ink-soft"}`} aria-hidden /> <span className="min-w-0 flex-1 truncate">{label}</span>
                {equipe && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[0.68rem] font-bold text-brand dark:text-glow">Equipe</span>}
                {sistema(sid).previa && <SeloPrevia />}
              </Link>
            ))}
            {bi < blocos.length - 1 && (equipe || bi === blocos.length - 2) && linha}
          </div>
        );
      })}
      {linha}
      <Form method="post" action="/sair" onSubmit={() => clearSessionHint()}>
        <button type="submit" role="menuitem" className={`${item} text-brand dark:text-glow`}>
          <LogOut className="size-[18px]" aria-hidden /> Sair
        </button>
      </Form>
    </>
  );
}

/** Topo: avatar (e nome, a partir de 1024 px) que abre o painel com "Administração" e "Sair". */
export function UserMenu() {
  const v = useViewer();
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();
  const raiz = useRef<HTMLDivElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const primeiro = useRef<HTMLAnchorElement>(null);

  useEffect(() => setAberto(false), [pathname]);
  useEffect(() => {
    if (!aberto) return;
    primeiro.current?.focus();
    const fora = (e: MouseEvent) => !raiz.current?.contains(e.target as Node) && setAberto(false);
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
        gatilho.current?.focus();
      }
      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
        e.preventDefault();
        const itens = [...(raiz.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
        const i = itens.indexOf(document.activeElement as HTMLElement);
        const alvo = e.key === "Home" ? 0 : e.key === "End" ? itens.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + itens.length) % itens.length;
        itens[alvo]?.focus();
      }
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  return (
    <div ref={raiz} className="relative hidden logado:flex!">
      {v.fase === "pronto" ? (
        <>
          <button
            ref={gatilho}
            type="button"
            aria-haspopup="menu"
            aria-expanded={aberto}
            aria-controls="menu-usuario"
            aria-label="Menu da conta"
            onClick={() => setAberto((a) => !a)}
            className="flex size-11 items-center gap-2.5 rounded-full hover-soft xl:h-11 xl:w-auto xl:py-1 xl:pr-3 xl:pl-1"
          >
            <span className="mx-auto shrink-0 xl:mx-0">
              <Avatar inicial={v.inicial} tamanho="p" foto={v.avatar} />
            </span>
            <span className="hidden min-w-0 flex-col items-start xl:flex">
              <span className="max-w-[10rem] truncate text-[0.9rem] leading-tight font-semibold">{v.nome}</span>
              {v.economia && (
                <span className="mt-0.5 flex items-center gap-1.5 text-[0.68rem] leading-none whitespace-nowrap text-ink-soft tabular-nums" title={`Nível ${v.economia.nivel}: ${v.economia.xp}/${v.economia.xpProximo} XP`}>
                  Nv. {v.economia.nivel}
                  <span className="h-1 w-14 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label="Progresso para o próximo nível" aria-valuemin={0} aria-valuemax={v.economia.xpProximo} aria-valuenow={v.economia.xp}>
                    <span className="block h-full rounded-full bg-glow" style={{ width: `${Math.min(100, Math.round((v.economia.xp / Math.max(1, v.economia.xpProximo)) * 100))}%` }} />
                  </span>
                </span>
              )}
            </span>
            <ChevronDown className={`hidden size-4 text-ink-soft transition-transform motion-reduce:transition-none xl:block ${aberto ? "rotate-180" : ""}`} aria-hidden />
          </button>
          {aberto && (
            <div id="menu-usuario" role="menu" className="absolute top-[calc(100%+8px)] right-0 z-40 max-h-[calc(100dvh-90px)] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-1.5 text-ink shadow-[0_20px_50px_-20px_rgba(0,0,0,.35)] motion-safe:animate-[ap-pop_150ms_ease-out]">
              <div className="flex items-center gap-3 px-3 py-2.5">
                <Avatar inicial={v.inicial} tamanho="g" foto={v.avatar} />
                <div className="min-w-0">
                  <p className="truncate font-bold">{v.nome}</p>
                  <p className="truncate text-[0.8rem] text-ink-soft">{legenda(v)}</p>
                </div>
              </div>
              <Itens papeis={v.papeis} refPrimeiro={primeiro} />
            </div>
          )}
        </>
      ) : (
        <span className="size-9 animate-pulse rounded-full bg-sunken motion-reduce:animate-none" aria-hidden />
      )}
    </div>
  );
}

/** Gaveta do menu (celular e telas médias): cartão da conta recolhível no alto, com o mesmo menu. */
export function UserMenuDrawer({ onNavigate }: { onNavigate: () => void }) {
  const v = useViewer();
  return (
    <div className="mx-3 hidden logado:block!">
      {v.fase === "pronto" ? (
        <details className="group/conta rounded-2xl border border-line">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-3 py-2 [&::-webkit-details-marker]:hidden">
            <Avatar inicial={v.inicial} tamanho="g" foto={v.avatar} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{v.nome}</p>
              <p className="truncate text-[0.8rem] text-ink-soft">{legenda(v)}</p>
            </div>
            <ChevronDown className="size-[18px] shrink-0 text-ink-soft motion-safe:transition-transform group-open/conta:rotate-180" aria-hidden />
          </summary>
          <div className="border-t border-line p-1.5">
            <Itens papeis={v.papeis} onNavigate={onNavigate} />
          </div>
        </details>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-line px-3 py-2" aria-hidden>
          <span className="size-10 animate-pulse rounded-full bg-sunken motion-reduce:animate-none" />
        </div>
      )}
    </div>
  );
}
