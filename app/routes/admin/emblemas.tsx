// Emblemas (/admin/emblemas): os personalizados (dados pelo painel) e os vendidos na Loja.
// docs/plano-painel-molduras-emblemas-receita.md, fatia 4.
import { useCallback, useState } from "react";
import { Link, useFetcher, useSearchParams } from "react-router";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import type { Route } from "./+types/emblemas";
import { EditorCosmetico } from "~/components/admin/EditorCosmetico";
import { EditorEmblemaPersonalizado } from "~/components/admin/EditorEmblemaPersonalizado";
import { JanelaDonos } from "~/components/admin/JanelaDonos";
import { Botao, Cabecalho, Confirmar, corFiltro, Numero, Selo, Vazio } from "~/components/admin/ui";
import { Interruptor } from "~/components/Interruptor";
import { EmblemaNick } from "~/components/visual/EmblemaNick";
import { GlifoEmblema } from "~/components/visual/GlifoEmblema";
import { adminMeta } from "~/lib/admin-meta";
import { NOME_PROTEGIDO, emPromocao, periodo, validarCosmetico, validarPersonalizado } from "~/lib/loja/admin-regras";
import {
  alternarEmblema, apagarPersonalizado, criarPersonalizado, listarEmblemas, moverPersonalizado, salvarEmblemaNick, salvarPersonalizado,
  type EmblemaNickAdmin, type PersonalizadoAdmin,
} from "~/server/admin/loja-admin.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { sameOrigin } from "~/server/http.server";

export const meta = () => adminMeta("Emblemas");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return listarEmblemas();
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  if (!sameOrigin(request)) return { ok: false as const, erro: "Pedido recusado. Recarregue a página." };
  const f = Object.fromEntries(await request.formData());
  const id = String(f.id ?? "");
  const nao = { ok: false as const, erro: "Emblema não encontrado." };
  try {
    if (f.intent === "ativo") return (await alternarEmblema(id, f.valor === "1")) ? { ok: true as const } : nao;
    if (f.intent === "salvar-loja") {
      const v = validarCosmetico(f);
      if (!v.ok) return { ok: false as const, erros: v.erros };
      return (await salvarEmblemaNick(id, v.dados)) ? { ok: true as const } : nao;
    }
    if (f.intent === "criar" || f.intent === "salvar") {
      const v = validarPersonalizado(f);
      if (!v.ok) return { ok: false as const, erros: v.erros };
      if (f.intent === "criar") {
        await criarPersonalizado(v.dados);
        return { ok: true as const };
      }
      const r = await salvarPersonalizado(id, v.dados);
      if (r === "ok") return { ok: true as const };
      return r === "nome_fixo" ? { ok: false as const, erros: { name: "O check-in usa este nome; ele não pode mudar." } } : nao;
    }
    if (f.intent === "mover") {
      await moverPersonalizado(id, f.valor === "-1" ? -1 : 1);
      return { ok: true as const };
    }
    if (f.intent === "apagar") {
      const r = await apagarPersonalizado(id);
      if (r === "ok") return { ok: true as const };
      if (r === "com_dono") return { ok: false as const, erro: "Alguém já tem este emblema. Tire de quem tem antes de apagar." };
      return r === "protegido" ? { ok: false as const, erro: "O check-in usa este emblema." } : nao;
    }
  } catch (e) {
    console.error(`[emblemas] admin: ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return { ok: false as const, erro: "Não foi possível salvar agora." };
  }
  return { ok: false as const, erro: "Pedido inválido." };
}

const nf = new Intl.NumberFormat("pt-BR");
const botaoIcone = "grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
const cartao = "flex flex-wrap items-start gap-3 rounded-2xl border border-line bg-surface shadow-card p-4 hover:border-brand/40";

function Donos({ n, mostrando, onClick }: { n: number; mostrando: number; onClick: () => void }) {
  return (
    <p className="mt-1 text-[0.8rem] text-ink-soft">
      <button type="button" onClick={onClick} className="underline underline-offset-2 hover:text-ink">
        <strong className="text-ink">{nf.format(n)}</strong> têm
      </button>{" "}
      · {nf.format(mostrando)} mostrando
    </p>
  );
}

function Personalizado({ m, sobe, desce, ordenavel, onEditar, onDonos }: { m: PersonalizadoAdmin; sobe: boolean; desce: boolean; ordenavel: boolean; onEditar: () => void; onDonos: () => void }) {
  const f = useFetcher<{ ok: boolean; erro?: string }>();
  const [apagar, setApagar] = useState(false);
  const enviar = (intent: string, valor = "") => f.submit({ intent, id: m.id, valor }, { method: "post" });
  const ocupado = f.state !== "idle";
  return (
    <li className={cartao}>
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sunken">
        <GlifoEmblema imagem={m.imagem} emoji={m.emoji} nome={m.nome} tamanho={32} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{m.nome}</p>
        {m.papel && <Selo>Dava papel {m.papel} no antigo</Selo>}
        {m.descricao && <p className="line-clamp-2 text-[0.8rem] text-ink-soft">{m.descricao}</p>}
        <Donos n={m.donos} mostrando={m.mostrando} onClick={onDonos} />
        {f.data && !f.data.ok && <p role="alert" className="mt-1 text-[0.8rem] text-brand dark:text-glow">{f.data.erro}</p>}
      </div>
      <div className="flex w-full justify-end sm:w-auto">
        {ordenavel && (
          <>
            <button type="button" className={botaoIcone} disabled={!sobe || ocupado} onClick={() => enviar("mover", "-1")} aria-label={`Subir ${m.nome}`}>
              <ArrowUp className="size-4" aria-hidden />
            </button>
            <button type="button" className={botaoIcone} disabled={!desce || ocupado} onClick={() => enviar("mover", "1")} aria-label={`Descer ${m.nome}`}>
              <ArrowDown className="size-4" aria-hidden />
            </button>
          </>
        )}
        <button type="button" className={botaoIcone} onClick={onEditar} aria-label={`Editar ${m.nome}`}>
          <Pencil className="size-4" aria-hidden />
        </button>
        {m.donos === 0 && m.nome !== NOME_PROTEGIDO && (
          <button type="button" className={`${botaoIcone} !text-brand dark:!text-glow`} disabled={ocupado} onClick={() => setApagar(true)} aria-label={`Apagar ${m.nome}`}>
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <Confirmar aberto={apagar} titulo={`Apagar “${m.nome}”?`} texto="Ninguém tem este emblema, então ele some de vez." botao="Apagar" onCancelar={() => setApagar(false)} onConfirmar={() => (setApagar(false), enviar("apagar"))} />
    </li>
  );
}

function DaLoja({ m, onEditar, onDonos }: { m: EmblemaNickAdmin; onEditar: () => void; onDonos: () => void }) {
  const f = useFetcher<{ ok: boolean; erro?: string }>();
  const ativo = f.formData?.get("intent") === "ativo" ? f.formData.get("valor") === "1" : m.ativo;
  const moeda = m.moeda === "rubis" ? "Rubis" : "AP";
  const vendavel = m.nivel == null && m.categoria !== "evento";
  return (
    <li className={`${cartao} ${vendavel && (!ativo || periodo(m.de, m.ate) !== "aberto") ? "opacity-60" : ""}`}>
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sunken">
        <EmblemaNick icone={m.icone} tom={m.tom} nome={m.nome} tamanho={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          {m.nome} {(m.categoria === "animada" || m.categoria === "especial") && <Selo tom="info">Animado</Selo>}
        </p>
        <p className="text-[0.85rem] font-semibold tabular-nums">
          {m.nivel != null ? `Prêmio do nível ${m.nivel}` : emPromocao(m.promo, m.promoAte) ? <><s className="text-ink-soft">{nf.format(m.preco)}</s> {nf.format(m.promo!)} {moeda}</> : `${nf.format(m.preco)} ${moeda}`}
        </p>
        <Donos n={m.donos} mostrando={m.mostrando} onClick={onDonos} />
        {f.data && !f.data.ok && <p role="alert" className="mt-1 text-[0.8rem] text-brand dark:text-glow">{f.data.erro}</p>}
      </div>
      <div className="flex w-full items-center justify-end gap-1 sm:w-auto sm:flex-col sm:items-end">
        {vendavel && <Interruptor ligado={ativo} rotulo={`${m.nome} à venda`} visivel="À venda" ocupado={f.state !== "idle"} onMudar={(v) => f.submit({ intent: "ativo", id: m.id, valor: v ? "1" : "0" }, { method: "post" })} />}
        <button type="button" className={botaoIcone} onClick={onEditar} aria-label={`Editar ${m.nome}`}>
          <Pencil className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  );
}

export default function Emblemas({ loaderData: d }: Route.ComponentProps) {
  const [sp, setSp] = useSearchParams();
  const loja = sp.get("aba") === "loja";
  const busca = sp.get("busca") ?? "";
  const [editando, setEditando] = useState<{ tipo: "personalizado"; m: PersonalizadoAdmin | null } | { tipo: "loja"; m: EmblemaNickAdmin } | null>(null);
  const [donos, setDonos] = useState<{ tipo: "emblema" | "especial"; id: string; nome: string } | null>(null);
  const fechar = useCallback(() => setEditando(null), []);
  const q = busca.trim().toLocaleLowerCase("pt-BR");
  const bate = (nome: string) => !q || nome.toLocaleLowerCase("pt-BR").includes(q);
  const personalizados = d.personalizados.filter((m) => bate(m.nome));
  const daLoja = d.daLoja.filter((m) => bate(m.nome));
  const somar = (l: number[]) => l.reduce((s, x) => s + x, 0);
  const naLoja = d.daLoja.filter((m) => m.ativo && m.nivel == null && m.categoria !== "evento" && periodo(m.de, m.ate) === "aberto").length;
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Emblemas" desc="Ao lado do nome: os personalizados (dados pelo painel) e os vendidos na Loja." acoes={!loja && <Botao variante="primario" icone={Plus} onClick={() => setEditando({ tipo: "personalizado", m: null })}>Novo emblema</Botao>} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
        {loja ? (
          <>
            <Numero escuro rotulo="Na Loja agora" valor={nf.format(naLoja)} />
            <Numero rotulo="Mostrando agora" valor={nf.format(somar(d.daLoja.map((m) => m.mostrando)))} />
            <Numero rotulo="Vendas em 30 dias" valor={nf.format(d.vendas30)} />
          </>
        ) : (
          <>
            <Numero escuro rotulo="Entregues" valor={nf.format(somar(d.personalizados.map((m) => m.donos)))} />
            <Numero rotulo="Emblemas" valor={nf.format(d.personalizados.length)} />
            <Numero rotulo="Mostrando agora" valor={nf.format(somar(d.personalizados.map((m) => m.mostrando)))} />
          </>
        )}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Tipos de emblema" className="flex gap-1.5">
          {[{ id: "", rotulo: "Personalizados", n: d.personalizados.length }, { id: "loja", rotulo: "Da Loja", n: d.daLoja.length }].map((a) => (
            <Link key={a.id} to={a.id ? "?aba=loja" : "/admin/emblemas"} preventScrollReset aria-current={loja === !!a.id ? "page" : undefined} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[0.85rem] font-bold ${corFiltro(loja === !!a.id)}`}>
              {a.rotulo} <span className="tabular-nums opacity-70">{a.n}</span>
            </Link>
          ))}
        </nav>
        <input
          type="search"
          value={busca}
          onChange={(e) => {
            const novo = new URLSearchParams(sp);
            if (e.target.value) novo.set("busca", e.target.value);
            else novo.delete("busca");
            setSp(novo, { replace: true, preventScrollReset: true });
          }}
          placeholder="Buscar"
          aria-label="Buscar emblema"
          className="h-10 rounded-full border border-line bg-surface px-4 text-[0.9rem] max-sm:text-base sm:w-56"
        />
      </div>
      {loja ? (
        daLoja.length ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {daLoja.map((m) => (
              <DaLoja key={m.id} m={m} onEditar={() => setEditando({ tipo: "loja", m })} onDonos={() => setDonos({ tipo: "emblema", id: m.id, nome: m.nome })} />
            ))}
          </ul>
        ) : (
          <Vazio titulo="Nenhum emblema aqui." />
        )
      ) : personalizados.length ? (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {personalizados.map((m, i) => (
            <Personalizado key={m.id} m={m} ordenavel={!q} sobe={i > 0} desce={i < personalizados.length - 1} onEditar={() => setEditando({ tipo: "personalizado", m })} onDonos={() => setDonos({ tipo: "especial", id: m.id, nome: m.nome })} />
          ))}
        </ul>
      ) : (
        <Vazio titulo="Nenhum emblema aqui." />
      )}
      {editando?.tipo === "personalizado" && <EditorEmblemaPersonalizado key={editando.m?.id ?? "novo"} emblema={editando.m} onFechar={fechar} />}
      {editando?.tipo === "loja" && <EditorCosmetico key={editando.m.id} item={editando.m} onFechar={fechar} />}
      {donos && <JanelaDonos {...donos} onFechar={() => setDonos(null)} />}
    </div>
  );
}
