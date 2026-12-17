// Barreiras do cadastro contra robôs: carimbo de tempo assinado, domínio sem caixa de e-mail e teto global (docs/plano-cadastro.md).
import { createHmac, timingSafeEqual } from "node:crypto";
import { promises as dns } from "node:dns";
import { SITE } from "~/lib/site";
import type { Config } from "~/lib/economia/config-chaves";
import { cached } from "../cache.server";
import { query } from "../db.server";
import { sendMail } from "../mail.server";
import { inicioDoDiaUtc } from "./dia.server";
import { registrarEmail } from "./emails.server";

export const MIN_PREENCHIMENTO_MS = 3000;
const MAX_PREENCHIMENTO_MS = 2 * 3600_000;

const assinar = (t: string) => createHmac("sha256", process.env.SESSION_SECRET ?? "").update(`cadastro|${t}`).digest("hex").slice(0, 16);

/** Vai num campo oculto do formulário: diz quando a tela foi aberta. */
export const carimbo = (agora = Date.now()) => `${agora}.${assinar(String(agora))}`;

export function conferirCarimbo(valor: string, agora = Date.now()): "ok" | "rapido" | "velho" | "falso" {
  const [t = "", assinatura = ""] = valor.split(".");
  const certa = assinar(t);
  if (!/^\d{10,15}$/.test(t) || assinatura.length !== certa.length || !timingSafeEqual(Buffer.from(assinatura), Buffer.from(certa))) return "falso";
  const passou = agora - Number(t);
  return passou < MIN_PREENCHIMENTO_MS ? "rapido" : passou > MAX_PREENCHIMENTO_MS ? "velho" : "ok";
}

/** O domínio recebe e-mail? Demora ou falha do DNS = aceita (não punir quem é de verdade). */
export async function temMx(dominio: string): Promise<boolean> {
  return cached(`mx:${dominio}`, 3600_000, async () => {
    let timer: NodeJS.Timeout | undefined;
    const limite = new Promise<boolean>((ok) => (timer = setTimeout(() => ok(true), 2500)));
    const consulta = dns.resolveMx(dominio).then(
      (mx) => mx.some((r) => r.exchange && r.exchange !== "."),
      (e: NodeJS.ErrnoException) => !["ENOTFOUND", "ENODATA"].includes(e.code ?? ""),
    );
    try {
      return await Promise.race([consulta, limite]);
    } finally {
      clearTimeout(timer);
    }
  });
}

export async function tetoAtingido(cfg: Config, agora = new Date()): Promise<"hora" | "dia" | null> {
  const [hora] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM signup_requests WHERE created_at > UTC_TIMESTAMP(3) - INTERVAL 1 HOUR");
  if (Number(hora?.n) >= cfg["cadastro.teto_hora"]) return "hora";
  const [dia] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE origin = 'novo' AND created_at >= ?", [inicioDoDiaUtc(agora)]);
  return Number(dia?.n) >= cfg["cadastro.teto_dia"] ? "dia" : null;
}

/** Um e-mail por dia ao admin quando o teto barra alguém. Nunca derruba o pedido. */
export async function avisarTeto(qual: "hora" | "dia") {
  const admin = process.env.ADMIN_EMAIL?.trim();
  if (!admin) return;
  const [ja] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM email_log WHERE kind = 'alerta_cadastro' AND created_at >= ?", [inicioDoDiaUtc(new Date())]);
  if (Number(ja?.n) > 0) return;
  const text = `O teto de cadastros por ${qual} foi atingido no ${SITE.name}.\n\nSe for ataque: desligue "Cadastro" em ${SITE.url}/admin/sistemas.\nSe for gente de verdade: aumente o teto em ${SITE.url}/admin/configuracoes (aba Cadastro).`;
  const r = await sendMail({ to: admin, subject: `Teto de cadastros atingido (${SITE.name})`, text });
  await registrarEmail(null, admin, "alerta_cadastro", r.ok ? "enviado" : "falhou", r.erro);
}
