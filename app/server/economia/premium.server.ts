// Premium e Rubis só valem com o sistema "premium" aberto para a conta (Para mim / Para todos em /admin/sistemas).
// Desligado: ninguém é Premium (sem multiplicador, saves extras, desconto nem selo) e os Rubis viram AP (lib/economia/rubis.ts).
import { abertoParaConta } from "../missoes/catalogo.server";
import { lerSistemas } from "../sistemas/sistemas.server";

/** Premium ligado para esta conta; sem conta, só se estiver aberto para todos. */
export async function premiumLigado(userId: string | null): Promise<boolean> {
  if (userId) return abertoParaConta(userId, "premium");
  try {
    return Boolean((await lerSistemas()).premium?.todos);
  } catch {
    return false;
  }
}

/** Tira o plano de uma linha da carteira quando o Premium está desligado (só na memória; nada é gravado). */
export function semPlano<T extends { premium_plan?: string | null; premium_until?: string | null }>(w: T, ligado: boolean): T {
  return ligado ? w : { ...w, premium_plan: null, premium_until: null };
}
