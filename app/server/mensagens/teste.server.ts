// Contas de teste das Mensagens (system_config 'teste.mensagens', até 5): com o sistema em "Para mim", além do dono só elas entram,
// e só conversam entre si e com ele. Sem nada de sistemas aqui: o portão (sistemas.server) importa este arquivo.
import { cached, clearCache } from "../cache.server";
import { exec, json, query } from "../db.server";

export const MAX_CONTAS_TESTE = 5;
const NOME = "teste.mensagens";

export async function contasDeTeste(): Promise<string[]> {
  try {
    return await cached(NOME, 30_000, async () => {
      const [r] = await query<{ value: unknown }>("SELECT value FROM system_config WHERE name = ?", [NOME]);
      const v = json<unknown>(r?.value, []);
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX_CONTAS_TESTE) : [];
    });
  } catch {
    return [];
  }
}

export async function gravarContasDeTeste(ids: string[]): Promise<void> {
  await exec("INSERT INTO system_config (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [NOME, JSON.stringify([...new Set(ids)].slice(0, MAX_CONTAS_TESTE))]);
  clearCache();
}
