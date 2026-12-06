// Interruptor de abertura do login dos usuários (system_config 'contas.abertura'): fechado | lista | todos.
// `fechado` ignora até as sessões já existentes (rollback na hora, sem deploy). docs/plano-fechar-menus-e-abrir-usuarios.md.
import { exec, json, query } from "../db.server";
import { clearCache, cached } from "../cache.server";

export type ModoAbertura = "fechado" | "lista" | "todos";
export const MODOS: ModoAbertura[] = ["fechado", "lista", "todos"];
const CHAVE = "abertura-contas";

export async function lerAbertura(): Promise<ModoAbertura> {
  try {
    return await cached(CHAVE, 30_000, async () => {
      const [row] = await query<{ value: unknown }>("SELECT value FROM system_config WHERE name = 'contas.abertura'");
      const modo = json<{ modo?: string }>(row?.value, {}).modo;
      return (MODOS as string[]).includes(modo ?? "") ? (modo as ModoAbertura) : "fechado";
    });
  } catch {
    return "fechado"; // na dúvida, fechado
  }
}

export async function gravarAbertura(modo: ModoAbertura) {
  if (!MODOS.includes(modo)) throw new Error("Modo inválido");
  await exec("INSERT INTO system_config (name, value) VALUES ('contas.abertura', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify({ modo })]);
  clearCache();
}

export type MotivoRecusa = "fechado" | "fora_da_lista" | "suspenso";

/** Pura: esta conta pode entrar agora? */
export function podeEntrar(user: { status: string; suspended_until?: string | null; released_at?: string | null }, modo: ModoAbertura, agora = Date.now()): { ok: true } | { ok: false; motivo: MotivoRecusa } {
  if (modo === "fechado") return { ok: false, motivo: "fechado" };
  if (user.status !== "ativo") {
    const ate = user.suspended_until ? Date.parse(user.suspended_until.replace(" ", "T") + "Z") : NaN;
    if (!(user.status === "suspenso" && !Number.isNaN(ate) && ate < agora)) return { ok: false, motivo: "suspenso" };
  }
  if (modo === "lista" && !user.released_at) return { ok: false, motivo: "fora_da_lista" };
  return { ok: true };
}
