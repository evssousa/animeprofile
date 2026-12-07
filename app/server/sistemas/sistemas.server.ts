// Interruptores dos sistemas (system_config 'sistema.<id>' = {"admin":bool,"todos":bool}) e o portão que páginas e APIs
// chamam na primeira linha. docs/plano-sistemas-interruptores.md.
//   - "todos": visitantes e contas (e o admin). O portão devolve na hora, SEM ler cookie nem sessão (a página segue pública e em cache).
//   - "admin": só quem traz o cookie do admin e tem sessão válida (o server-app.js marca esses pedidos como no-store).
import { data } from "react-router";
import { SISTEMA_IDS, ehSistemaId, padroes, sistemaPorId, type EstadoSistema, type SistemaId } from "~/lib/sistemas";
import { isAdmin, temCookieAdmin } from "../admin/auth.server";
import { log } from "../admin/log.server";
import { cached, clearCache } from "../cache.server";
import { exec, iso, json, query } from "../db.server";

const CHAVE_CACHE = "sistemas";
const PREFIXO = "sistema.";

function lerEstado(valor: unknown, padrao: EstadoSistema): EstadoSistema {
  const v = json<{ admin?: unknown; todos?: unknown } | null>(valor, null);
  if (!v || typeof v !== "object" || typeof v.admin !== "boolean" || typeof v.todos !== "boolean") return { ...padrao };
  return { admin: v.admin, todos: v.todos };
}

/** Estado de cada sistema. Id sem linha ou JSON ruim → padrão do catálogo; erro de banco → todos os padrões (cache de 30 s). */
export async function lerSistemas(): Promise<Record<SistemaId, EstadoSistema>> {
  try {
    return await cached(CHAVE_CACHE, 30_000, async () => {
      const rows = await query<{ name: string; value: unknown }>("SELECT name, value FROM system_config WHERE name LIKE 'sistema.%'");
      const out = padroes();
      for (const r of rows) {
        const id = r.name.slice(PREFIXO.length);
        if (ehSistemaId(id)) out[id] = lerEstado(r.value, sistemaPorId(id).padrao);
      }
      return out;
    });
  } catch (e) {
    console.error("[sistemas] não deu para ler o banco; usando os padrões:", (e as Error).message);
    return padroes();
  }
}

/** Ids abertos a todos. */
export async function sistemasPublicos(): Promise<SistemaId[]> {
  const e = await lerSistemas();
  return SISTEMA_IDS.filter((id) => e[id].todos);
}

/** Ids que o admin vê (prévia ou aberto a todos). */
export async function sistemasDoAdmin(): Promise<SistemaId[]> {
  const e = await lerSistemas();
  return SISTEMA_IDS.filter((id) => e[id].admin || e[id].todos);
}

/** Pura: aplica a regra do interruptor. Ligar "todos" liga "admin"; desligar "admin" com "todos" ligado é erro. */
export function proximoEstado(atual: EstadoSistema, campo: "admin" | "todos", valor: boolean): EstadoSistema {
  if (campo === "todos") return { admin: valor ? true : atual.admin, todos: valor };
  if (!valor && atual.todos) throw new Error("Desligue para todos primeiro.");
  return { admin: valor, todos: atual.todos };
}

export async function gravarSistema(id: SistemaId, campo: "admin" | "todos", valor: boolean): Promise<EstadoSistema> {
  if (!ehSistemaId(id)) throw new Error("Sistema inválido");
  // Lê direto do banco (sem o cache de 30 s) para a regra valer sobre o estado real.
  const [row] = await query<{ value: unknown }>("SELECT value FROM system_config WHERE name = ?", [PREFIXO + id]);
  const de = row ? lerEstado(row.value, sistemaPorId(id).padrao) : { ...sistemaPorId(id).padrao };
  const para = proximoEstado(de, campo, valor);
  await exec("INSERT INTO system_config (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [PREFIXO + id, JSON.stringify(para)]);
  clearCache();
  await log(null, "sistema", { id, campo, de: de[campo], para: para[campo], estado: para });
  return para;
}

/** Quando cada sistema mudou pela última vez (ISO), só para quem já foi gravado. */
export async function mudancas(): Promise<Partial<Record<SistemaId, string>>> {
  const rows = await query<{ name: string; updated_at: string }>("SELECT name, updated_at FROM system_config WHERE name LIKE 'sistema.%'");
  const out: Partial<Record<SistemaId, string>> = {};
  for (const r of rows) {
    const id = r.name.slice(PREFIXO.length);
    if (ehSistemaId(id)) out[id] = iso(String(r.updated_at));
  }
  return out;
}

export type MudancaSistema = { quando: string; id: SistemaId; campo: "admin" | "todos"; de: boolean; para: boolean };

export async function historicoSistemas(limite = 20): Promise<MudancaSistema[]> {
  const rows = await query<{ detail: string | null; created_at: string }>("SELECT detail, created_at FROM admin_log WHERE action = 'sistema' ORDER BY id DESC LIMIT ?", [Math.max(1, Math.min(limite, 100))]);
  const out: MudancaSistema[] = [];
  for (const r of rows) {
    const d = json<{ id?: string; campo?: string; de?: boolean; para?: boolean } | null>(r.detail, null);
    if (!d || !ehSistemaId(d.id) || (d.campo !== "admin" && d.campo !== "todos")) continue;
    out.push({ quando: iso(String(r.created_at)) ?? "", id: d.id, campo: d.campo, de: Boolean(d.de), para: Boolean(d.para) });
  }
  return out;
}

async function liberado(request: Request, id: SistemaId): Promise<"todos" | "admin" | null> {
  const estado = (await lerSistemas())[id];
  if (estado.todos) return "todos"; // sem ler cookie nem sessão
  if (estado.admin && temCookieAdmin(request) && (await isAdmin(request))) return "admin";
  return null;
}

/** Para loaders e actions de PÁGINAS: na primeira linha, antes de sessão e banco. Sistema fechado → 404 + noindex com `sistemaFechado`. */
export async function portaoSistema(request: Request, id: SistemaId): Promise<"todos" | "admin"> {
  const r = await liberado(request, id);
  if (r) return r;
  throw data({ sistemaFechado: id }, { status: 404, headers: { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } });
}

/** Para APIs e ações sem tela: mesma regra, resposta JSON 404. */
export async function exigirSistemaApi(request: Request, id: SistemaId): Promise<"todos" | "admin"> {
  const r = await liberado(request, id);
  if (r) return r;
  throw Response.json({ erro: "indisponivel" }, { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
}
