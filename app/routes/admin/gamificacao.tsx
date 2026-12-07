// Níveis (/admin/gamificacao): quantas pessoas em cada nível, a trilha de recompensas editável e um simulador.
import { useState } from "react";
import { Form, useNavigation } from "react-router";
import type { Route } from "./+types/gamificacao";
import { Aviso, Botao, Cabecalho, Cartao, Numero } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { exec } from "~/server/db.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { adicionarNivel, removerUltimo, resumoNiveis, salvarTrilha } from "~/server/economia/niveis-admin.server";

export const meta = () => adminMeta("Níveis");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return resumoNiveis();
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  const registrar = (acao: string, detalhe: unknown) => exec("INSERT INTO admin_log (admin_id, target_user_id, action, detail) VALUES (NULL, NULL, ?, ?)", [acao, JSON.stringify(detalhe)]).catch(() => {});
  if (intent === "adicionar") {
    const n = await adicionarNivel();
    await registrar("niveis_trilha", { adicionou: n });
    return { ok: `Nível ${n} adicionado.` };
  }
  if (intent === "remover") {
    const r = await removerUltimo();
    if (!r.ok) return { erro: r.erro };
    await registrar("niveis_trilha", { removeu: r.nivel });
    return { ok: `Nível ${r.nivel} removido.` };
  }
  const niveis = f.getAll("level").map(String);
  const linhas = niveis.map((lv) => Object.fromEntries(["coins", "rubis", "streak_saves", "unlock_label", "description", "grant_frame_id", "grant_name_color_id", "grant_nick_emblem_id"].map((c) => [c, f.get(`${c}:${lv}`)]).concat([["level", lv]])));
  await salvarTrilha(linhas);
  await registrar("niveis_trilha", { salvou: niveis.length });
  return { ok: "Trilha salva." };
}

const nf = new Intl.NumberFormat("pt-BR");
const campo = "h-10 rounded-lg border border-line bg-surface px-2 text-[0.9rem] max-sm:text-base";

export default function Niveis({ loaderData: d, actionData }: Route.ComponentProps) {
  const ocupado = useNavigation().state !== "idle";
  const [ate, setAte] = useState(10);
  const sim = d.trilha.filter((t) => t.level <= ate).reduce((s, t) => ({ ap: s.ap + t.coins, saves: s.saves + t.streak_saves, rubis: s.rubis + t.rubis }), { ap: 0, saves: 0, rubis: 0 });
  const xpAte = d.trilha.find((t) => t.level === ate)?.xpTotal ?? 0;
  const maxPessoas = Math.max(1, ...d.distribuicao.map((x) => x.pessoas));
  const ultimo = d.trilha.at(-1);
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Níveis" desc="A trilha de níveis e o que cada um dá. Mudar a trilha vale para quem ainda não recebeu aquele nível." />
      {actionData && "ok" in actionData && <Aviso tom="ok">{actionData.ok}</Aviso>}
      {actionData && "erro" in actionData && <Aviso tom="erro">{actionData.erro}</Aviso>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero rotulo="Contas com carteira" valor={nf.format(d.numeros.contas)} />
        <Numero rotulo="Maior nível" valor={d.numeros.maior} />
        <Numero rotulo="Prêmios de nível (30 dias)" valor={nf.format(d.numeros.subidas)} />
        <Numero rotulo="AP pago em 30 dias" valor={nf.format(d.numeros.ap)} />
      </div>
      <Cartao titulo="Quantas pessoas em cada nível">
        <ul className="space-y-1.5" aria-label="Distribuição por nível">
          {d.distribuicao.map((x) => (
            <li key={x.nivel} className="flex items-center gap-2 text-[0.85rem]">
              <span className="w-14 shrink-0 tabular-nums">Nível {x.nivel}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-sunken">
                <span className="block h-full rounded-full bg-brand" style={{ width: `${(x.pessoas / maxPessoas) * 100}%` }} />
              </span>
              <span className="w-10 shrink-0 text-right tabular-nums">{x.pessoas}</span>
            </li>
          ))}
        </ul>
      </Cartao>
      <Cartao titulo="Simulador">
        <label className="flex flex-wrap items-center gap-2 text-[0.9rem]">
          Até o nível
          <input type="number" min={2} max={ultimo?.level ?? 2} value={ate} onChange={(e) => setAte(Number(e.target.value) || 2)} className={`${campo} w-20`} />
          <span className="text-ink-soft">
            = <b>{nf.format(xpAte)}</b> XP · <b>{nf.format(sim.ap)}</b> AP · <b>{sim.saves}</b> saves{sim.rubis > 0 ? ` · ${sim.rubis} Rubis` : ""}
          </span>
        </label>
      </Cartao>
      <Form method="post" className="space-y-3">
        <Cartao titulo="Trilha de recompensas">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[0.85rem]">
              <thead className="text-left text-ink-soft">
                <tr>
                  <th className="p-1.5">Nível</th><th className="p-1.5">XP total</th><th className="p-1.5">Chegaram</th><th className="p-1.5">AP</th><th className="p-1.5" title="Rubi é moeda paga">Rubis</th><th className="p-1.5">Saves</th><th className="p-1.5">Moldura</th><th className="p-1.5">Cor de nome</th><th className="p-1.5">Emblema de nick</th><th className="p-1.5">Texto</th>
                </tr>
              </thead>
              <tbody>
                {d.trilha.map((t) => (
                  <tr key={t.level} className="border-t border-line align-top">
                    <td className="p-1.5 font-bold tabular-nums">
                      {t.level}
                      <input type="hidden" name="level" value={t.level} />
                    </td>
                    <td className="p-1.5 tabular-nums">{nf.format(t.xpTotal)}</td>
                    <td className="p-1.5 tabular-nums">{t.chegaram}</td>
                    <td className="p-1.5"><input name={`coins:${t.level}`} defaultValue={t.coins} inputMode="numeric" className={`${campo} w-20 text-right`} aria-label={`AP do nível ${t.level}`} /></td>
                    <td className="p-1.5"><input name={`rubis:${t.level}`} defaultValue={t.rubis} inputMode="numeric" className={`${campo} w-14 text-right`} aria-label={`Rubis do nível ${t.level}`} /></td>
                    <td className="p-1.5"><input name={`streak_saves:${t.level}`} defaultValue={t.streak_saves} inputMode="numeric" className={`${campo} w-14 text-right`} aria-label={`Saves do nível ${t.level}`} /></td>
                    <td className="p-1.5"><input name={`grant_frame_id:${t.level}`} defaultValue={t.grant_frame_id ?? ""} className={`${campo} w-28`} aria-label={`Moldura do nível ${t.level}`} /></td>
                    <td className="p-1.5"><input name={`grant_name_color_id:${t.level}`} defaultValue={t.grant_name_color_id ?? ""} className={`${campo} w-28`} aria-label={`Cor de nome do nível ${t.level}`} /></td>
                    <td className="p-1.5"><input name={`grant_nick_emblem_id:${t.level}`} defaultValue={t.grant_nick_emblem_id ?? ""} className={`${campo} w-28`} aria-label={`Emblema do nível ${t.level}`} /></td>
                    <td className="p-1.5">
                      <input name={`unlock_label:${t.level}`} defaultValue={t.unlock_label ?? ""} className={`${campo} w-44`} aria-label={`Texto do nível ${t.level}`} />
                      <input type="hidden" name={`description:${t.level}`} defaultValue={t.description ?? ""} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Cartao>
        <p className="text-[0.8rem] text-ink-soft">Rubi é moeda paga: deixe em 0, a menos que queira mesmo dar de graça.</p>
        <div className="flex flex-wrap gap-3">
          <Botao type="submit" name="intent" value="salvar" variante="primario" ocupado={ocupado}>Salvar trilha</Botao>
          <Botao type="submit" name="intent" value="adicionar" ocupado={ocupado} formNoValidate>Adicionar nível</Botao>
          <Botao type="submit" name="intent" value="remover" ocupado={ocupado}>Remover o último</Botao>
        </div>
      </Form>
    </div>
  );
}
