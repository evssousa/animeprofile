// Notificações (/notificacoes): todos os avisos da conta, agrupados por dia, com "Carregar mais" e "Marcar todas como lidas".
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useState } from "react";
import { Link, useRevalidator } from "react-router";
import { Smartphone } from "lucide-react";
import type { Route } from "./+types/notificacoes";
import { PageHeader } from "~/components/PageHeader";
import { LinhaAviso, marcarNoServidor } from "~/components/notificacoes/avisos";
import { recarregarViewer, useSistemas } from "~/components/layout/UserMenu";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { contarNaoLidas, listarAvisos, type Aviso } from "~/server/notificacoes/notificacoes.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export const meta = () => [{ title: "Notificações | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) return { sessao: false as const };
  const naoLidas = new URL(request.url).searchParams.get("aba") === "nao-lidas";
  const [lista, total] = await Promise.all([listarAvisos(u.userId, { naoLidas, limite: 30 }), contarNaoLidas(u.userId)]);
  return { sessao: true as const, naoLidas, total, ...lista };
}

const grupoDe = (iso: string) => {
  const dias = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  return dias < 1 ? "Hoje" : dias < 2 ? "Ontem" : dias < 7 ? "Esta semana" : "Antes";
};

export default function Notificacoes({ loaderData }: Route.ComponentProps) {
  const revalidar = useRevalidator();
  const [extra, setExtra] = useState<Aviso[]>([]);
  const [fim, setFim] = useState(false);
  const [lidas, setLidas] = useState<Set<string>>(new Set());
  const loginAberto = useSistemas()("perfil").visivel;
  if (!loaderData.sessao) {
    return (
      <div>
        <PageHeader label="Sua conta" title="Notificações" />
        <div className={`${PAGINA_SEM_TOPO} text-center`}>
          <p className="font-bold">Entre para ver suas notificações</p>
          {loginAberto && (
            <div className="mt-4 flex justify-center">
              <BotoesConta redirect="/notificacoes" className="inline-flex h-12 items-center rounded-full bg-brand px-8 font-bold text-brand-ink" />
            </div>
          )}
        </div>
      </div>
    );
  }
  const { naoLidas, total } = loaderData;
  const avisos = [...loaderData.avisos, ...extra].map((a) => (lidas.has(a.id) ? { ...a, lida: true } : a));
  const mais = loaderData.mais && !fim;

  async function carregarMais() {
    const ultimo = avisos.at(-1);
    if (!ultimo) return;
    const r = await fetch(`/api/eu/notificacoes?limite=30${naoLidas ? "&naoLidas=1" : ""}&antesDe=${encodeURIComponent(ultimo.quando)}`, { credentials: "same-origin" });
    if (!r.ok) return;
    const j = (await r.json()) as { avisos: Aviso[]; mais: boolean };
    setExtra((e) => [...e, ...j.avisos]);
    if (!j.mais) setFim(true);
  }
  async function abrir(a: Aviso) {
    if (a.lida) return;
    setLidas((s) => new Set(s).add(a.id));
    if ((await marcarNoServidor({ ids: [a.id] })) !== null) recarregarViewer();
  }
  async function todas() {
    setLidas(new Set(avisos.map((a) => a.id)));
    if ((await marcarNoServidor({ todas: true })) !== null) {
      recarregarViewer();
      revalidar.revalidate();
    }
  }
  const grupos = ["Hoje", "Ontem", "Esta semana", "Antes"].map((g) => ({ g, itens: avisos.filter((a) => grupoDe(a.quando) === g) })).filter((x) => x.itens.length > 0);
  const aba = "inline-flex h-10 items-center rounded-full px-4 text-[0.9rem] font-semibold";

  return (
    <div>
      <PageHeader label="Sua conta" title="Notificações" />
      <div className={PAGINA_SEM_TOPO}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Filtro" className="flex gap-2">
            <Link to="/notificacoes" className={`${aba} ${!naoLidas ? "bg-brand-soft text-brand dark:text-glow" : "hover:bg-sunken"}`} aria-current={!naoLidas ? "page" : undefined}>
              Todas
            </Link>
            <Link to="/notificacoes?aba=nao-lidas" className={`${aba} ${naoLidas ? "bg-brand-soft text-brand dark:text-glow" : "hover:bg-sunken"}`} aria-current={naoLidas ? "page" : undefined}>
              Não lidas ({total})
            </Link>
          </nav>
          {total > 0 && (
            <button type="button" onClick={todas} className="text-[0.9rem] font-semibold text-link hover:underline">
              Marcar todas como lidas
            </button>
          )}
        </div>
        {grupos.length === 0 ? (
          <p className="mt-10 text-center text-ink-soft">{naoLidas ? "Nada novo por aqui." : "Nenhuma notificação ainda."}</p>
        ) : (
          grupos.map(({ g, itens }) => (
            <section key={g} className="mt-6" aria-label={g}>
              <h2 className="text-[0.75rem] font-bold tracking-[0.12em] text-ink-soft uppercase">{g}</h2>
              <ul className="mt-2 divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-surface">
                {itens.map((a) => (
                  <li key={a.id}>
                    <LinhaAviso a={a} onAbrir={abrir} lg />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        {mais && (
          <button type="button" onClick={carregarMais} className="mt-6 h-11 w-full rounded-full border border-line font-semibold hover:bg-sunken">
            Carregar mais
          </button>
        )}
        <div className="mt-8 flex items-center gap-3 rounded-[14px] border border-line bg-surface p-4 text-[0.9rem] text-ink-soft">
          <Smartphone className="size-5 shrink-0" aria-hidden /> Avisos no celular voltam em breve.
        </div>
      </div>
    </div>
  );
}
