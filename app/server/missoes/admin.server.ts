// Painel das missões (/admin/missoes): catálogo com números do período, orçamento, criar, editar e ligar/desligar.
// Nunca apaga: o código da missão entra na chave de idempotência e no histórico. docs/plano-missoes.md.
import { z } from "zod";
import { EVENTOS, eventoPorTipo, TIPOS_EVENTO } from "~/lib/missoes/eventos";
import { chaveDia, chavePeriodo, validarOrcamento, type MissaoCatalogo } from "~/lib/missoes/regras";
import { SISTEMAS } from "~/lib/sistemas";
import { log } from "../admin/log.server";
import { exec, iso, json, query } from "../db.server";
import { lerConfig } from "../economia/config.server";
import { lerSistemas } from "../sistemas/sistemas.server";
import { limparCacheMissoes, linhaParaMissao, type Missao } from "./catalogo.server";

export type MissaoAdmin = Missao & { completaram: number; resgataram: number; eventoRotulo: string; sistemaNome: string | null; sistemaFechado: boolean };
export type PainelMissoes = {
  missoes: MissaoAdmin[];
  orcamento: { diariaAp: number; diariaXp: number; bonusAp: number; bonusXp: number; tetoApDia: number; tetoXpDia: number; semanalAp: number; tetoSemanal: number };
  erros: string[];
  hoje: { pessoas: number; bonus: number };
  historico: { quando: string; code: string; mudanca: string }[];
};

const catalogo = (l: readonly Missao[]): MissaoCatalogo[] => l.map((m) => ({ code: m.code, event: m.event, period: m.period, target: m.target, coins: m.coins, xp: m.xp, ativa: m.is_active }));

async function todas(): Promise<Missao[]> {
  return (await query<Record<string, unknown>>("SELECT * FROM missions ORDER BY FIELD(period, 'diaria','semanal','unica'), sort_order, id")).map(linhaParaMissao);
}

export async function listarMissoesAdmin(agora = new Date()): Promise<PainelMissoes> {
  const cfg = await lerConfig();
  const hora = cfg["checkin.virada_hora"];
  const dia = chaveDia(agora, hora);
  const semana = chavePeriodo("semanal", agora, hora);
  const lista = await todas();
  const stats = await query<{ mission_id: number; period_key: string; c: number; r: number }>(
    "SELECT mission_id, period_key, SUM(completed_at IS NOT NULL) c, SUM(claimed_at IS NOT NULL) r FROM mission_progress WHERE period_key IN (?, ?, 'unica') GROUP BY mission_id, period_key",
    [dia, semana],
  );
  const sistemas = await lerSistemas();
  const missoes: MissaoAdmin[] = lista.map((m) => {
    const ev = eventoPorTipo(m.event);
    const s = stats.find((x) => Number(x.mission_id) === m.id && x.period_key === chavePeriodo(m.period, agora, hora));
    const sistemaNome = ev?.sistema ? (SISTEMAS.find((x) => x.id === ev.sistema)?.nome ?? ev.sistema) : null;
    return { ...m, completaram: Number(s?.c ?? 0), resgataram: Number(s?.r ?? 0), eventoRotulo: ev?.rotulo ?? m.event, sistemaNome, sistemaFechado: Boolean(ev?.sistema && !sistemas[ev.sistema]?.todos) };
  });
  const ativas = lista.filter((m) => m.is_active);
  const soma = (p: Missao["period"], c: "coins" | "xp") => ativas.filter((m) => m.period === p).reduce((s, m) => s + m[c], 0);
  const [pessoas] = await query<{ n: number }>("SELECT COUNT(DISTINCT p.user_id) n FROM mission_progress p JOIN missions m ON m.id = p.mission_id WHERE p.period_key = ? AND p.completed_at IS NOT NULL", [dia]);
  const [bonus] = await query<{ n: number }>("SELECT COUNT(*) n FROM mission_bonus WHERE period_key = ?", [dia]);
  const log = await query<{ detail: string | null; created_at: string }>("SELECT detail, created_at FROM admin_log WHERE action = 'missao' ORDER BY id DESC LIMIT 15");
  const historico = log.flatMap((l) => {
    const d = json<{ code?: string; mudanca?: string } | null>(l.detail, null);
    return d?.code ? [{ quando: iso(String(l.created_at)) ?? "", code: d.code, mudanca: d.mudanca ?? "" }] : [];
  });
  return {
    missoes,
    orcamento: {
      diariaAp: soma("diaria", "coins"), diariaXp: soma("diaria", "xp"), bonusAp: cfg["missoes.bonus_dia_coins"], bonusXp: cfg["missoes.bonus_dia_xp"],
      tetoApDia: cfg["missoes.teto_diario_ap"], tetoXpDia: cfg["missoes.teto_diario_xp"], semanalAp: soma("semanal", "coins"), tetoSemanal: cfg["missoes.teto_semanal_ap"],
    },
    erros: validarOrcamento(catalogo(lista), cfg),
    hoje: { pessoas: Number(pessoas?.n ?? 0), bonus: Number(bonus?.n ?? 0) },
    historico,
  };
}

const Rota = z
  .string()
  .trim()
  .max(120)
  .refine((v) => v === "" || /^\/(?!\/)\S*$/.test(v), "O link precisa começar com / (um endereço do próprio site).");
const Numeros = {
  target: z.coerce.number().int("A meta precisa ser um número inteiro.").min(1, "A meta precisa ser pelo menos 1.").max(100000),
  coins: z.coerce.number().int().min(0, "AP não pode ser negativo.").max(100000),
  xp: z.coerce.number().int().min(0, "XP não pode ser negativo.").max(100000),
};
const Textos = { title: z.string().trim().min(3, "O título precisa de pelo menos 3 letras.").max(80), description: z.string().trim().max(200), route: Rota };

export const EditarMissao = z.object({ code: z.string().regex(/^[a-z0-9_]{3,40}$/), ...Numeros, ...Textos });
export const NovaMissao = z.object({ event: z.enum(TIPOS_EVENTO as [string, ...string[]]), period: z.enum(["diaria", "semanal", "unica"]), ...Numeros, ...Textos });

export type Resultado = { ok: true; msg: string } | { ok: false; erro: string };
const primeiro = (e: z.ZodError) => e.issues[0]?.message ?? "Dados inválidos.";

async function registrar(code: string, mudanca: string) {
  await log(null, "missao", { code, mudanca });
  limparCacheMissoes();
}

export async function alternarMissao(code: string, ativa: boolean): Promise<Resultado> {
  const lista = await todas();
  const m = lista.find((x) => x.code === code);
  if (!m) return { ok: false, erro: "Missão não encontrada." };
  if (m.is_active === ativa) return { ok: true, msg: "Sem mudança." };
  const erros = validarOrcamento(catalogo(lista.map((x) => (x.code === code ? { ...x, is_active: ativa } : x))), await lerConfig());
  if (ativa && erros.length) return { ok: false, erro: erros[0] };
  await exec("UPDATE missions SET is_active = ?, updated_by = 'admin' WHERE code = ?", [ativa ? 1 : 0, code]);
  await registrar(code, ativa ? "ligou" : "desligou");
  return { ok: true, msg: ativa ? "Missão ligada." : "Missão desligada." };
}

/** Edita meta, prêmios e textos. Código e tipo de evento nunca mudam. Mudar a meta vale no próximo período (o progresso em andamento guarda a meta antiga). */
export async function salvarMissao(entrada: unknown): Promise<Resultado> {
  const p = EditarMissao.safeParse(entrada);
  if (!p.success) return { ok: false, erro: primeiro(p.error) };
  const d = p.data;
  const lista = await todas();
  const m = lista.find((x) => x.code === d.code);
  if (!m) return { ok: false, erro: "Missão não encontrada." };
  const nova = { ...m, target: d.target, coins: d.coins, xp: d.xp };
  const erros = validarOrcamento(catalogo(lista.map((x) => (x.code === d.code ? nova : x))), await lerConfig());
  if (erros.length) return { ok: false, erro: erros[0] };
  await exec("UPDATE missions SET target = ?, coins = ?, xp = ?, title = ?, description = ?, route = ?, updated_by = 'admin' WHERE code = ?", [d.target, d.coins, d.xp, d.title, d.description, d.route || null, d.code]);
  const diffs = [m.target !== d.target && `meta ${m.target}→${d.target}`, m.coins !== d.coins && `AP ${m.coins}→${d.coins}`, m.xp !== d.xp && `XP ${m.xp}→${d.xp}`, (m.title !== d.title || m.description !== d.description || (m.route ?? "") !== d.route) && "textos"].filter(Boolean);
  await registrar(d.code, diffs.join(", ") || "salvou");
  return { ok: true, msg: "Missão salva." };
}

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

/** Cria uma missão nova de um tipo que já existe. Nasce ativa só se o orçamento couber. */
export async function criarMissao(entrada: unknown): Promise<Resultado> {
  const p = NovaMissao.safeParse(entrada);
  if (!p.success) return { ok: false, erro: primeiro(p.error) };
  const d = p.data;
  const ev = eventoPorTipo(d.event);
  if (!ev) return { ok: false, erro: "Tipo de evento desconhecido." };
  if (ev.modo === "valor" && d.period !== "unica") return { ok: false, erro: `Missão de "${ev.rotulo}" só pode ser única.` };
  const lista = await todas();
  const base = `${d.period[0]}_${slug(d.title) || "missao"}`.slice(0, 36);
  let code = base;
  for (let n = 2; lista.some((x) => x.code === code); n++) code = `${base.slice(0, 36)}_${n}`;
  const novo: Missao = { id: 0, code, event: d.event, period: d.period, target: d.target, coins: d.coins, xp: d.xp, title: d.title, description: d.description, route: d.route || null, sort_order: 100, is_active: true, legacy_code: null };
  const erros = validarOrcamento(catalogo([...lista, novo]), await lerConfig());
  if (erros.length) return { ok: false, erro: erros[0] };
  const ordem = Math.max(0, ...lista.filter((x) => x.period === d.period).map((x) => x.sort_order)) + 10;
  await exec("INSERT INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'admin')", [code, d.event, d.period, d.target, d.coins, d.xp, d.title, d.description, d.route || null, ordem]);
  await registrar(code, "criou");
  return { ok: true, msg: `Missão criada (${code}).` };
}

export const TIPOS_PARA_FORM = EVENTOS.map((e) => ({ tipo: e.tipo as string, rotulo: e.rotulo as string, modo: e.modo as string, sistema: e.sistema as string | null }));
