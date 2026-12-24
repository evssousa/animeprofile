// Uma missão no painel: liga/desliga na hora, meta, AP e XP, textos recolhidos e "Salvar" (só com mudança). Um `useFetcher` por linha.
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { Selo, Interruptor, Botao } from "~/components/admin/ui";
import type { MissaoAdmin } from "~/server/missoes/admin.server";

type Resp = { ok: boolean; msg?: string; erro?: string };
const campoNum = "h-9 w-20 rounded-lg border border-line bg-surface px-2 text-right text-[0.9rem] tabular-nums max-sm:text-base";
const campoTxt = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[0.9rem] max-sm:text-base";

export function LinhaMissao({ m }: { m: MissaoAdmin }) {
  const f = useFetcher<Resp>();
  const [v, setV] = useState({ target: m.target, coins: m.coins, xp: m.xp, title: m.title, description: m.description, route: m.route ?? "" });
  const [textos, setTextos] = useState(false);
  useEffect(() => setV({ target: m.target, coins: m.coins, xp: m.xp, title: m.title, description: m.description, route: m.route ?? "" }), [m.target, m.coins, m.xp, m.title, m.description, m.route]);
  const mudou = v.target !== m.target || v.coins !== m.coins || v.xp !== m.xp || v.title !== m.title || v.description !== m.description || v.route !== (m.route ?? "");
  const ocupado = f.state !== "idle";
  const erro = !ocupado && f.data && !f.data.ok ? f.data.erro : null;
  const num = (k: "target" | "coins" | "xp") => (e: React.ChangeEvent<HTMLInputElement>) => setV((x) => ({ ...x, [k]: Number(e.target.value) }));
  const salvar = () => f.submit({ intent: "salvar", code: m.code, ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x)])) }, { method: "post" });
  return (
    <li className={`rounded-xl border border-line p-3 ${m.is_active ? "bg-surface" : "bg-sunken/50"}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-semibold">{m.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[0.75rem] text-ink-soft">
            <span className="font-mono">{m.code}</span>
            <Selo>{m.eventoRotulo}</Selo>
            {m.sistemaFechado && <Selo tom="aviso">Sistema {m.sistemaNome} fechado</Selo>}
            {m.legacy_code && <Selo tom="info">Legado</Selo>}
          </p>
        </div>
        <Interruptor ligado={m.is_active} rotulo={m.is_active ? "Ligada" : "Desligada"} ocupado={ocupado && f.formData?.get("intent") === "ligar"} onMudar={(x) => f.submit({ intent: "ligar", code: m.code, valor: x ? "1" : "0" }, { method: "post" })} />
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-3">
        {([["target", "Meta"], ["coins", "AP"], ["xp", "XP"]] as const).map(([k, rot]) => (
          <label key={k} className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
            {rot}
            <input type="number" min={k === "target" ? 1 : 0} value={v[k]} onChange={num(k)} className={campoNum} />
          </label>
        ))}
        <p className="min-w-40 flex-1 text-[0.8rem] text-ink-soft tabular-nums">
          {m.period === "unica" ? "Total" : "Período atual"}: <b className="text-ink">{m.completaram}</b> completaram · <b className="text-ink">{m.resgataram}</b> resgataram
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setTextos((x) => !x)} aria-expanded={textos} className="h-9 rounded-full border border-line px-3 text-[0.8rem] font-semibold hover:bg-sunken">
            Textos
          </button>
          {mudou && (
            <Botao variante="primario" ocupado={ocupado} onClick={salvar}>
              Salvar
            </Botao>
          )}
        </div>
      </div>
      {textos && (
        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-line pt-3 md:grid-cols-3">
          <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
            Título
            <input value={v.title} maxLength={80} onChange={(e) => setV((x) => ({ ...x, title: e.target.value }))} className={campoTxt} />
          </label>
          <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
            Descrição
            <input value={v.description} maxLength={200} onChange={(e) => setV((x) => ({ ...x, description: e.target.value }))} className={campoTxt} />
          </label>
          <label className="grid gap-1 text-[0.75rem] font-semibold text-ink-soft">
            Link (começa com /)
            <input value={v.route} maxLength={120} onChange={(e) => setV((x) => ({ ...x, route: e.target.value }))} className={campoTxt} />
          </label>
        </div>
      )}
      {erro && (
        <p role="alert" className="mt-2 text-[0.85rem] text-brand dark:text-glow">
          {erro}
        </p>
      )}
      {!ocupado && f.data?.ok && f.data.msg && <p className="mt-2 text-[0.8rem] text-ok">{f.data.msg}</p>}
    </li>
  );
}
