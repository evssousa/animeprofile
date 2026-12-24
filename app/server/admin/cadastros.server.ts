// Cadastro de contas novas no painel Segurança: números, contas recentes com alertas, pedidos pendentes e domínios bloqueados.
import { nomeGerado, PROVEDORES_COMUNS } from "~/lib/cadastro";
import { inicioDoDiaUtc } from "../auth/dia.server";
import { mascarar } from "../auth/emails.server";
import { turnstileChaves } from "../auth/turnstile.server";
import { exec, query } from "../db.server";
import { lerConfig } from "../economia/config.server";
import { log } from "./log.server";

const n = async (sql: string, params: unknown[] = []) => Number((await query<{ n: number }>(sql, params))[0]?.n ?? 0);

export async function cadastrosResumo(busca = "") {
  const [pedidos, confirmados, contas, hoje, pendentes, cfg] = await Promise.all([
    n("SELECT COUNT(*) n FROM signup_requests WHERE created_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR"),
    n("SELECT COUNT(*) n FROM signup_requests WHERE created_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR AND user_id IS NOT NULL"),
    n("SELECT COUNT(*) n FROM users WHERE origin = 'novo' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR"),
    n("SELECT COUNT(*) n FROM users WHERE origin = 'novo' AND created_at >= ?", [inicioDoDiaUtc(new Date())]),
    n("SELECT COUNT(*) n FROM signup_requests WHERE used_at IS NULL AND expires_at > UTC_TIMESTAMP(3)"),
    lerConfig(),
  ]);
  const linhas = await query<{ id: string; email: string; username: string | null; created_at: string; mesma_rede: number }>(
    `SELECT u.id, u.email, p.username, u.created_at,
            (SELECT COUNT(*) FROM users o WHERE o.origin = 'novo' AND o.signup_ip_hash = u.signup_ip_hash AND o.created_at > UTC_TIMESTAMP(3) - INTERVAL 7 DAY) AS mesma_rede
       FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.origin = 'novo' AND u.status <> 'excluido' ORDER BY u.created_at DESC LIMIT 50`,
  );
  const termo = `%${busca.trim().toLowerCase().slice(0, 100).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const dominios = await query<{ domain: string }>("SELECT domain FROM blocked_email_domains WHERE domain LIKE ? ORDER BY created_at DESC, domain LIMIT 30", [termo]);
  return {
    pedidos,
    confirmaram: pedidos ? Math.round((confirmados / pedidos) * 100) : null,
    contas,
    tetoDia: hoje >= cfg["cadastro.teto_dia"],
    captcha: !!turnstileChaves(),
    pendentes,
    recentes: linhas.map((l) => ({
      id: l.id,
      username: l.username,
      email: mascarar(l.email),
      quando: l.created_at,
      nomeGerado: nomeGerado(l.email.split("@")[0]),
      mesmaRede: Number(l.mesma_rede) >= 3,
    })),
    dominios: dominios.map((d) => d.domain),
    totalDominios: await n("SELECT COUNT(*) n FROM blocked_email_domains"),
  };
}

export async function cancelarPendentes() {
  const { affected } = await exec("UPDATE signup_requests SET expires_at = UTC_TIMESTAMP(3) - INTERVAL 1 SECOND WHERE used_at IS NULL AND expires_at > UTC_TIMESTAMP(3)");
  await log(null, "cadastro_cancelar_pendentes", { pedidos: affected });
  return affected;
}

export async function bloquearDominio(bruto: string): Promise<{ ok: true; dominio: string } | { ok: false; erro: string }> {
  const dominio = bruto.trim().toLowerCase().replace(/^.*@/, "").slice(0, 191);
  if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(dominio)) return { ok: false, erro: "Digite um domínio válido, como exemplo.com." };
  if (PROVEDORES_COMUNS.has(dominio)) return { ok: false, erro: "Esse é um provedor comum: bloquear barraria gente de verdade. Suspenda só a conta." };
  await exec("INSERT IGNORE INTO blocked_email_domains (domain, reason) VALUES (?, 'bloqueado no painel')", [dominio]);
  await log(null, "dominio_bloquear", { dominio });
  return { ok: true, dominio };
}

export async function liberarDominio(dominio: string) {
  const { affected } = await exec("DELETE FROM blocked_email_domains WHERE domain = ?", [dominio]);
  if (affected) await log(null, "dominio_liberar", { dominio });
}
