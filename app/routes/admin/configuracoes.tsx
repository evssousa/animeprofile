// Custos e recompensas (/admin/configuracoes): os valores da economia (check-in, baú, saves, pacotes, sorteio, álbuns, evolução).
// Mudou aqui, vale em até 30 s. Cada mudança vai para o histórico (com "Voltar") e para o registro do painel.
import { useState } from "react";
import { Form, useNavigation } from "react-router";
import type { Route } from "./+types/configuracoes";
import { Aviso, Botao, Cabecalho, Cartao, Selo, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { CHAVES, GRUPOS, validarMudancas, type Unidade } from "~/lib/economia/config-chaves";
import { exec } from "~/server/db.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { historicoConfig, lerConfig, mudancaGrande, salvarConfig, voltarValor } from "~/server/economia/config.server";

export const meta = () => adminMeta("Custos");

const HISTORICO = "Histórico";

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const grupo = new URL(request.url).searchParams.get("grupo") ?? GRUPOS[0];
  const [cfg, historico] = await Promise.all([lerConfig(), historicoConfig(200)]);
  const ultimas: Record<string, { de: number | null; para: number; em: string }> = {};
  for (const h of [...historico].reverse()) ultimas[h.key] = { de: h.old_value, para: h.new_value, em: h.created_at };
  return { grupo, cfg, historico, ultimas };
}

type Resp = { ok?: true; mudou?: number; erros?: string[]; confirmar?: string[] };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  const v = await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  const registrar = (acao: string, detalhe: unknown) => exec("INSERT INTO admin_log (admin_id, target_user_id, action, detail) VALUES (NULL, NULL, ?, ?)", [acao, JSON.stringify(detalhe)]).catch(() => {});
  if (intent === "voltar") {
    const r = await voltarValor(v.id, Number(f.get("log")));
    if (!r.ok) return { erros: r.erros };
    await registrar("economia_config", { voltar: Number(f.get("log")) });
    return { ok: true, mudou: r.mudou };
  }
  const atual = await lerConfig();
  const novas: Record<string, number> = {};
  for (const ch of CHAVES) {
    const bruto = f.get(`v:${ch.key}`);
    if (bruto === null) continue;
    const n = Number(String(bruto).replace(",", "."));
    novas[ch.key] = Number.isFinite(n) ? Math.round(n) : NaN;
  }
  const mudancas = Object.fromEntries(Object.entries(novas).filter(([k, n]) => atual[k] !== n));
  const erros = validarMudancas(atual, mudancas);
  if (erros.length) return { erros };
  const grandes = Object.entries(mudancas).filter(([k, n]) => mudancaGrande(atual[k], n)).map(([k]) => CHAVES.find((c) => c.key === k)?.rotulo ?? k);
  if (grandes.length && f.get("confirmo") !== "1") return { confirmar: grandes };
  const r = await salvarConfig(v.id, mudancas);
  if (!r.ok) return { erros: r.erros };
  if (r.mudou) await registrar("economia_config", { mudancas });
  return { ok: true, mudou: r.mudou };
}

const UNID: Record<Unidade, string> = { ap: "AP", rubis: "Rubis", xp: "XP", bp: "pontos de 10.000", pct: "%", dias: "dias", hora: "h", data: "AAAAMMDD", qtd: "" };
const explica = (u: Unidade, v: number) => (u === "bp" ? `= ${(v / 100).toLocaleString("pt-BR")}%` : u === "pct" && v >= 100 && v % 50 === 0 ? `= ${(v / 100).toLocaleString("pt-BR")}×` : u === "hora" ? `${v}h` : "");
const dh = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const rotulo = (k: string) => CHAVES.find((c) => c.key === k)?.rotulo ?? k;

export default function Custos({ loaderData: d, actionData }: Route.ComponentProps) {
  const ocupado = useNavigation().state !== "idle";
  const abas = [...GRUPOS, HISTORICO];
  const grupo = abas.includes(d.grupo as never) ? d.grupo : GRUPOS[0];
  const [vals, setVals] = useState<Record<string, string>>({});
  const chaves = CHAVES.filter((c) => c.grupo === grupo);
  const valor = (k: string) => vals[k] ?? String(d.cfg[k]);
  const num = (k: string) => (Number.isFinite(Number(valor(k))) ? Number(valor(k)) : 0);
  const mudadas = chaves.filter((c) => valor(c.key) !== String(d.cfg[c.key]));
  const somaRar = ["sorteio.peso_comum", "sorteio.peso_raro", "sorteio.peso_epico", "sorteio.peso_lendario"].reduce((s, k) => s + num(k), 0);
  const somaBau = ["bau.comum_bp", "bau.bom_bp", "bau.incomum_bp", "bau.raro_bp"].reduce((s, k) => s + num(k), 0);
  const resp = actionData;

  return (
    <div className="space-y-5">
      <Cabecalho titulo="Custos e recompensas" desc="Valores do check-in, dos pacotes e dos prêmios. Mudou aqui, vale em até 30 segundos." />
      <nav aria-label="Grupos" className="flex flex-wrap gap-2">
        {abas.map((g) => (
          <a key={g} href={`?grupo=${encodeURIComponent(g)}`} aria-current={g === grupo ? "page" : undefined} className={`inline-flex h-10 items-center rounded-full px-4 text-[0.9rem] font-semibold ${g === grupo ? "bg-brand-soft text-brand dark:text-glow" : "border border-line hover:bg-sunken"}`}>
            {g}
          </a>
        ))}
      </nav>
      {resp?.ok && <Aviso tom="ok">{resp.mudou ? `${resp.mudou} ${resp.mudou === 1 ? "valor salvo" : "valores salvos"}.` : "Nada mudou."}</Aviso>}
      {resp?.erros && (
        <Aviso tom="erro">
          <ul className="list-disc pl-5">{resp.erros.map((e) => <li key={e}>{e}</li>)}</ul>
        </Aviso>
      )}

      {grupo === HISTORICO ? (
        <Cartao>
          <Tabela
            colunas={[{ rotulo: "Quando" }, { rotulo: "Valor" }, { rotulo: "De → para", alinhar: "dir" }, { rotulo: "" }]}
            linhas={d.historico.map((h) => [
              dh(h.created_at),
              rotulo(h.key),
              `${h.old_value ?? "—"} → ${h.new_value}`,
              h.old_value === null ? "" : (
                <Form key={h.id} method="post">
                  <input type="hidden" name="intent" value="voltar" />
                  <input type="hidden" name="log" value={h.id} />
                  <Botao type="submit" ocupado={ocupado}>Voltar</Botao>
                </Form>
              ),
            ])}
            vazio={<Vazio titulo="Nenhuma mudança ainda" texto="Os valores estão como vieram do site antigo." />}
          />
        </Cartao>
      ) : (
        <Form method="post" className="space-y-4">
          <Cartao titulo={grupo}>
            {grupo === "Baú do dia" && (
              <p className="mb-3 rounded-xl border border-line bg-sunken px-4 py-3 text-[0.9rem]">
                Chances somadas: <b>{(somaBau / 100).toLocaleString("pt-BR")}%</b> nos quatro primeiros; o <b>lendário fica com {(Math.max(0, 10000 - somaBau) / 100).toLocaleString("pt-BR")}%</b>.
                {somaBau > 10000 && <span className="ml-1 font-semibold text-brand dark:text-glow">Passou de 100%: não dá para salvar.</span>}
              </p>
            )}
            {grupo === "Sorteio" && somaRar !== 100 && <Aviso tom="erro">As chances de raridade somam {somaRar}%: precisam fechar em 100% para salvar.</Aviso>}
            <ul className="divide-y divide-line">
              {chaves.map((c) => {
                const mudou = valor(c.key) !== String(d.cfg[c.key]);
                const u = d.ultimas[c.key];
                return (
                  <li key={c.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <label htmlFor={c.key} className="min-w-0 flex-1 basis-60">
                      <span className="block font-semibold">{c.rotulo}</span>
                      {u && <span className="block text-[0.8rem] text-ink-soft">mudou em {dh(u.em)}: {u.de ?? "—"} → {u.para}</span>}
                    </label>
                    <span className="flex items-center gap-2">
                      <input
                        id={c.key}
                        name={`v:${c.key}`}
                        inputMode="numeric"
                        value={valor(c.key)}
                        onChange={(e) => setVals((s) => ({ ...s, [c.key]: e.target.value }))}
                        className={`h-11 w-28 rounded-xl border px-3 text-right tabular-nums max-sm:text-base ${mudou ? "border-warn bg-warn-soft" : "border-line bg-surface"}`}
                      />
                      <span className="w-24 text-[0.8rem] text-ink-soft">{[UNID[c.unidade], explica(c.unidade, num(c.key))].filter(Boolean).join(" ")}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Cartao>
          {resp?.confirmar && (
            <Aviso tom="aviso">
              <p className="font-semibold">Mudança grande em: {resp.confirmar.join(", ")}.</p>
              <label className="mt-2 flex items-center gap-2">
                <input type="checkbox" name="confirmo" value="1" /> Confirmo estas mudanças
              </label>
            </Aviso>
          )}
          <div className="flex items-center gap-3">
            <Botao type="submit" variante="primario" ocupado={ocupado} disabled={mudadas.length === 0 || (grupo === "Sorteio" && somaRar !== 100) || (grupo === "Baú do dia" && somaBau > 10000)}>
              Salvar{mudadas.length ? ` (${mudadas.length})` : ""}
            </Botao>
            {mudadas.length > 0 && <Selo tom="aviso">alterado, ainda não salvo</Selo>}
          </div>
        </Form>
      )}
    </div>
  );
}
