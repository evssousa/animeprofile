// Valores da economia (tabela economy_config). Leitura com cache de 30 s; gravação só pelo painel, validada e registrada.
import { CHAVES, validarMudancas, type Config } from "~/lib/economia/config-chaves";
import { validarOrcamento } from "~/lib/missoes/regras";
import { exec, query, tx } from "../db.server";

let cache: { em: number; cfg: Config } | null = null;
const TTL = 30_000;

export const limparCacheConfig = () => {
  cache = null;
};

/** Lê tudo. Chave do catálogo ausente no banco = erro (dinheiro falha fechado). */
export async function lerConfig(conn?: Parameters<typeof query>[2]): Promise<Config> {
  if (!conn && cache && Date.now() - cache.em < TTL) return cache.cfg;
  const rows = await query<{ key: string; value_int: number }>("SELECT `key`, value_int FROM economy_config", [], conn);
  const cfg: Config = {};
  for (const r of rows) cfg[r.key] = Number(r.value_int);
  for (const ch of CHAVES) if (!(ch.key in cfg)) throw new Error(`Configuração ausente: ${ch.key}`);
  if (!conn) cache = { em: Date.now(), cfg };
  return cfg;
}

export type ResultadoSalvar = { ok: true; mudou: number } | { ok: false; erros: string[] };

/** Grava só o que mudou, em transação, com uma linha de histórico por chave. */
export async function salvarConfig(adminId: string, novas: Config): Promise<ResultadoSalvar> {
  const atual = await lerConfig();
  const mudancas: Config = {};
  for (const [k, v] of Object.entries(novas)) if (atual[k] !== v) mudancas[k] = v;
  const erros = validarMudancas(atual, mudancas);
  // Missões: tetos e bônus não podem ficar abaixo do que as missões ativas já pagam (o catálogo é lido do banco).
  if (!erros.length && Object.keys(mudancas).some((k) => k.startsWith("missoes."))) {
    try {
      const m = await query<{ code: string; event: string; period: string; target: number; coins: number; xp: number; is_active: number }>("SELECT code, event, period, target, coins, xp, is_active FROM missions");
      erros.push(...validarOrcamento(m.map((x) => ({ code: x.code, event: x.event, period: x.period, target: Number(x.target), coins: Number(x.coins), xp: Number(x.xp), ativa: Boolean(Number(x.is_active)) })), { ...atual, ...mudancas }));
    } catch {
      /* sem a tabela de missões (banco antigo): nada a conferir */
    }
  }
  if (erros.length) return { ok: false, erros };
  const chaves = Object.keys(mudancas);
  if (chaves.length === 0) return { ok: true, mudou: 0 };
  await tx(async (conn) => {
    for (const k of chaves) {
      await exec("UPDATE economy_config SET value_int = ?, updated_by = ? WHERE `key` = ?", [mudancas[k], adminId, k], conn);
      await exec("INSERT INTO economy_config_log (`key`, old_value, new_value, admin_id) VALUES (?, ?, ?, ?)", [k, atual[k], mudancas[k], adminId], conn);
    }
  });
  limparCacheConfig();
  return { ok: true, mudou: chaves.length };
}

export async function historicoConfig(limite = 50) {
  return query<{ id: number; key: string; old_value: number | null; new_value: number; admin_id: string | null; created_at: string }>(
    "SELECT id, `key`, old_value, new_value, admin_id, created_at FROM economy_config_log ORDER BY id DESC LIMIT ?",
    [limite],
  );
}

/** Desfaz uma mudança do histórico (volta a chave ao valor antigo), passando pela mesma validação do painel. */
export async function voltarValor(adminId: string, logId: number): Promise<ResultadoSalvar> {
  const [l] = await query<{ key: string; old_value: number | null }>("SELECT `key`, old_value FROM economy_config_log WHERE id = ?", [logId]);
  if (!l || l.old_value === null) return { ok: false, erros: ["Essa mudança não pode ser desfeita."] };
  return salvarConfig(adminId, { [l.key]: Number(l.old_value) });
}

/** Mudança "grande" (3× maior, 3× menor ou zerar) que pede confirmação no painel. */
export const mudancaGrande = (antes: number, depois: number) => (antes > 0 && depois === 0) || (antes > 0 && (depois >= antes * 3 || depois * 3 <= antes));
