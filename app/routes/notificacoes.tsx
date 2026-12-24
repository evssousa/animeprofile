// Notificações (/notificacoes): todos os avisos da conta, agrupados por dia, com "Carregar mais" e "Marcar todas como lidas".
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useState } from "react";
import { useRevalidator } from "react-router";
import { BellOff, CheckCheck, Smartphone } from "lucide-react";
import type { Route } from "./+types/notificacoes";
import { Abas, BOTAO_MARCA, BOTAO_SECUNDARIO, CARTAO, Vazio } from "~/components/base";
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
        <PageHeader label="Sua conta" title="Suas" destaque="notificações" intro="Recompensas, comentários e novidades da sua conta." />
        <div className={`${PAGINA_SEM_TOPO} text-center`}>
          <p className="font-bold">Entre para ver suas notificações</p>
          {loginAberto && (
            <div className="mt-4 flex justify-center">
              <BotoesConta redirect="/notificacoes" className={BOTAO_MARCA} />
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

  return (
    <div>
      <PageHeader label="Sua conta" title="Suas" destaque="notificações" intro="Recompensas, comentários e novidades da sua conta." />
      <div className={PAGINA_SEM_TOPO}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Abas rotulo="Filtro" ativo={naoLidas ? "/notificacoes?aba=nao-lidas" : "/notificacoes"} itens={[{ to: "/notificacoes", rotulo: "Todas" }, { to: "/notificacoes?aba=nao-lidas", rotulo: `Não lidas (${total})` }]} />
          {total > 0 && (
            <button type="button" onClick={todas} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-glow">
              <CheckCheck className="size-4" aria-hidden /> Marcar todas como lidas
            </button>
          )}
        </div>
        {grupos.length === 0 ? (
          <div className="mt-6">
            <Vazio icone={BellOff}>{naoLidas ? "Nada novo por aqui." : "Nenhuma notificação ainda."}</Vazio>
          </div>
        ) : (
          grupos.map(({ g, itens }) => (
            <section key={g} className="mt-6" aria-label={g}>
              <h2 className="font-sans text-[0.72rem] font-bold tracking-[0.12em] text-ink-soft uppercase">{g}</h2>
              <ul className={`mt-2 divide-y divide-line overflow-hidden ${CARTAO}`}>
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
          <button type="button" onClick={carregarMais} className={`mt-6 w-full ${BOTAO_SECUNDARIO}`}>
            Carregar mais
          </button>
        )}
        <div className={`mt-8 flex items-center gap-3 p-4 text-[0.9rem] text-ink-soft ${CARTAO}`}>
          <Smartphone className="size-5 shrink-0" aria-hidden /> Avisos no celular voltam em breve.
        </div>
      </div>
    </div>
  );
}
