// Missões (/admin/missoes): orçamento diário e semanal, quem completou, ligar/desligar, editar valores e criar missão nova
// (de um tipo de evento que já existe). Tetos, bônus e tempos ficam em Custos → Missões. docs/plano-missoes.md.
import { useState } from "react";
import { useFetcher } from "react-router";
import { Plus } from "lucide-react";
import type { Route } from "./+types/missoes";
import { Aviso, Botao, Cabecalho, Cartao } from "~/components/admin/ui";
import { LinhaMissao } from "~/components/admin/LinhaMissao";
import { BarraMeta } from "~/components/economia/checkin/BarraMeta";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { alternarMissao, criarMissao, listarMissoesAdmin, salvarMissao, TIPOS_PARA_FORM } from "~/server/missoes/admin.server";

export const meta = () => adminMeta("Missões");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return { ...(await listarMissoesAdmin()), tipos: TIPOS_PARA_FORM };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = Object.fromEntries(await request.formData());
  try {
    if (f.intent === "ligar") return await alternarMissao(String(f.code ?? ""), f.valor === "1");
    if (f.intent === "salvar") return await salvarMissao(f);
    if (f.intent === "criar") return await criarMissao(f);
  } catch (e) {
    console.error(`[missoes] admin: ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return { ok: false as const, erro: "Não foi possível salvar agora." };
  }
  return { ok: false as const, erro: "Pedido inválido." };
}

const nf = new Intl.NumberFormat("pt-BR");
const campo = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[0.9rem] max-sm:text-base";
const PERIODOS = [
  { id: "diaria", titulo: "Diárias" },
  { id: "semanal", titulo: "Semanais" },
  { id: "unica", titulo: "Únicas" },
] as const;

function NovaMissao({ tipos }: { tipos: { tipo: string; rotulo: string; modo: string; sistema: string | null }[] }) {
  const f = useFetcher<{ ok: boolean; msg?: string; erro?: string }>();
  const [evento, setEvento] = useState(tipos[0]?.tipo ?? "");
  const valor = tipos.find((t) => t.tipo === evento)?.modo === "valor";
  const ocupado = f.state !== "idle";
  return (
    <Cartao titulo="Nova missão" dica="De um tipo de evento que já existe no site. Um tipo novo precisa de código (chamar registrarEvento) antes de aparecer aqui.">
      <f.Form method="post" className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <input type="hidden" name="intent" value="criar" />
        <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
          Evento
          <select name="event" value={evento} onChange={(e) => setEvento(e.target.value)} className={campo}>
            {tipos.map((t) => (
              <option key={t.tipo} value={t.tipo}>
                {t.rotulo}
                {t.sistema ? ` · ${t.sistema}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
          Período
          <select name="period" key={valor ? "v" : "n"} defaultValue={valor ? "unica" : "diaria"} className={campo}>
            {PERIODOS.filter((p) => !valor || p.id === "unica").map((p) => (
              <option key={p.id} value={p.id}>
                {p.titulo.replace(/s$/, "")}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
          Meta
          <input name="target" type="number" min={1} defaultValue={1} required className={campo} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
            AP
            <input name="coins" type="number" min={0} defaultValue={0} required className={campo} />
          </label>
          <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
            XP
            <input name="xp" type="number" min={0} defaultValue={0} required className={campo} />
          </label>
        </div>
        <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft md:col-span-2">
          Título (até 80)
          <input name="title" maxLength={80} required className={campo} />
        </label>
        <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
          Descrição (até 200)
          <input name="description" maxLength={200} className={campo} />
        </label>
        <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
          Link (começa com /)
          <input name="route" maxLength={120} placeholder="/noticias" className={campo} />
        </label>
        <div className="md:col-span-2 lg:col-span-4">
          {!ocupado && f.data && !f.data.ok && (
            <p role="alert" className="mb-2 text-[0.85rem] text-brand dark:text-glow">
              {f.data.erro}
            </p>
          )}
          {!ocupado && f.data?.ok && <p className="mb-2 text-[0.85rem] text-ok">{f.data.msg}</p>}
          <Botao type="submit" variante="primario" ocupado={ocupado}>
            Criar
          </Botao>
        </div>
      </f.Form>
    </Cartao>
  );
}

export default function Missoes({ loaderData: d }: Route.ComponentProps) {
  const [novo, setNovo] = useState(false);
  const o = d.orcamento;
  const totalAp = o.diariaAp + o.bonusAp;
  const totalXp = o.diariaXp + o.bonusXp;
  const passou = totalAp > o.tetoApDia || totalXp > o.tetoXpDia;
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Missões" desc="O catálogo de missões do site: ligar e desligar, ajustar metas e prêmios e ver quantas pessoas completaram." acoes={<Botao icone={Plus} onClick={() => setNovo((x) => !x)} aria-expanded={novo}>Nova missão</Botao>} />
      {d.erros.length > 0 && (
        <Aviso tom="erro">
          <p className="font-semibold">O catálogo passou do orçamento:</p>
          <ul className="mt-1 list-disc pl-5">
            {d.erros.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Aviso>
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Cartao titulo="Orçamento diário">
          <p className={`text-[0.9rem] tabular-nums ${passou ? "text-brand" : ""}`}>
            {nf.format(o.diariaAp)} + {nf.format(o.bonusAp)} (bônus) = <b>{nf.format(totalAp)}</b> de {nf.format(o.tetoApDia)} AP
          </p>
          <div className="mt-2"><BarraMeta valor={totalAp} max={o.tetoApDia} tom="coin" rotulo="AP diário" /></div>
          <p className="mt-3 text-[0.9rem] tabular-nums">
            {nf.format(o.diariaXp)} + {nf.format(o.bonusXp)} = <b>{nf.format(totalXp)}</b> de {nf.format(o.tetoXpDia)} XP
          </p>
          <div className="mt-2"><BarraMeta valor={totalXp} max={o.tetoXpDia} tom="info" rotulo="XP diário" /></div>
        </Cartao>
        <Cartao titulo="Orçamento semanal">
          <p className="text-[0.9rem] tabular-nums">
            <b>{nf.format(o.semanalAp)}</b> de {nf.format(o.tetoSemanal)} AP
          </p>
          <div className="mt-2"><BarraMeta valor={o.semanalAp} max={o.tetoSemanal} tom="coin" rotulo="AP semanal" /></div>
        </Cartao>
        <Cartao titulo="Hoje">
          <p className="text-[0.9rem]">
            <b className="tabular-nums">{d.hoje.pessoas}</b> {d.hoje.pessoas === 1 ? "pessoa completou" : "pessoas completaram"} ao menos 1 missão · <b className="tabular-nums">{d.hoje.bonus}</b> {d.hoje.bonus === 1 ? "resgatou" : "resgataram"} o bônus
          </p>
        </Cartao>
      </div>
      <p className="text-[0.85rem] text-ink-soft">
        Tetos, bônus e tempos ficam em <a className="font-semibold text-link hover:underline" href="/admin/configuracoes">Custos → Missões</a>. Mudar a meta vale a partir do próximo período.
      </p>
      {novo && <NovaMissao tipos={d.tipos} />}
      {PERIODOS.map((p) => {
        const lista = d.missoes.filter((m) => m.period === p.id);
        return (
          <Cartao key={p.id} titulo={p.titulo} dica={`${lista.filter((m) => m.is_active).length} ligadas de ${lista.length}`}>
            <ul className="grid grid-cols-1 gap-3">{lista.map((m) => <LinhaMissao key={m.code} m={m} />)}</ul>
          </Cartao>
        );
      })}
      {d.historico.length > 0 && (
        <Cartao titulo="Últimas mudanças">
          <ul className="space-y-1 text-[0.85rem]">
            {d.historico.map((h, i) => (
              <li key={i} className="flex flex-wrap gap-x-2">
                <span className="tabular-nums text-ink-soft">{new Date(h.quando).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
                <span className="font-mono">{h.code}</span>
                <span>{h.mudanca}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </div>
  );
}
