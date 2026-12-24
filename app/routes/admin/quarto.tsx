// Quarto otaku (/admin/quarto): catálogo do mundo otaku (móveis e roupas). Lista com abas de tipo e de
// status, busca, filtros por categoria e coleção, importar o kit, duplicar, esconder/pôr à venda e apagar rascunho.
// Miniaturas que faltam são fotografadas no navegador (3D por lazy). docs/plano-quarto-otaku.md, Tela 1.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Form, Link, useFetcher, useRevalidator, useSearchParams } from "react-router";
import { Camera, Coins, LayoutGrid, Copy, Download, EyeOff, Gem, Home, Loader2, MoreVertical, Pencil, Plus, RefreshCw, Search, Shirt, ShoppingBag, Sofa, Trash2 } from "lucide-react";
import type { Route } from "./+types/quarto";
import { Abas, Aviso, Botao, Cabecalho, Confirmar, corOpcao, Selo, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { CATEGORIAS_MOVEL, COLECOES, ROTULO_STATUS, SLOTS, rotuloCategoria, rotuloColecao, rotuloSlot, type StatusItem } from "~/lib/mundo/categorias";
import { requireAdmin } from "~/server/auth/viewer.server";
import { apagarItem, atualizarKit, contarKitAntigo, contarKitDiferente, duplicarItem, importarKitMoveis, importarKitVestiveis, listarItens, mudarStatus, type ItemMundo, type TipoItem } from "~/server/mundo/catalogo.server";
import type { ItemParaFoto } from "~/components/mundo/3d/Fotografo3D";
import { previaDaVitrine } from "~/server/mundo/loja-quarto.server";

export const meta = () => adminMeta("Quarto otaku");

const Fotografo3D = lazy(() => import("~/components/mundo/3d/Fotografo3D"));

const STATUS: (StatusItem | "todos")[] = ["todos", "active", "draft", "hidden"];

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const sp = new URL(request.url).searchParams;
  const tipo: TipoItem = sp.get("tipo") === "vestivel" ? "vestivel" : "movel";
  const st = sp.get("status") as StatusItem | "todos" | null;
  const status = st && STATUS.includes(st) ? st : "todos";
  const categoria = sp.get("cat") ?? "";
  const pequenos = sp.get("pequenos") === "1" && tipo === "movel";
  const colecao = sp.get("col") ?? "";
  const q = (sp.get("q") ?? "").slice(0, 60);
  try {
    const [r, kitAntigo, kitDiferente] = await Promise.all([listarItens({ tipo, status, categoria: categoria || undefined, colecao: colecao || undefined, q, pequenos }), contarKitAntigo(tipo), contarKitDiferente(tipo)]);
    const vitrine = tipo === "movel" ? await previaDaVitrine() : null;
    return { erro: false as const, vitrine, tipo, status, categoria, colecao, q, pequenos, kitAntigo, kitDiferente, ...r };
  } catch (e) {
    console.error(`[quarto] não consegui listar: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true as const, vitrine: null, tipo, status, categoria, colecao, q, pequenos, kitAntigo: 0, kitDiferente: 0, itens: [] as ItemMundo[], contagem: { todos: 0, draft: 0, active: 0, hidden: 0 }, porTipo: { movel: 0, vestivel: 0 } };
  }
}

type Resp = { ok: boolean; msg: string; novos?: number; editados?: { slug: string; name: string }[] };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  const id = Number(f.get("id"));
  try {
    switch (intent) {
      case "importar-kit": {
        if (f.get("tipo") === "vestivel") {
          const n = await importarKitVestiveis();
          return { ok: true, novos: n, msg: n ? `${n} roupas e acessórios do kit entraram no catálogo.` : "0 novos: o kit de roupas já está todo no catálogo." };
        }
        const n = await importarKitMoveis();
        return { ok: true, novos: n, msg: n ? `${n} móveis do kit entraram no catálogo.` : "0 novos: o kit já está todo no catálogo." };
      }
      case "atualizar-kit": {
        // visual do QG: troca o desenho dos itens do kit que ainda estão como o kit antigo (docs/plano-quarto-visual-qg.md)
        const tipo: TipoItem = f.get("tipo") === "vestivel" ? "vestivel" : "movel";
        const r = await atualizarKit(tipo, f.get("forcar") === "1");
        console.log(`[quarto] atualizar kit (${tipo}): ${r.trocados} trocados, ${r.jaNovos} já novos, ${r.editados.length} editados`);
        const msg = r.trocados
          ? `${r.trocados} ${r.trocados === 1 ? "item trocado" : "itens trocados"} pelo desenho novo; as miniaturas estão sendo refeitas.`
          : `0 trocados: ${r.jaNovos} já estão com o desenho novo.`;
        return { ok: true, msg, novos: r.trocados, editados: r.editados };
      }
      case "duplicar": {
        const novo = await duplicarItem(id);
        return novo ? { ok: true, msg: "Cópia criada como rascunho." } : { ok: false, msg: "Item não encontrado." };
      }
      case "status": {
        const s = String(f.get("status")) as StatusItem;
        return (await mudarStatus(id, s)) ? { ok: true, msg: `Agora: ${ROTULO_STATUS[s] ?? s}.` } : { ok: false, msg: "Não deu para mudar o status." };
      }
      case "apagar":
        return (await apagarItem(id)) ? { ok: true, msg: "Rascunho apagado." } : { ok: false, msg: "Só rascunhos que nenhum quarto usa podem ser apagados." };
    }
    return { ok: false, msg: "Ação desconhecida." };
  } catch (e) {
    console.error(`[quarto] ação ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para concluir agora. Tente de novo." };
  }
}

const fmt = new Intl.NumberFormat("pt-BR");

function href(sp: URLSearchParams, mudar: Record<string, string | null>) {
  const n = new URLSearchParams(sp);
  for (const [k, v] of Object.entries(mudar)) {
    if (v) n.set(k, v);
    else n.delete(k);
  }
  const s = n.toString();
  return `/admin/quarto${s ? `?${s}` : ""}`;
}

async function enviarFoto(id: number, png: string) {
  const blob = await (await fetch(png)).blob();
  const fd = new FormData();
  fd.set("arquivo", blob, `item-${id}.png`);
  fd.set("tipo", "miniatura");
  fd.set("id", String(id));
  const r = await fetch("/admin/quarto/imagem", { method: "POST", body: fd });
  if (!r.ok) throw new Error("falhou");
}

export default function Quarto({ loaderData: d }: Route.ComponentProps) {
  const [sp] = useSearchParams();
  const kit = useFetcher<Resp>();
  const rev = useRevalidator();
  const semFoto = d.itens.filter((i) => !i.thumbUrl);
  const [fotografando, setFotografando] = useState<ItemParaFoto[] | null>(null);
  const [feitas, setFeitas] = useState(0);
  const importou = useRef(false);
  const [forcar, setForcar] = useState(false);
  const filtradoKit = Boolean(sp.get("q") || sp.get("cat") || sp.get("col") || sp.get("pequenos") || (sp.get("status") && sp.get("status") !== "todos"));

  const comecarFotos = useCallback(() => {
    setFeitas(0);
    setFotografando(semFoto.map((i) => ({ id: i.id, modelo: i.model, parede: i.placement === "parede", imagem: i.imageUrl, slot: i.kind === "vestivel" ? i.slot : null, url: i.format === "glb" ? i.modelUrl : null })));
  }, [semFoto]);

  // Depois de importar o kit, as miniaturas são tiradas na hora.
  useEffect(() => {
    if (kit.state === "idle" && kit.data?.novos && !importou.current) importou.current = true;
  }, [kit.state, kit.data]);
  useEffect(() => {
    if (importou.current && rev.state === "idle" && semFoto.length && !fotografando) {
      importou.current = false;
      comecarFotos();
    }
  }, [semFoto.length, rev.state, fotografando, comecarFotos]);

  const fim = useCallback(() => {
    setFotografando(null);
    rev.revalidate();
  }, [rev]);

  const movel = d.tipo === "movel";
  const filtrado = Boolean(d.q || d.categoria || d.colecao || d.pequenos || d.status !== "todos");
  const chips = movel ? CATEGORIAS_MOVEL : SLOTS;

  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Quarto otaku"
        desc="Móveis, objetos e roupas do mundo otaku. Os preços valem quando a loja abrir."
        acoes={
          <>
            <Botao variante="primario" icone={Plus} href={d.tipo === "vestivel" ? "/admin/quarto/novo?tipo=vestivel" : "/admin/quarto/novo?tipo=movel"}>
              {d.tipo === "vestivel" ? "Nova roupa" : "Novo móvel"}
            </Botao>
            <Botao icone={Shirt} href="/admin/quarto/avatar">
              Provador
            </Botao>
            <Botao icone={Home} href="/admin/quarto/teste">
              Quarto de teste
            </Botao>
            <Botao icone={LayoutGrid} href="/admin/quarto/modelos">
              Quartos-modelo
            </Botao>
          </>
        }
      />

      {d.vitrine && (
        <p className="rounded-xl border border-line bg-surface p-3 text-[0.85rem]">
          <strong>Vitrine da semana:</strong> {d.vitrine.esta.length ? d.vitrine.esta.join(", ") : "nenhum móvel marcado como “Só na vitrine” (o cartão não aparece no site)."}
          {d.vitrine.proxima.length > 0 && <span className="block text-ink-soft">Próxima: {d.vitrine.proxima.join(", ")}</span>}
        </p>
      )}

      <Abas
        ativo={d.tipo}
        itens={[
          { id: "movel", rotulo: "Móveis", href: "/admin/quarto", n: d.porTipo.movel },
          { id: "vestivel", rotulo: "Roupas e acessórios", href: "/admin/quarto?tipo=vestivel", n: d.porTipo.vestivel },
        ]}
      />

      {d.erro && <Aviso tom="erro">Não consegui ler o catálogo agora. Se a migration 023 ainda não rodou, ela entra no próximo deploy.</Aviso>}
      {kit.data && <Aviso tom={kit.data.ok ? "ok" : "erro"}>{kit.data.msg}</Aviso>}
      {kit.data?.editados && kit.data.editados.length > 0 && (
        <Aviso tom="aviso">
          <span>
            Estes você mudou no montador e não foram trocados: {kit.data.editados.map((e) => e.name).join(", ")}.{" "}
            <button type="button" onClick={() => setForcar(true)} className="font-semibold underline">
              Trocar também estes
            </button>
          </span>
        </Aviso>
      )}
      {d.kitAntigo > 0 && !filtradoKit && (
        <Aviso tom="info">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>
              {d.kitAntigo} {d.kitAntigo === 1 ? "item do kit ainda está" : "itens do kit ainda estão"} com um desenho antigo do kit. Atualizar troca pelo desenho atual (ids, variantes e preços continuam).
            </span>
            <kit.Form method="post">
              <input type="hidden" name="intent" value="atualizar-kit" />
              <input type="hidden" name="tipo" value={d.tipo} />
              <Botao icone={RefreshCw} ocupado={kit.state !== "idle"} type="submit" className="!h-8">
                Atualizar kit
              </Botao>
            </kit.Form>
          </span>
        </Aviso>
      )}
      {d.kitAntigo === 0 && d.kitDiferente > 0 && !filtradoKit && (
        <Aviso tom="info">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>
              {d.kitDiferente} {d.kitDiferente === 1 ? "item do kit está" : "itens do kit estão"} diferente{d.kitDiferente === 1 ? "" : "s"} do desenho atual (uma versão anterior do kit ou mudança no montador).
            </span>
            <Botao icone={RefreshCw} ocupado={kit.state !== "idle"} type="button" className="!h-8" onClick={() => setForcar(true)}>
              Atualizar kit para o desenho atual
            </Botao>
          </span>
        </Aviso>
      )}
      <Confirmar
        aberto={forcar}
        titulo="Trocar também os que você mudou?"
        texto="Você perde as mudanças feitas no montador nesses itens. Ids, variantes e preços continuam iguais."
        botao="Trocar pelo desenho do kit"
        onConfirmar={() => {
          setForcar(false);
          kit.submit({ intent: "atualizar-kit", tipo: d.tipo, forcar: "1" }, { method: "post" });
        }}
        onCancelar={() => setForcar(false)}
      />

      {fotografando ? (
        <Aviso tom="info">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Tirando as miniaturas: {feitas} de {fotografando.length}. Não feche a aba.
          </span>
        </Aviso>
      ) : (
        semFoto.length > 0 && (
          <Aviso tom="aviso">
            <span className="flex flex-wrap items-center gap-3">
              {semFoto.length === 1 ? "1 item está sem miniatura." : `${fmt.format(semFoto.length)} itens estão sem miniatura.`}
              <Botao icone={Camera} onClick={comecarFotos} className="!h-8">
                Tirar miniaturas
              </Botao>
            </span>
          </Aviso>
        )
      )}
      {fotografando && (
        <Suspense fallback={null}>
        <Fotografo3D
          itens={fotografando}
          onFoto={async (id, png) => {
            await enviarFoto(id, png);
            setFeitas((n) => n + 1);
          }}
          onFim={fim}
        />
        </Suspense>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Status" className="inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {STATUS.map((s) => (
              <Link key={s} to={href(sp, { status: s === "todos" ? null : s })} preventScrollReset aria-current={d.status === s ? "page" : undefined} className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.8rem] font-semibold whitespace-nowrap ${corOpcao(d.status === s)}`}>
                {s === "todos" ? "Todos" : ROTULO_STATUS[s]}
                <span className="tabular-nums opacity-70">{fmt.format(d.contagem[s])}</span>
              </Link>
            ))}
          </nav>
          <Form method="get" className="relative ml-auto w-full sm:w-64" role="search">
            {d.tipo === "vestivel" && <input type="hidden" name="tipo" value="vestivel" />}
            {d.status !== "todos" && <input type="hidden" name="status" value={d.status} />}
            {d.categoria && <input type="hidden" name="cat" value={d.categoria} />}
            {d.colecao && <input type="hidden" name="col" value={d.colecao} />}
            {d.pequenos && <input type="hidden" name="pequenos" value="1" />}
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input name="q" defaultValue={d.q} placeholder="Buscar item" aria-label="Buscar item" className="h-10 w-full rounded-full border border-line bg-surface pr-3 pl-9 text-[0.9rem] outline-none focus:border-ink-soft" />
          </Form>
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap">
          {movel && (
            <Link to={href(sp, { pequenos: d.pequenos ? null : "1" })} preventScrollReset aria-current={d.pequenos ? "true" : undefined} className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[0.8rem] font-semibold ${d.pequenos ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft hover:text-ink"}`}>
              Pequenos
            </Link>
          )}
          {chips.map((c) => (
            <Link key={c.id} to={href(sp, { cat: d.categoria === c.id ? null : c.id })} preventScrollReset className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[0.8rem] font-semibold ${d.categoria === c.id ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft hover:text-ink"}`}>
              {c.rotulo}
            </Link>
          ))}
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap">
          {COLECOES.map((c) => (
            <Link key={c.id} to={href(sp, { col: d.colecao === c.id ? null : c.id })} preventScrollReset className={`inline-flex h-7 shrink-0 items-center rounded-full border px-2.5 text-[0.75rem] font-semibold ${d.colecao === c.id ? "border-brand bg-brand text-brand-ink" : "border-dashed border-line text-ink-soft hover:text-ink"}`}>
              {c.rotulo}
            </Link>
          ))}
        </div>
      </div>

      {d.itens.length === 0 ? (
        filtrado ? (
          <Vazio icone={Search} titulo="Nada com esse filtro." acao={<Botao href={movel ? "/admin/quarto" : "/admin/quarto?tipo=vestivel"}>Limpar filtros</Botao>} />
        ) : movel ? (
          <Vazio
            icone={Sofa}
            titulo="Nenhum item ainda"
            texto="Comece pelo kit otaku (24 móveis) ou monte o primeiro."
            acao={
              <div className="flex flex-wrap justify-center gap-2">
                <kit.Form method="post">
                  <input type="hidden" name="intent" value="importar-kit" />
                  <input type="hidden" name="tipo" value="movel" />
                  <Botao variante="primario" icone={Download} ocupado={kit.state !== "idle"} type="submit">
                    Importar kit
                  </Botao>
                </kit.Form>
                <Botao icone={Plus} href="/admin/quarto/novo?tipo=movel">
                  Novo móvel
                </Botao>
              </div>
            }
          />
        ) : (
          <Vazio
            icone={Shirt}
            titulo="Nenhuma roupa ainda"
            texto="Comece pelo kit otaku (30 roupas e acessórios) ou monte a primeira."
            acao={
              <div className="flex flex-wrap justify-center gap-2">
                <kit.Form method="post">
                  <input type="hidden" name="intent" value="importar-kit" />
                  <input type="hidden" name="tipo" value="vestivel" />
                  <Botao variante="primario" icone={Download} ocupado={kit.state !== "idle"} type="submit">
                    Importar kit
                  </Botao>
                </kit.Form>
                <Botao icone={Plus} href="/admin/quarto/novo?tipo=vestivel">
                  Nova roupa
                </Botao>
              </div>
            }
          />
        )
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {d.itens.map((i) => (
              <CartaoItem key={i.id} i={i} />
            ))}
          </ul>
          {!filtrado && (
            <kit.Form method="post" className="self-start">
              <input type="hidden" name="intent" value="importar-kit" />
              <input type="hidden" name="tipo" value={d.tipo} />
              <Botao icone={Download} ocupado={kit.state !== "idle"} type="submit">
                Importar o que faltar do kit
              </Botao>
            </kit.Form>
          )}
        </>
      )}
    </div>
  );
}

const TOM_STATUS: Record<StatusItem, "ok" | "neutro" | "aviso"> = { active: "ok", draft: "neutro", hidden: "aviso" };

function CartaoItem({ i }: { i: ItemMundo }) {
  const f = useFetcher<Resp>();
  const [menu, setMenu] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const caixa = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!menu) return;
    const fora = (e: MouseEvent) => !caixa.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [menu]);
  const enviar = (dados: Record<string, string>) => {
    setMenu(false);
    f.submit({ ...dados, id: String(i.id) }, { method: "post" });
  };
  const tamanho = i.kind === "movel" ? `${i.placement === "parede" ? `${i.w}×${i.h} na parede` : `${i.w}×${i.d}`}${i.surfaceH !== null ? " · tampo" : ""}${i.small ? " · pequeno" : ""}${i.model.glb ? ` · ${fmt.format(i.model.glb.tris)} triângulos` : ""}` : rotuloSlot(i.slot);
  const Moeda = i.currency === "rubis" ? Gem : Coins;
  const ocupado = f.state !== "idle";
  return (
    <li ref={caixa} className="group relative flex flex-col rounded-2xl border border-line bg-surface shadow-card transition-[border-color,box-shadow] duration-150 hover:border-brand/40">
      <Link to={`/admin/quarto/${i.id}`} className="block rounded-t-2xl bg-sunken" style={{ backgroundImage: "radial-gradient(circle at 50% 60%, #ffffff 0%, transparent 70%)" }} aria-label={`Editar ${i.name}`}>
        <div className="aspect-square transition-transform duration-150 group-hover:-translate-y-0.5">
          {i.thumbUrl ? <img src={i.thumbUrl} alt="" loading="lazy" className="size-full object-contain p-3" /> : <div className="grid size-full place-items-center text-ink-soft/50"><Sofa className="size-10" aria-hidden /></div>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/admin/quarto/${i.id}`} className="text-[0.92rem] leading-snug font-bold hover:underline">
            {i.name}
          </Link>
          <button type="button" onClick={() => setMenu((m) => !m)} aria-label={`Mais ações para ${i.name}`} aria-expanded={menu} className="-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink">
            {ocupado ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <MoreVertical className="size-4" aria-hidden />}
          </button>
        </div>
        <p className="text-[0.75rem] text-ink-soft">
          {i.kind === "movel" ? rotuloCategoria(i.category) : rotuloSlot(i.slot)} · {tamanho}
          {i.collection && ` · ${rotuloColecao(i.collection)}`}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          <span className="inline-flex items-center gap-1 text-[0.8rem] font-bold tabular-nums">
            <Moeda className={`size-3.5 ${i.currency === "rubis" ? "text-[#c2352b]" : "text-[#d99a1e]"}`} aria-hidden />
            {i.price ? fmt.format(i.price) : "Grátis"}
          </span>
          <Selo tom={TOM_STATUS[i.status]}>{ROTULO_STATUS[i.status]}</Selo>
          {i.starter && <Selo tom="info">Kit inicial</Selo>}
          {i.format === "glb" && <Selo tom="info">3D</Selo>}
        </div>
        <div className="flex gap-1" aria-label="Variantes">
          {i.model.variantes.map((v) => (
            <span key={v.nome} title={v.nome} className="size-3.5 rounded-full border border-line" style={{ background: v.cor2 ? `linear-gradient(135deg, ${v.cor1} 50%, ${v.cor2} 50%)` : v.cor1 }} />
          ))}
        </div>
        {f.data && !f.data.ok && <p className="text-[0.75rem] text-brand dark:text-glow">{f.data.msg}</p>}
      </div>
      {menu && (
        <div role="menu" className="absolute top-12 right-2 z-20 w-52 rounded-xl border border-line bg-surface p-1 shadow-lg">
          <Link role="menuitem" to={`/admin/quarto/${i.id}`} className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-[0.85rem] hover:bg-sunken">
            <Pencil className="size-4" aria-hidden /> Abrir no montador
          </Link>
          <button role="menuitem" type="button" onClick={() => enviar({ intent: "duplicar" })} className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[0.85rem] hover:bg-sunken">
            <Copy className="size-4" aria-hidden /> Duplicar
          </button>
          <Link role="menuitem" to={i.kind === "movel" ? `/admin/quarto/teste?item=${i.id}` : `/admin/quarto/avatar?item=${i.id}`} className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-[0.85rem] hover:bg-sunken">
            <Home className="size-4" aria-hidden /> Testar
          </Link>
          {i.status === "active" ? (
            <button role="menuitem" type="button" onClick={() => enviar({ intent: "status", status: "hidden" })} className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[0.85rem] hover:bg-sunken">
              <EyeOff className="size-4" aria-hidden /> Esconder
            </button>
          ) : (
            <button role="menuitem" type="button" onClick={() => enviar({ intent: "status", status: "active" })} className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[0.85rem] hover:bg-sunken">
              <ShoppingBag className="size-4" aria-hidden /> Pôr à venda
            </button>
          )}
          {i.status === "draft" && (
            <button role="menuitem" type="button" onClick={() => (setMenu(false), setConfirmar(true))} className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[0.85rem] text-brand hover:bg-sunken dark:text-glow">
              <Trash2 className="size-4" aria-hidden /> Apagar
            </button>
          )}
        </div>
      )}
      <Confirmar aberto={confirmar} titulo="Apagar este rascunho?" texto={`“${i.name}” sai do catálogo de vez. Não dá para desfazer.`} botao="Apagar" onConfirmar={() => (setConfirmar(false), enviar({ intent: "apagar" }))} onCancelar={() => setConfirmar(false)} />
    </li>
  );
}
