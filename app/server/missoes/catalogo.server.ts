// Catálogo das missões (tabela `missions`) e o portão "este sistema está aberto para esta conta?". docs/plano-missoes.md.
import type { SistemaId } from "~/lib/sistemas";
import { contaDoAdmin } from "../auth/conta-admin.server";
import { cached, clearCache } from "../cache.server";
import { query } from "../db.server";
import { lerSistemas } from "../sistemas/sistemas.server";
import { contasDeTeste } from "../mensagens/teste.server";

export type Missao = {
  id: number;
  code: string;
  event: string;
  period: "diaria" | "semanal" | "unica";
  target: number;
  coins: number;
  xp: number;
  title: string;
  description: string;
  route: string | null;
  sort_order: number;
  is_active: boolean;
  legacy_code: string | null;
};

const num = (v: unknown) => Number(v ?? 0);

export function linhaParaMissao(r: Record<string, unknown>): Missao {
  return {
    id: num(r.id), code: String(r.code), event: String(r.event), period: r.period as Missao["period"], target: num(r.target),
    coins: num(r.coins), xp: num(r.xp), title: String(r.title), description: String(r.description ?? ""), route: (r.route as string | null) ?? null,
    sort_order: num(r.sort_order), is_active: Boolean(num(r.is_active)), legacy_code: (r.legacy_code as string | null) ?? null,
  };
}

/** Todas as missões ativas (cache de 30 s; `limparCacheMissoes` depois de qualquer edição). */
export function missoesAtivas(): Promise<Missao[]> {
  return cached("missoes", 30_000, async () => (await query<Record<string, unknown>>("SELECT * FROM missions WHERE is_active = 1 ORDER BY sort_order, id")).map(linhaParaMissao));
}

export const limparCacheMissoes = () => clearCache();

/**
 * O sistema está aberto para esta conta? "Para todos" vale para qualquer um; "Para mim" (só admin) vale só para a conta do `ADMIN_EMAIL`.
 * Não lança. `null` = sistema sempre no ar.
 */
export async function abertoParaConta(userId: string, sistema: SistemaId | null): Promise<boolean> {
  if (!sistema) return true;
  try {
    const e = (await lerSistemas())[sistema];
    if (e.todos) return true;
    if (!e.admin) return false;
    if (sistema === "mensagens" && (await contasDeTeste()).includes(userId)) return true;
    return (await contaDoAdmin())?.userId === userId;
  } catch {
    return false;
  }
}

/**
 * O sistema DO EVENTO de uma missão só conta quando está aberto "Para todos": missão de coisa que ainda não abriu não aparece, não conta e
 * não se resgata (nem para o dono, que testa as Missões em si pelo "Para mim" do sistema `missoes`). `null` = sistema sempre no ar.
 */
export async function eventoAbertoParaTodos(sistema: SistemaId | null): Promise<boolean> {
  if (!sistema) return true;
  try {
    return Boolean((await lerSistemas())[sistema]?.todos);
  } catch {
    return false;
  }
}
