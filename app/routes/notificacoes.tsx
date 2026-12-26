// Notificações (/notificacoes): o que aconteceu com a conta, por dia. O novo vem em cartão e o lido fica solto na página; episódios do dia e
// visitas ao quarto se juntam. Categoria em `?tipo=` e só as novas em `?ver=novas` (`?aba=nao-lidas` é o endereço antigo).
import { useEffect, useRef, useState } from "react";
import { Link, useRevalidator } from "react-router";
import { Bell, Check, CheckCheck, Gift, Tv, Users, type LucideIcon } from "lucide-react";
import type { Route } from "./+types/notificacoes";
import { BOTAO_MARCA, BOTAO_SECUNDARIO } from "~/components/base";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { recarregarViewer, useSistemas } from "~/components/layout/UserMenu";
import { FaixaFim } from "~/components/news/FaixaFim";
import { ItemAviso, marcarNoServidor } from "~/components/notificacoes/avisos";
import { PremioDeHoje, PrimeirosPassos, ProximosEpisodios } from "~/components/notificacoes/Lateral";
import { PageHeader } from "~/components/PageHeader";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { agrupar, ehCategoria, periodoDe, PERIODOS, type Aviso, type Categoria, type Grupo } from "~/lib/notificacoes";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { montarDia } from "~/server/economia/dia.server";
import { listarAvisos, naoLidasPorCategoria, proximosEpisodios } from "~/server/notificacoes/notificacoes.server";
import { sistemaAbertoPara } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Notificações | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) return { sessao: false as const };
  const q = new URL(request.url).searchParams;
  const tipo = q.get("tipo");
  const categoria = ehCategoria(tipo) ? tipo : null;
  const soNovas = q.get("ver") === "novas" || q.get("aba") === "nao-lidas";
  const [lista, novas, dia, episodios] = await Promise.all([
    listarAvisos(u.userId, { naoLidas: soNovas, categoria, limite: 30 }),
    naoLidasPorCategoria(u.userId),
    montarDia(request, u.userId),
    sistemaAbertoPara(request, "animes-listas").then((aberto) => (aberto ? proximosEpisodios(u.userId) : [])),
  ]);
  return { sessao: true as const, categoria, soNovas, novas, dia, episodios, agora: Date.now(), ...lista };
}

const TITULO = { label: "Notificações", title: "O que aconteceu", destaque: "com você" };
const FILTROS: { tipo: Categoria | null; rotulo: string; icone: LucideIcon }[] = [
  { tipo: null, rotulo: "Tudo", icone: Bell },
  { tipo: "pessoas", rotulo: "Pessoas", icone: Users },
  { tipo: "animes", rotulo: "Animes", icone: Tv },
  { tipo: "premios", rotulo: "Prêmios", icone: Gift },
];
const endereco = (tipo: Categoria | null, novas: boolean) => {
  const q = [tipo && `tipo=${tipo}`, novas && "ver=novas"].filter(Boolean).join("&");
  return `/notificacoes${q ? `?${q}` : ""}`;
};
const nMais = (n: number) => (n > 99 ? "99+" : n);

export default function Notificacoes({ loaderData }: Route.ComponentProps) {
  const loginAberto = useSistemas()("perfil").visivel;
  if (!loaderData.sessao) {
    return (
      <div>
        <PageHeader {...TITULO} intro="Entre para saber quem respondeu, quem te seguiu e quando sai episódio novo.">
          {loginAberto && <div className="mt-5"><BotoesConta redirect="/notificacoes" className={BOTAO_MARCA} /></div>}
        </PageHeader>
        <div className={`${PAGINA_SEM_TOPO} space-y-8`}>
          <PrimeirosPassos />
          <FaixaFim />
        </div>
      </div>
    );
  }
  // Outro filtro, outra lista: o que foi carregado a mais não passa de uma para a outra.
  return <Lista key={endereco(loaderData.categoria, loaderData.soNovas)} d={loaderData} />;
}

type Dados = Extract<Route.ComponentProps["loaderData"], { sessao: true }>;

function Lista({ d }: { d: Dados }) {
  const { categoria, soNovas, dia, agora } = d;
  const revalidar = useRevalidator();
  const [extra, setExtra] = useState<Aviso[]>([]);
  const [fim, setFim] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [lidas, setLidas] = useState<Set<string>>(new Set());
  const [semNovas, setSemNovas] = useState(false);

  const avisos = [...d.avisos, ...extra].map((a) => (semNovas || lidas.has(a.id) ? { ...a, lida: true } : a));
  const recem = (c: Categoria | null) => [...d.avisos, ...extra].filter((a) => !a.lida && lidas.has(a.id) && (!c || c === categoria)).length;
  const total = semNovas ? 0 : Math.max(0, d.novas.total - recem(null));
  const mais = d.mais && !fim;
  const grupos = agrupar(avisos);
  const vazio = !avisos.length && !categoria && !soNovas;

  // No celular os filtros rolam de lado: o ativo fica à vista.
  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = menu.current, a = n?.querySelector<HTMLElement>("[aria-current]");
    if (n && a) n.scrollLeft += a.getBoundingClientRect().left - n.getBoundingClientRect().left - 60;
  }, []);

  async function carregarMais() {
    const ultimo = avisos.at(-1);
    if (!ultimo || carregando) return;
    setCarregando(true);
    setFalhou(false);
    try {
      // Lembretes iguais se juntam: segue buscando até aparecer algo novo na tela (no máximo 5 páginas por clique).
      let novos: Aviso[] = [], desde = ultimo.quando, acabou = false;
      for (let i = 0; i < 5 && !acabou && agrupar([...avisos, ...novos]).length === grupos.length; i++) {
        const r = await fetch(`/api/eu/notificacoes?limite=100${soNovas ? "&naoLidas=1" : ""}${categoria ? `&tipo=${categoria}` : ""}&antesDe=${encodeURIComponent(desde)}`, { credentials: "same-origin" });
        if (!r.ok) throw new Error(String(r.status));
        const j = (await r.json()) as { avisos: Aviso[]; mais: boolean };
        novos = [...novos, ...j.avisos];
        desde = novos.at(-1)?.quando ?? desde;
        acabou = !j.mais || !j.avisos.length;
      }
      setExtra((e) => [...e, ...novos]);
      if (acabou) setFim(true);
    } catch {
      setFalhou(true);
    } finally {
      setCarregando(false);
    }
  }
  async function abrir(g: Grupo) {
    const ids = g.avisos.filter((a) => !a.lida).map((a) => a.id);
    if (!ids.length) return;
    setLidas((s) => new Set([...s, ...ids]));
    // O servidor aceita 100 por vez.
    for (let i = 0; i < ids.length; i += 100) if ((await marcarNoServidor({ ids: ids.slice(i, i + 100) })) === null) return;
    recarregarViewer();
  }
  async function todas() {
    setSemNovas(true);
    if ((await marcarNoServidor({ todas: true })) === null) return setSemNovas(false);
    recarregarViewer();
    revalidar.revalidate();
  }

  const intro = vazio ? "Ainda não aconteceu nada. Dá para começar por aqui:" : total === 0 ? "Você já viu tudo." : total === 1 ? "1 novidade para ver." : `${total.toLocaleString("pt-BR")} novidades para ver.`;
  const premio = Boolean(dia.missoes?.prontas);
  return (
    <div>
      <PageHeader {...TITULO} intro={intro} />
      <div className={PAGINA_SEM_TOPO}>
        {vazio ? (
          <div className="space-y-8">
            <PrimeirosPassos />
            <PremioDeHoje dia={dia} className="lg:max-w-lg" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-9 xl:grid-cols-[minmax(0,1fr)_350px]">
            {premio && <PremioDeHoje dia={dia} className="lg:hidden" />}
            <div className="min-w-0">
              <nav ref={menu} aria-label="Filtrar" className="relative -mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
                {FILTROS.map((f) => {
                  const ativo = f.tipo === categoria;
                  const n = !f.tipo || semNovas ? 0 : Math.max(0, d.novas[f.tipo] - recem(f.tipo));
                  return (
                    <Link key={f.rotulo} to={endereco(f.tipo, soNovas)} replace preventScrollReset aria-current={ativo ? "page" : undefined} className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[0.95rem] font-semibold whitespace-nowrap ${ativo ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}>
                      <f.icone className="size-[17px]" aria-hidden /> {f.rotulo}
                      {n > 0 && <span className={`min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-bold tabular-nums ${ativo ? "bg-white text-[#a32a21]" : "bg-brand text-brand-ink"}`}>{nMais(n)}<span className="sr-only"> novas</span></span>}
                    </Link>
                  );
                })}
              </nav>
              <div className="mt-2 mb-4 flex min-h-11 items-center justify-between gap-3 text-sm font-semibold max-[359px]:text-[0.8rem]">
                <Link to={endereco(categoria, !soNovas)} replace preventScrollReset role="switch" aria-checked={soNovas} onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} className={`inline-flex min-h-11 items-center gap-2.5 ${soNovas ? "text-ink" : "text-ink-soft hover:text-ink"}`}>
                  Só novas
                  <span aria-hidden className={`relative h-[25px] w-[42px] rounded-full transition-colors ${soNovas ? "bg-[#23925a]" : "bg-sunken ring-1 ring-line ring-inset"}`}>
                    <span className={`absolute top-[3px] left-[3px] size-[19px] rounded-full bg-white shadow transition-transform ${soNovas ? "translate-x-[17px]" : ""}`} />
                  </span>
                </Link>
                {total > 0 && (
                  <button type="button" onClick={todas} className="inline-flex min-h-11 items-center gap-1.5 text-link hover:underline">
                    <CheckCheck className="size-[17px]" aria-hidden /> Marcar tudo como lido
                  </button>
                )}
              </div>
              {grupos.length ? (
                <div className="space-y-7">
                  {PERIODOS.map((p) => {
                    const l = grupos.filter((g) => periodoDe(g.avisos[0].quando, agora) === p);
                    return l.length ? (
                      <section key={p} aria-label={p}>
                        <h2 className="mb-2.5 font-display text-[1.4rem] leading-tight font-bold">{p}</h2>
                        <ul className="space-y-2">{l.map((g) => <ItemAviso key={g.chave} g={g} agora={agora} onAbrir={abrir} />)}</ul>
                      </section>
                    ) : null;
                  })}
                </div>
              ) : (
                <div className="rounded-3xl bg-surface px-5 py-10 text-center shadow-card">
                  <span aria-hidden className="missao-fig mx-auto size-13 place-items-center rounded-[17px] [--cor:#23925a]"><Check className="size-6" /></span>
                  <p className="mt-3.5 font-display text-[1.3rem] font-bold">{soNovas ? "Nada novo aqui" : "Nada por aqui ainda"}</p>
                  <p className="mt-1 text-ink-soft">Quando acontecer algo, aparece nesta lista.</p>
                </div>
              )}
              {mais && (
                <button type="button" onClick={carregarMais} disabled={carregando} className={`mt-6 w-full disabled:opacity-60 ${BOTAO_SECUNDARIO}`}>
                  {carregando ? "Carregando..." : "Carregar mais"}
                </button>
              )}
              {falhou && <p role="alert" className="mt-2 text-center text-sm font-semibold text-link">Não deu para carregar. Tente de novo.</p>}
            </div>
            <aside className="space-y-7 lg:sticky lg:top-24">
              <PremioDeHoje dia={dia} className={premio ? "max-lg:hidden" : ""} />
              <ProximosEpisodios lista={d.episodios} agora={agora} />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
