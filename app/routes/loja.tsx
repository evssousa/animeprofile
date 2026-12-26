// Loja de perfil (/loja): um provador. Tocar num item mostra como fica no perfil da pessoa; comprar e usar saem dali mesmo.
// Só para quem o sistema Loja alcança (404 comum se fechado). Preço e posse são decididos no servidor.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useFetcher, useSearchParams, type ShouldRevalidateFunctionArgs } from "react-router";
import { CircleUserRound, Award, Image, MessageCircle, Palette, PartyPopper, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";
import { z } from "zod";
import type { Route } from "./+types/loja";
import { PageHeader } from "~/components/PageHeader";
import { recarregarViewer, useSistemas } from "~/components/layout/UserMenu";
import type { Pessoa } from "~/components/loja/Amostra";
import { ConfirmarCompra } from "~/components/loja/ConfirmarCompra";
import { EmblemasEspeciais } from "~/components/loja/EmblemasEspeciais";
import { Bandeja, Espelho, type Acoes } from "~/components/loja/Espelho";
import { ItemVitrine, gradeDe } from "~/components/loja/ItemVitrine";
import { ABA_TIPO, chave, montarVisual, nf, type LinhaItem, type Resposta } from "~/components/loja/tipos";
import { FaixaFim } from "~/components/news/FaixaFim";
import { itemEmAp } from "~/lib/economia/rubis";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { ORDEM_TIPOS, SLUG_TIPO, TIPO_DA_AREA, TIPO_POR_SLUG } from "~/lib/loja/areas";
import { RECURSOS } from "~/lib/loja/recursos";
import { estadoItem, precoFinal, type ItemLoja, type TipoLoja } from "~/lib/loja/regras";
import { secoesDe } from "~/lib/loja/vitrine";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { getViewer } from "~/server/auth/viewer.server";
import { query } from "~/server/db.server";
import { ErroEconomia, SaldoInsuficiente } from "~/server/economia/carteira.server";
import { lerConfig } from "~/server/economia/config.server";
import { premiumLigado } from "~/server/economia/premium.server";
import { sameOrigin } from "~/server/http.server";
import { catalogoLoja } from "~/server/loja/catalogo.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { comprarItem, equipar, estadoLoja } from "~/server/loja/loja.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Loja | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "loja");
  const abertos = await recursosAbertos(request);
  const u = await obterUsuarioLogado(request);
  const [todos, estado, cfg, premium, viewer, capa] = await Promise.all([
    catalogoLoja(),
    u ? estadoLoja(u.userId) : null,
    lerConfig(),
    premiumLigado(u?.userId ?? null),
    u ? getViewer(request) : null,
    u ? query<{ c: string | null }>("SELECT cover_url c FROM profiles WHERE id = ?", [u.userId]).then((r) => r[0]?.c ?? null) : null,
  ]);
  // Recurso fechado some da Loja (a posse não é tocada). Sem o Premium, o que custa Rubis passa a custar AP (docs/plano-rubis-em-ap.md).
  const catalogo = todos.filter((i) => abertos.has(i.tipo)).map((i) => (premium ? i : itemEmAp(i, cfg)));
  const pessoa: Pessoa = { nome: viewer?.nome ?? "Seu nome", username: viewer?.username ?? null, avatar: viewer?.avatar ?? null, capa, nivel: estado?.nivel ?? null };
  return { catalogo, estado, pessoa, tipos: ORDEM_TIPOS.filter((t) => abertos.has(t)), maxEspeciais: cfg["loja.max_emblemas_especiais"], agora: Date.now() };
}

/** Trocar de categoria só muda o endereço: o catálogo inteiro já está na página. */
export function shouldRevalidate({ formMethod, currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return !formMethod && currentUrl.pathname === nextUrl.pathname && currentUrl.search !== nextUrl.search ? false : defaultShouldRevalidate;
}

const Pedido = z.discriminatedUnion("intent", [
  z.object({ intent: z.literal("comprar"), tipo: z.enum(RECURSOS), id: z.string().regex(/^[a-z0-9-]{1,64}$/), pedido: z.string().uuid(), precoVisto: z.coerce.number().int().min(0), usar: z.enum(["0", "1"]) }),
  z.object({ intent: z.literal("equipar"), slot: z.enum([...RECURSOS, "especiais"]), id: z.string().max(64).optional(), ids: z.string().max(400).optional() }),
]);

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "loja");
  const u = await obterUsuarioLogado(request);
  if (!u) throw new Response("Entre para continuar", { status: 401 });
  if (!sameOrigin(request)) throw new Response("Origem inválida", { status: 403 });
  const f = Pedido.safeParse(Object.fromEntries(await request.formData()));
  if (!f.success) return Response.json({ erro: "Pedido inválido." }, { status: 400 });
  const recurso = f.data.intent === "comprar" ? f.data.tipo : f.data.slot === "especiais" ? "emblema" : f.data.slot;
  if (!(await recursosAbertos(request)).has(recurso)) return Response.json({ erro: "Este item não está disponível agora.", codigo: "indisponivel" }, { status: 404 });
  try {
    if (f.data.intent === "comprar") {
      const r = await comprarItem(u.userId, { tipo: f.data.tipo, id: f.data.id, pedido: f.data.pedido, precoVisto: f.data.precoVisto, usar: f.data.usar === "1" });
      return { ok: true as const, intent: "comprar" as const, pago: r.resultado.pago, estado: await estadoLoja(u.userId) };
    }
    const ids = f.data.slot === "especiais" ? (JSON.parse(f.data.ids || "[]") as unknown) : undefined;
    if (ids !== undefined && !(Array.isArray(ids) && ids.every((x) => typeof x === "string"))) return Response.json({ erro: "Pedido inválido." }, { status: 400 });
    await equipar(u.userId, { slot: f.data.slot, id: f.data.id || null, ids: ids as string[] | undefined });
    return { ok: true as const, intent: "equipar" as const, estado: await estadoLoja(u.userId) };
  } catch (e) {
    if (e instanceof ErroEconomia) return Response.json({ erro: e.message, codigo: e.codigo, preco: /para (\d+) AP/.exec(e.message)?.[1] ? Number(/para (\d+) AP/.exec(e.message)![1]) : undefined }, { status: e.status });
    if (e instanceof SaldoInsuficiente) return Response.json({ erro: `Faltam ${e.falta} AP Coins.`, codigo: "sem_saldo" }, { status: 409 });
    console.error(`[loja] ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return Response.json({ erro: "Não foi possível concluir. Tente de novo.", codigo: "erro" }, { status: 500 });
  }
}

const ICONE: Partial<Record<TipoLoja, LucideIcon>> = { moldura: CircleUserRound, cor: Palette, titulo: Award, emblema: Sparkles, comentario: MessageCircle, visita: PartyPopper, cartao: Image };
const PILULA = "inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[0.95rem] font-semibold whitespace-nowrap transition-colors";

export default function Loja({ loaderData }: Route.ComponentProps) {
  const { catalogo, pessoa, tipos, maxEspeciais } = loaderData;
  const [busca] = useSearchParams();
  const fetcher = useFetcher<Resposta>();
  const resp = fetcher.data;
  const estado = resp?.estado ?? loaderData.estado;
  const logado = Boolean(estado);
  const sistema = useSistemas();
  const [provaId, setProvaId] = useState<string | null>(null);
  const [comprando, setComprando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false); // o erro na janela é o desta compra, não o de uma anterior
  const agora = new Date(loaderData.agora);
  const ocupado = fetcher.state !== "idle";

  // `?aba=` e `?area=` são endereços antigos. "Meus itens" (?ver=meus) junta todos os tipos.
  const pedido = TIPO_POR_SLUG[busca.get("tipo") ?? busca.get("aba") ?? ""] ?? TIPO_DA_AREA[busca.get("area") ?? ""];
  const aba: TipoLoja = pedido && tipos.includes(pedido) ? pedido : (tipos[0] ?? "moldura");
  const meus = logado && busca.get("ver") === "meus";
  const cabe = logado && busca.get("ver") === "cabe";

  useEffect(() => {
    if (!resp) return;
    if (!resp.ok) {
      if (resp.intent === "equipar" || !comprando) setAviso(resp.erro ?? "Não foi possível salvar. Tente de novo.");
    } else {
      recarregarViewer();
      setAviso(resp.intent === "comprar" ? "Comprado. Pode levar alguns minutos para aparecer no seu perfil." : "Visual atualizado. Pode levar alguns minutos para aparecer no seu perfil.");
      if (resp.intent === "comprar") setComprando(null);
      setProvaId(null);
    }
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [resp]); // eslint-disable-line react-hooks/exhaustive-deps

  // No celular o menu rola de lado: a categoria aberta fica sempre à vista.
  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = menu.current, a = n?.querySelector<HTMLElement>("[aria-current]");
    if (n && a) n.scrollLeft += a.getBoundingClientRect().left - n.getBoundingClientRect().left - 60;
  }, [aba, meus]);

  const linhaDe = (i: ItemLoja): LinhaItem => {
    const tem = estado?.tem[i.tipo].includes(i.id) ?? false;
    const emUso = estado?.equipado[i.tipo] === i.id;
    const desconto = estado?.desconto ?? 0;
    const preco = precoFinal(i, agora, desconto);
    const e = estadoItem(i, { logado, saldo: estado?.saldo ?? 0, nivel: estado?.nivel ?? 1, desconto, tem, emUso, agora });
    return { item: i, estado: e, preco, falta: Math.max(0, preco - (estado?.saldo ?? 0)) };
  };
  const todas = useMemo(() => catalogo.map(linhaDe), [catalogo, estado]); // eslint-disable-line react-hooks/exhaustive-deps
  const seu = (l: LinhaItem) => l.estado === "tem" || l.estado === "em_uso";
  const daAba = todas.filter((l) => l.item.tipo === aba && l.estado !== "fora");
  const lista = meus ? todas.filter(seu) : cabe ? daAba.filter((l) => l.estado === "cabe") : daAba;
  const secoes = meus ? tipos.map((t) => ({ titulo: ABA_TIPO[t], linhas: lista.filter((l) => l.item.tipo === t) })).filter((s) => s.linhas.length) : secoesDe(lista);
  const achar = (c: string | null) => (c ? (todas.find((l) => chave(l.item) === c) ?? null) : null);
  const prova = achar(provaId);
  const visual = montarVisual(catalogo, estado?.equipado ?? { moldura: null, cor: null, emblema: null, especiais: [] }, estado?.especiais ?? [], prova?.item ?? null);

  const equiparItem = (tipo: TipoLoja, id: string | null) => fetcher.submit({ intent: "equipar", slot: tipo, id: id ?? "" }, { method: "post" });
  const compra = achar(comprando);
  const acoes: Acoes = {
    aoComprar: () => prova && setComprando(chave(prova.item)),
    aoUsar: () => prova && equiparItem(prova.item.tipo, prova.item.id),
    aoTirar: () => prova && equiparItem(prova.item.tipo, null),
    aoSair: () => setProvaId(null),
    ocupado,
    ganharEm: sistema("missoes").visivel ? "/missoes" : sistema("checkin").visivel ? "/check-in" : null,
    loginAberto: sistema("perfil").visivel,
  };
  const categorias: { to: string; rotulo: string; icone?: LucideIcon; ativo: boolean }[] = [
    ...(logado ? [{ to: "?ver=meus", rotulo: "Meus itens", icone: ShoppingBag, ativo: meus }] : []),
    ...tipos.map((t) => ({ to: `?tipo=${SLUG_TIPO[t]}`, rotulo: ABA_TIPO[t], icone: ICONE[t], ativo: !meus && t === aba })),
  ];
  const maisBarato = Math.min(...daAba.filter((l) => l.estado === "falta").map((l) => l.preco));

  return (
    <div>
      <PageHeader label="Loja" title="Deixe o perfil com a" destaque="sua cara" intro="Toque em qualquer item para ver como fica em você. O que você usa aparece no perfil e nos comentários." />
      <div className={PAGINA_SEM_TOPO}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-7 xl:grid-cols-[372px_minmax(0,1fr)] xl:gap-9">
          <Espelho pessoa={pessoa} visual={visual} prova={prova} acoes={acoes} logado={logado} />
          <div className="min-w-0">
            <nav ref={menu} aria-label="Categorias" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden">
              {categorias.map((c) => (
                <Link key={c.to} to={c.to} replace preventScrollReset onClick={() => setProvaId(null)} aria-current={c.ativo ? "page" : undefined} className={`${PILULA} ${c.ativo ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}>
                  {c.icone && <c.icone className="size-[17px]" aria-hidden />} {c.rotulo}
                </Link>
              ))}
            </nav>
            <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
              <p className="text-sm text-ink-soft">
                {meus ? (lista.length ? "Toque em um item para trocar" : "") : `${lista.length} ${lista.length === 1 ? "item" : "itens"}`}
                {!meus && estado && <>, você tem <b className="font-semibold text-ink tabular-nums">{nf.format(estado.saldo)} AP</b></>}
              </p>
              {logado && !meus && (
                <Link to={`?tipo=${SLUG_TIPO[aba]}${cabe ? "" : "&ver=cabe"}`} replace preventScrollReset role="switch" aria-checked={cabe} onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} className={`inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold ${cabe ? "text-ink" : "text-ink-soft hover:text-ink"}`}>
                  Cabe no saldo
                  <span aria-hidden className={`relative h-[25px] w-[42px] rounded-full transition-colors ${cabe ? "bg-[#23925a]" : "bg-sunken ring-1 ring-line ring-inset"}`}>
                    <span className={`absolute top-[3px] left-[3px] size-[19px] rounded-full bg-white shadow transition-transform ${cabe ? "translate-x-[17px]" : ""}`} />
                  </span>
                </Link>
              )}
            </div>
            {aviso && !comprando && <p className="mt-1 hidden text-sm font-semibold lg:block" role="status">{aviso}</p>}
            {secoes.length ? (
              <div className="mt-3 space-y-8">
                {secoes.map((s) => (
                  <section key={s.titulo} aria-label={s.titulo || ABA_TIPO[aba]}>
                    {s.titulo && (
                      <h2 className="mb-3 font-display text-[1.4rem] leading-tight font-bold">
                        {s.titulo} <span className="ml-1 font-sans text-sm font-medium text-ink-soft tabular-nums">{s.linhas.length}</span>
                      </h2>
                    )}
                    <ul className={gradeDe(s.linhas[0].item.tipo)}>
                      {s.linhas.map((l) => {
                        const c = chave(l.item);
                        return <ItemVitrine key={c} linha={l} pessoa={pessoa} provando={provaId === c} aoProvar={() => setProvaId(provaId === c ? null : c)} />;
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            ) : (
              <div className="mt-3 rounded-3xl bg-surface px-5 py-9 text-center shadow-card">
                <h2 className="font-display text-[1.3rem] font-bold">{meus ? "Você ainda não tem itens" : cabe ? "Nada cabe no saldo ainda" : "Novidades em breve"}</h2>
                <p className="mx-auto mt-1.5 max-w-[38ch] text-ink-soft">
                  {meus ? "Escolha uma categoria e toque em um item para provar." : cabe && Number.isFinite(maisBarato) ? `O item mais em conta daqui custa ${nf.format(maisBarato)} AP.` : cabe ? "O que está à venda aqui já é seu." : ""}
                </p>
              </div>
            )}
            {(aba === "emblema" || meus) && estado && estado.especiais.length > 0 && tipos.includes("emblema") && (
              <div className="mt-8">
                <EmblemasEspeciais key={estado.equipado.especiais.join()} especiais={estado.especiais} usando={estado.equipado.especiais} max={maxEspeciais} ocupado={ocupado} aoSalvar={(ids) => fetcher.submit({ intent: "equipar", slot: "especiais", ids: JSON.stringify(ids) }, { method: "post" })} />
              </div>
            )}
          </div>
        </div>
        <div className="mt-12">
          <FaixaFim titulo="Crie sua conta grátis" texto="Você ganha AP todo dia no check-in e escolhe como o seu perfil aparece." />
        </div>
      </div>
      <Bandeja pessoa={pessoa} visual={visual} prova={prova} acoes={acoes} aviso={aviso} />
      <ConfirmarCompra
        linha={compra}
        pessoa={pessoa}
        saldo={estado?.saldo ?? 0}
        desconto={estado?.desconto ?? 0}
        enviando={ocupado && fetcher.formData?.get("intent") === "comprar"}
        resposta={tentou && !ocupado && resp && resp.intent !== "equipar" && !resp.ok ? resp : undefined}
        aoFechar={() => { setComprando(null); setTentou(false); }}
        aoConfirmar={(precoVisto, usar) => { if (!compra) return; setTentou(true); fetcher.submit({ intent: "comprar", tipo: compra.item.tipo, id: compra.item.id, pedido: pedidoDaCompra(compra.item), precoVisto: String(precoVisto), usar: usar ? "1" : "0" }, { method: "post" }); }}
      />
    </div>
  );
}

// Um pedido por abertura do diálogo: repetir o clique (ou a rede) reenvia o mesmo UUID e o servidor cobra uma vez só.
const pedidos = new Map<string, string>();
function pedidoDaCompra(i: ItemLoja) {
  const k = chave(i);
  if (!pedidos.has(k)) pedidos.set(k, crypto.randomUUID());
  return pedidos.get(k)!;
}
