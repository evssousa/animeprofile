// Loja de perfil (/loja): molduras, cores do nome e emblemas com AP Coins; prova, compra e equipa na mesma tela.
// Só para quem o sistema Loja alcança (404 comum se fechado). Preço e posse são decididos no servidor.
import { itemEmAp } from "~/lib/economia/rubis";
import { premiumLigado } from "~/server/economia/premium.server";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useEffect, useMemo, useState } from "react";
import { Link, useFetcher } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/loja";
import { Abas, Pilula, Vazio } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { recarregarViewer, useSistemas, useViewer } from "~/components/layout/UserMenu";
import { CartaoItem } from "~/components/loja/CartaoItem";
import { ConfirmarCompra } from "~/components/loja/ConfirmarCompra";
import { EmblemasEspeciais } from "~/components/loja/EmblemasEspeciais";
import { FiltrosLoja, type Ver } from "~/components/loja/FiltrosLoja";
import { PainelVisual } from "~/components/loja/PainelVisual";
import { PLURAL_TIPO, chave, montarVisual, nf, type LinhaItem, type Resposta } from "~/components/loja/tipos";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { AREAS, SLUG_TIPO, TIPO_POR_SLUG, areaDoTipo } from "~/lib/loja/areas";
import { RECURSOS } from "~/lib/loja/recursos";
import { NavLoja } from "~/components/loja/NavLoja";
import { GRUPOS, ROTULO_GRUPO, estadoItem, grupoDe, precoFinal, type Grupo, type ItemLoja, type TipoLoja } from "~/lib/loja/regras";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { ErroEconomia, SaldoInsuficiente } from "~/server/economia/carteira.server";
import { lerConfig } from "~/server/economia/config.server";
import { sameOrigin } from "~/server/http.server";
import { catalogoLoja } from "~/server/loja/catalogo.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { comprarItem, equipar, estadoLoja } from "~/server/loja/loja.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Loja | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "loja");
  const url = new URL(request.url);
  const abertos = await recursosAbertos(request);
  const tipos = AREAS.flatMap((a) => a.tipos).filter((t) => abertos.has(t));
  const pedido = TIPO_POR_SLUG[url.searchParams.get("tipo") ?? url.searchParams.get("aba") ?? ""]; // `?aba=` é o endereço antigo
  const areaPedida = AREAS.find((a) => a.id === url.searchParams.get("area"));
  const aba: TipoLoja = pedido && tipos.includes(pedido) ? pedido : (areaPedida?.tipos.find((t) => tipos.includes(t)) ?? tipos[0] ?? "moldura");
  const v = url.searchParams.get("ver");
  const ver: Ver = v === "cabe" || v === "meus" ? v : "tudo";
  const g = url.searchParams.get("grupo");
  const grupo: Grupo = (GRUPOS as string[]).includes(g ?? "") ? (g as Grupo) : "simples";
  const u = await obterUsuarioLogado(request);
  const [todos, estado, cfg, premium] = await Promise.all([catalogoLoja(), u ? estadoLoja(u.userId) : null, lerConfig(), premiumLigado(u?.userId ?? null)]);
  // Recurso fechado some da Loja (a posse não é tocada). Sem o Premium, o que custa Rubis passa a custar AP (docs/plano-rubis-em-ap.md).
  const catalogo = todos.filter((i) => abertos.has(i.tipo)).map((i) => (premium ? i : itemEmAp(i, cfg)));
  return { catalogo, estado, aba, ver, grupo, tipos, maxEspeciais: cfg["loja.max_emblemas_especiais"], agora: Date.now() };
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

export default function Loja({ loaderData }: Route.ComponentProps) {
  const { catalogo, aba, ver, grupo, tipos, maxEspeciais } = loaderData;
  const fetcher = useFetcher<Resposta>();
  const resp = fetcher.data;
  const estado = resp?.estado ?? loaderData.estado;
  const logado = Boolean(estado);
  const v = useViewer();
  const sistema = useSistemas();
  const nome = v.fase === "pronto" ? v.nome : "Seu nome";
  const username = v.fase === "pronto" ? v.username : null;
  const avatar = v.fase === "pronto" ? v.avatar : null;
  const [provaId, setProvaId] = useState<string | null>(null);
  const [comprando, setComprando] = useState<string | null>(null);
  const [aviso, setAviso] = useState(false);
  const agora = new Date(loaderData.agora);
  const ocupado = fetcher.state !== "idle";

  useEffect(() => {
    if (!resp?.ok) return;
    recarregarViewer();
    if (resp.intent === "comprar") {
      setComprando(null);
      setAviso(true);
      const t = setTimeout(() => setAviso(false), 6000);
      return () => clearTimeout(t);
    }
  }, [resp]);

  const linhaDe = (i: ItemLoja): LinhaItem => {
    const tem = estado?.tem[i.tipo].includes(i.id) ?? false;
    const emUso = estado?.equipado[i.tipo] === i.id;
    const desconto = estado?.desconto ?? 0;
    const preco = precoFinal(i, agora, desconto);
    const e = estadoItem(i, { logado, saldo: estado?.saldo ?? 0, nivel: estado?.nivel ?? 1, desconto, tem, emUso, agora });
    return { item: i, estado: e, preco, falta: Math.max(0, preco - (estado?.saldo ?? 0)) };
  };
  const todas = useMemo(() => catalogo.map(linhaDe), [catalogo, estado]); // eslint-disable-line react-hooks/exhaustive-deps
  const daAba = todas.filter((l) => l.item.tipo === aba);
  const pelaVisao = daAba.filter((l) => {
    if (ver === "meus") return l.estado === "tem" || l.estado === "em_uso";
    if (ver === "cabe") return l.estado === "cabe";
    return l.estado !== "fora";
  });
  // Grupo sem itens some (menos Simples); um grupo pedido que não existe neste tipo cai em Simples.
  const grupos = GRUPOS.filter((g) => ROTULO_GRUPO[aba][g]).map((g) => ({ valor: g, rotulo: ROTULO_GRUPO[aba][g]!, n: pelaVisao.filter((l) => grupoDe(l.item) === g).length })).filter((g) => g.valor === "simples" || g.n > 0);
  const grupoAtivo: Grupo = grupos.some((g) => g.valor === grupo) ? grupo : "simples";
  const lista = pelaVisao.filter((l) => grupoDe(l.item) === grupoAtivo);
  const area = areaDoTipo(aba);
  const areasAbertas = AREAS.filter((a) => a.tipos.some((t) => tipos.includes(t)));
  const tiposDaArea = area.tipos.filter((t) => tipos.includes(t));
  const meus = daAba.filter((l) => l.estado === "tem" || l.estado === "em_uso").length;
  const prova = provaId ? (todas.find((l) => chave(l.item) === provaId) ?? null) : null;
  const visual = estado ? montarVisual(catalogo, estado.equipado, estado.especiais, prova?.item ?? null) : montarVisual(catalogo, { moldura: null, cor: null, emblema: null, especiais: [] }, [], prova?.item ?? null);
  const nomeDe = (id: string | null, tipo: TipoLoja) => (id ? (catalogo.find((i) => i.tipo === tipo && i.id === id)?.nome ?? null) : null);
  const usando = estado ? (tipos.map((t) => [t, nomeDe(estado.equipado[t], t)] as const).filter(([, n]) => n) as [TipoLoja, string][]) : [];
  const loginAberto = sistema("perfil").visivel;

  const equiparItem = (tipo: TipoLoja, id: string | null) => fetcher.submit({ intent: "equipar", slot: tipo, id: id ?? "" }, { method: "post" });
  const compra = linhaDe0(comprando);
  function linhaDe0(c: string | null) {
    return c ? (todas.find((l) => chave(l.item) === c) ?? null) : null;
  }
  const enviandoCompra = ocupado && fetcher.formData?.get("intent") === "comprar";
  const respostaCompra = resp && resp.intent !== "equipar" && !resp.ok ? resp : undefined;
  const resumo = `${lista.length} ${PLURAL_TIPO[aba]}${logado ? ` · você tem ${meus}` : ""}`;
  const vazio =
    ver === "meus" ? "Você ainda não tem itens aqui. Prove um item tocando na prévia." : ver === "cabe" ? "Nada cabe no seu saldo agora. O check-in paga AP Coins todo dia." : "Novidades em breve.";

  return (
    <div>
      <PageHeader label="Loja" title="Personalize seu" destaque="perfil" intro="Molduras, cores do nome e emblemas. Aparecem no seu perfil e nos seus comentários.">
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {estado ? (
            <>
              <Pilula tom="coin">{nf.format(estado.saldo)} AP Coins</Pilula>
              <Pilula>Nível {estado.nivel}</Pilula>
              {estado.desconto > 0 && <Pilula tom="coin">Premium {estado.plano ? estado.plano[0].toUpperCase() + estado.plano.slice(1) : ""} · {estado.desconto}% de desconto</Pilula>}
            </>
          ) : (
            <div className="text-sm text-ink-soft">
              {loginAberto ? (
                <>
                  Para comprar e usar, entre na sua conta. <BotoesConta redirect="/loja" className="py-1.5 font-semibold text-link" />
                </>
              ) : (
                "As contas abrem em breve."
              )}
            </div>
          )}
        </div>
      </PageHeader>
      <div className={PAGINA_SEM_TOPO}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="lg:order-2">
            <PainelVisual avatar={avatar} nome={nome} username={username} visual={visual} usando={usando} prova={prova} aoVoltar={() => setProvaId(null)} aoComprar={() => prova && setComprando(chave(prova.item))} aoUsar={() => prova && equiparItem(prova.item.tipo, prova.item.id)} aoTirar={(t) => equiparItem(t, null)} ocupado={ocupado} logado={logado} checkinVisivel={sistema("checkin").visivel} />
          </div>
          <div className="min-w-0 lg:order-1">
            {areasAbertas.length > 0 && <Abas itens={areasAbertas.map((a) => ({ to: `?area=${a.id}`, rotulo: a.rotulo }))} ativo={`?area=${area.id}`} />}
            <NavLoja tipos={tiposDaArea} ativo={aba} ver={ver} />
            <div className="mt-4">
              <FiltrosLoja aba={SLUG_TIPO[aba]} ver={ver} grupo={grupoAtivo} grupos={grupos} resumo={resumo} logado={logado} />
            </div>
            {aviso && (
              <p role="status" className="mt-4 text-sm text-ok">
                Comprado. Pode levar alguns minutos para aparecer no seu perfil.
              </p>
            )}
            {resp && !resp.ok && resp.intent !== "comprar" && resp.erro && !comprando && (
              <p role="alert" className="mt-4 text-sm text-brand dark:text-glow">
                Não foi possível salvar. Tente de novo.
              </p>
            )}
            {lista.length ? (
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {lista.map((l) => (
                  <CartaoItem key={chave(l.item)} linha={l} avatar={avatar} nome={nome} provando={provaId === chave(l.item)} desconto={estado?.desconto ?? 0} comprado={l.estado === "tem" || l.estado === "em_uso"} aoProvar={() => setProvaId(provaId === chave(l.item) ? null : chave(l.item))} aoComprar={() => setComprando(chave(l.item))} aoUsar={() => equiparItem(l.item.tipo, l.item.id)} aoTirar={() => equiparItem(l.item.tipo, null)} ocupado={ocupado} loginAberto={loginAberto} />
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <Vazio>{vazio}</Vazio>
              </div>
            )}
            {aba === "emblema" && estado && <EmblemasEspeciais key={estado.equipado.especiais.join()} especiais={estado.especiais} usando={estado.equipado.especiais} max={maxEspeciais} ocupado={ocupado} aoSalvar={(ids) => fetcher.submit({ intent: "equipar", slot: "especiais", ids: JSON.stringify(ids) }, { method: "post" })} />}
          </div>
        </div>
      </div>
      <ConfirmarCompra
        linha={compra}
        saldo={estado?.saldo ?? 0}
        desconto={estado?.desconto ?? 0}
        enviando={Boolean(enviandoCompra)}
        resposta={respostaCompra}
        aoFechar={() => setComprando(null)}
        aoConfirmar={(precoVisto, usar) => compra && fetcher.submit({ intent: "comprar", tipo: compra.item.tipo, id: compra.item.id, pedido: pedidoDaCompra(compra.item), precoVisto: String(precoVisto), usar: usar ? "1" : "0" }, { method: "post" })}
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
