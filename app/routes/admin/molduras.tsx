// Molduras (/admin/molduras): o catálogo da Loja, com quantas pessoas têm e usam cada uma, à venda, ordem e edição.
// docs/plano-painel-molduras-emblemas-receita.md, fatias 1 a 3.
import { useCallback, useState } from "react";
import { Link, useFetcher, useSearchParams } from "react-router";
import { ArrowDown, ArrowUp, Copy, Pencil, Plus, Trash2 } from "lucide-react";
import type { Route } from "./+types/molduras";
import { EditorMoldura, molduraVazia, NOME_CATEGORIA, NOME_RARIDADE } from "~/components/admin/EditorMoldura";
import { JanelaDonos } from "~/components/admin/JanelaDonos";
import { Botao, Cabecalho, Confirmar, Numero, Selo, Vazio } from "~/components/admin/ui";
import { Interruptor } from "~/components/Interruptor";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { adminMeta } from "~/lib/admin-meta";
import { ABAS_MOLDURA, ID_MOLDURA, abaDaMoldura, emPromocao, periodo, validarMoldura, vendavel, type AbaMoldura } from "~/lib/loja/admin-regras";
import { alternarMoldura, apagarMoldura, criarMoldura, listarMolduras, moverMoldura, salvarMoldura, type MolduraAdmin } from "~/server/admin/loja-admin.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { sameOrigin } from "~/server/http.server";

export const meta = () => adminMeta("Molduras");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return listarMolduras();
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  if (!sameOrigin(request)) return { ok: false as const, erro: "Pedido recusado. Recarregue a página." };
  const f = Object.fromEntries(await request.formData());
  const id = String(f.id ?? "");
  const nao = { ok: false as const, erro: "Moldura não encontrada." };
  try {
    if (f.intent === "ativo") return (await alternarMoldura(id, f.valor === "1")) ? { ok: true as const } : nao;
    if (f.intent === "mover") {
      await moverMoldura(id, f.valor === "-1" ? -1 : 1);
      return { ok: true as const };
    }
    if (f.intent === "criar") {
      const v = validarMoldura(f);
      const erros = { ...(v.ok ? {} : v.erros), ...(ID_MOLDURA.test(id) ? {} : { id: "De 3 a 60: letras minúsculas, números e hífen." }) };
      if (!v.ok || Object.keys(erros).length) return { ok: false as const, erros };
      return (await criarMoldura(id, v.dados)) === "ok" ? { ok: true as const } : { ok: false as const, erros: { id: "Esse identificador já existe." } };
    }
    if (f.intent === "apagar") {
      const r = await apagarMoldura(id);
      if (r === "ok") return { ok: true as const };
      if (r === "com_dono") return { ok: false as const, erro: "Alguém já tem esta moldura. Desligue “À venda” em vez de apagar." };
      return r === "de_nivel" ? { ok: false as const, erro: "Esta moldura é prêmio de um nível (Níveis)." } : nao;
    }
    if (f.intent === "salvar") {
      const v = validarMoldura(f);
      if (!v.ok) return { ok: false as const, erros: v.erros };
      return (await salvarMoldura(id, v.dados)) ? { ok: true as const } : nao;
    }
  } catch (e) {
    console.error(`[molduras] admin: ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return { ok: false as const, erro: "Não foi possível salvar agora." };
  }
  return { ok: false as const, erro: "Pedido inválido." };
}

const nf = new Intl.NumberFormat("pt-BR");
const diaMes = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const ORDENS = { loja: "Ordem da Loja", donos: "Mais pessoas têm", usando: "Mais usadas", vendas: "Mais vendidas em 30 dias", paradas: "Sem vendas primeiro" } as const;
const botaoIcone = "grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";

function CartaoMoldura({ m, mover, onEditar, onDuplicar, onDonos }: { m: MolduraAdmin; mover: { sobe: boolean; desce: boolean } | null; onEditar: () => void; onDuplicar: () => void; onDonos: () => void }) {
  const f = useFetcher<{ ok: boolean; erro?: string }>();
  const [apagar, setApagar] = useState(false);
  const aba = abaDaMoldura(m);
  const ativa = f.formData?.get("intent") === "ativo" ? f.formData.get("valor") === "1" : m.ativa;
  const p = periodo(m.de, m.ate);
  const promo = emPromocao(m.promo, m.promoAte);
  const fora = vendavel(aba) && (!ativa || p !== "aberto");
  const enviar = (intent: string, valor: string) => f.submit({ intent, id: m.id, valor }, { method: "post" });
  const moeda = m.moeda === "rubis" ? "Rubis" : "AP";
  return (
    <li className={`flex flex-wrap gap-4 rounded-[14px] border border-line bg-surface p-4 hover:border-ink/20 ${fora ? "opacity-60" : ""}`}>
      <span className="grid place-items-center self-start rounded-xl bg-sunken p-3">
        <AvatarMoldura src="/logo-192.png" nome={m.nome} tamanho={72} moldura={{ imagem: m.imagem, encaixe: m.encaixe }} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{m.nome}</p>
        {m.anime && <p className="truncate text-[0.8rem] text-ink-soft">{m.anime}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-1.5">
          <Selo>{NOME_CATEGORIA[m.categoria as keyof typeof NOME_CATEGORIA] ?? m.categoria}</Selo>
          <Selo tom={m.raridade === "lendario" ? "aviso" : "info"}>{NOME_RARIDADE[m.raridade as keyof typeof NOME_RARIDADE] ?? m.raridade}</Selo>
          {/\.gif($|\?)/i.test(m.imagem) && <Selo>GIF</Selo>}
          {p === "agendado" && m.de && <Selo tom="aviso">A partir de {diaMes(m.de)}</Selo>}
          {p === "encerrado" && <Selo>Venda encerrada</Selo>}
          {p === "aberto" && m.ate && <Selo tom="aviso">Até {diaMes(m.ate)}</Selo>}
        </p>
        <p className="mt-2 text-[0.85rem] font-semibold tabular-nums">
          {m.nivel != null ? `Prêmio do nível ${m.nivel}` : promo ? <><s className="text-ink-soft">{nf.format(m.preco)}</s> {nf.format(m.promo!)} {moeda}</> : `${nf.format(m.preco)} ${moeda}`}
        </p>
        <p className="mt-1 text-[0.8rem] text-ink-soft">
          <button type="button" onClick={onDonos} className="underline underline-offset-2 hover:text-ink">
            <strong className="text-ink">{nf.format(m.donos)}</strong> têm
          </button>{" "}
          · {nf.format(m.usando)} usando · {nf.format(m.vendas30)} vendas em 30 dias
        </p>
        {f.data && !f.data.ok && <p role="alert" className="mt-1 text-[0.8rem] text-brand dark:text-glow">{f.data.erro}</p>}
      </div>
      <div className="flex w-full items-center justify-end gap-1 sm:w-auto sm:flex-col sm:items-end">
        {vendavel(aba) && <Interruptor ligado={ativa} rotulo={`${m.nome} à venda`} ocupado={f.state !== "idle"} onMudar={(v) => enviar("ativo", v ? "1" : "0")} />}
        <div className="flex sm:mt-auto">
          {mover && (
            <>
              <button type="button" className={botaoIcone} disabled={!mover.sobe || f.state !== "idle"} onClick={() => enviar("mover", "-1")} aria-label={`Subir ${m.nome}`}>
                <ArrowUp className="size-4" aria-hidden />
              </button>
              <button type="button" className={botaoIcone} disabled={!mover.desce || f.state !== "idle"} onClick={() => enviar("mover", "1")} aria-label={`Descer ${m.nome}`}>
                <ArrowDown className="size-4" aria-hidden />
              </button>
            </>
          )}
          <button type="button" className={botaoIcone} onClick={onEditar} aria-label={`Editar ${m.nome}`}>
            <Pencil className="size-4" aria-hidden />
          </button>
          <button type="button" className={botaoIcone} onClick={onDuplicar} aria-label={`Duplicar ${m.nome}`}>
            <Copy className="size-4" aria-hidden />
          </button>
          {m.donos === 0 && (
            <button type="button" className={`${botaoIcone} !text-brand dark:!text-glow`} disabled={f.state !== "idle"} onClick={() => setApagar(true)} aria-label={`Apagar ${m.nome}`}>
              <Trash2 className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </div>
      <Confirmar aberto={apagar} titulo={`Apagar “${m.nome}”?`} texto="Ninguém tem esta moldura, então ela some de vez." botao="Apagar" onCancelar={() => setApagar(false)} onConfirmar={() => (setApagar(false), enviar("apagar", ""))} />
    </li>
  );
}

export default function Molduras({ loaderData: d }: Route.ComponentProps) {
  const [sp, setSp] = useSearchParams();
  const [janela, setJanela] = useState<{ moldura: MolduraAdmin; criar: boolean } | null>(null);
  const fechar = useCallback(() => setJanela(null), []);
  const [donos, setDonos] = useState<MolduraAdmin | null>(null);
  const aba: AbaMoldura = ABAS_MOLDURA.find((a) => a.id === sp.get("aba"))?.id ?? "comum";
  const busca = sp.get("busca") ?? "";
  const ordem = (sp.get("ordem") ?? "loja") as keyof typeof ORDENS;
  const trocar = (chave: string, valor: string) => {
    const novo = new URLSearchParams(sp);
    if (valor) novo.set(chave, valor);
    else novo.delete(chave);
    setSp(novo, { replace: true, preventScrollReset: true });
  };

  const q = busca.trim().toLocaleLowerCase("pt-BR");
  const lista = d.molduras.filter((m) => (q ? `${m.nome} ${m.anime} ${m.id}`.toLocaleLowerCase("pt-BR").includes(q) : abaDaMoldura(m) === aba));
  if (ordem === "donos") lista.sort((a, b) => b.donos - a.donos);
  if (ordem === "usando") lista.sort((a, b) => b.usando - a.usando);
  if (ordem === "vendas") lista.sort((a, b) => b.vendas30 - a.vendas30);
  if (ordem === "paradas") lista.sort((a, b) => a.vendas30 - b.vendas30);
  const naOrdemDaLoja = !q && !(ordem in ORDENS && ordem !== "loja");

  const naLoja = d.molduras.filter((m) => vendavel(abaDaMoldura(m)) && m.ativa && periodo(m.de, m.ate) === "aberto");
  const promos = naLoja.filter((m) => emPromocao(m.promo, m.promoAte)).length;
  const proximaOrdem = Math.max(0, ...d.molduras.map((m) => m.ordem)) + 1;
  const duplicar = (m: MolduraAdmin) => setJanela({ criar: true, moldura: { ...m, id: `${m.id}-copia`.slice(0, 60), nome: `${m.nome} (cópia)`, ativa: false, ordem: proximaOrdem, donos: 0, usando: 0, vendas30: 0 } });
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Molduras" desc="Catálogo da Loja: imagem, encaixe no avatar, preço, quem tem e quem usa." acoes={<Botao variante="primario" icone={Plus} onClick={() => setJanela({ criar: true, moldura: molduraVazia(proximaOrdem) })}>Nova moldura</Botao>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero escuro rotulo="Na Loja agora" valor={nf.format(naLoja.length)} sub={promos ? `${promos} em promoção` : undefined} />
        <Numero rotulo="No catálogo" valor={nf.format(d.molduras.length)} />
        <Numero rotulo="Pessoas usando uma" valor={nf.format(d.pessoasUsando)} />
        <Numero rotulo="Vendas em 30 dias" valor={nf.format(d.vendas30)} sub={`${nf.format(d.ap30)} AP`} />
      </div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Categorias" className="flex flex-wrap gap-1.5">
          {ABAS_MOLDURA.map((a) => (
            <Link
              key={a.id}
              to={a.id === "comum" ? "/admin/molduras" : `?aba=${a.id}`}
              preventScrollReset
              aria-current={!q && a.id === aba ? "page" : undefined}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[0.85rem] font-bold ${!q && a.id === aba ? "bg-ink text-surface" : "border border-line bg-surface text-ink-soft hover:bg-sunken"}`}
            >
              {a.rotulo}
              <span className="tabular-nums opacity-70">{d.molduras.filter((m) => abaDaMoldura(m) === a.id).length}</span>
            </Link>
          ))}
        </nav>
        <div className="flex gap-2">
          <input type="search" value={busca} onChange={(e) => trocar("busca", e.target.value)} placeholder="Buscar em todas" aria-label="Buscar moldura" className="h-10 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-[0.9rem] max-sm:text-base lg:w-56" />
          <select value={ordem} onChange={(e) => trocar("ordem", e.target.value === "loja" ? "" : e.target.value)} aria-label="Ordenar" className="h-10 min-w-0 rounded-full border border-line bg-surface px-3 text-[0.9rem] max-sm:text-base">
            {Object.entries(ORDENS).map(([id, rotulo]) => (
              <option key={id} value={id}>{rotulo}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="text-[0.8rem] text-ink-soft">
        Desligar o interruptor tira da Loja sem tirar de quem já tem. Moldura nova começa desligada.
        {!q && aba === "evento" && " Molduras de evento não são vendidas: são dadas pela equipe."}
        {!q && aba === "nivel" && " Molduras de nível são entregues sozinhas quando a pessoa chega ao nível."}
      </p>
      {lista.length ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {lista.map((m, i) => (
            <CartaoMoldura key={m.id} m={m} mover={naOrdemDaLoja ? { sobe: i > 0, desce: i < lista.length - 1 } : null} onEditar={() => setJanela({ criar: false, moldura: m })} onDuplicar={() => duplicar(m)} onDonos={() => setDonos(m)} />
          ))}
        </ul>
      ) : (
        <Vazio titulo="Nenhuma moldura aqui." />
      )}
      {janela && <EditorMoldura key={`${janela.criar}-${janela.moldura.id}`} {...janela} onFechar={fechar} />}
      {donos && <JanelaDonos tipo="moldura" id={donos.id} nome={donos.nome} onFechar={() => setDonos(null)} />}
    </div>
  );
}
