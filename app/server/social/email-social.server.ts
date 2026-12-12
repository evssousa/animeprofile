// E-mail de retorno (docs/plano-quarto-amizades-retorno.md, fatia 4). Só com consentimento próprio; no máximo um resumo
// (domingo 18h) e um aviso de sequência longa (19h) por semana; todo e-mail tem descadastro em um clique. Sem SMTP, nada sai.
import { randomBytes } from "node:crypto";
import { TERMOS_VERSAO } from "~/lib/legal";
import { SITE } from "~/lib/site";
import { registrarEmail } from "../auth/emails.server";
import { exec, query, tx, uuidv7 } from "../db.server";
import { mailConfigured, sendMail } from "../mail.server";
import { abertoParaConta } from "../missoes/catalogo.server";
import { sequenciasEmRisco } from "../mundo/marcos.server";
import { semBloqueio } from "./bloqueio.server";

/** Sequência mínima para o aviso por e-mail, e teto de envios por rodada. */
export const DIAS_PARA_AVISAR_POR_EMAIL = 7;
const POR_RODADA = 200;

export async function lerEmailSocial(userId: string): Promise<boolean> {
  const [p] = await query<{ v: number }>("SELECT social_email_opt_in AS v FROM profiles WHERE id = ?", [userId]);
  return Boolean(Number(p?.v ?? 0));
}

export async function definirEmailSocial(userId: string, aceita: boolean): Promise<void> {
  await tx(async (conn) => {
    await exec("UPDATE profiles SET social_email_opt_in = ? WHERE id = ?", [aceita ? 1 : 0, userId], conn);
    await exec("INSERT INTO user_consents (id, user_id, purpose, granted, version) VALUES (?, ?, 'email_social', ?, ?)", [uuidv7(), userId, aceita ? 1 : 0, TERMOS_VERSAO], conn);
  });
}

export async function tokenDe(userId: string): Promise<string> {
  await exec("INSERT IGNORE INTO email_tokens (user_id, purpose, token) VALUES (?, 'social', ?)", [userId, randomBytes(24).toString("base64url")]);
  const [t] = await query<{ token: string }>("SELECT token FROM email_tokens WHERE user_id = ? AND purpose = 'social'", [userId]);
  return t.token;
}

async function donoDoToken(token: string): Promise<string | null> {
  const [t] = await query<{ user_id: string }>("SELECT user_id FROM email_tokens WHERE token = ? AND purpose = 'social'", [token]);
  return t?.user_id ?? null;
}

export const ehTokenSocial = async (token: string) => (await donoDoToken(token)) !== null;

/** Desliga só os avisos do Quarto e dos amigos. false = o token não é desta finalidade. */
export async function descadastrarSocial(token: string): Promise<boolean> {
  const userId = await donoDoToken(token);
  if (!userId) return false;
  if (await lerEmailSocial(userId)) await definirEmailSocial(userId, false);
  return true;
}

type Destino = { id: string; email: string; nome: string };

/** Entre as contas dadas (ou todas), quem aceitou, está em dia e ainda não recebeu este tipo nos últimos 6 dias. */
async function destinos(kind: string, ids?: string[]): Promise<Destino[]> {
  if (ids && !ids.length) return [];
  return query<Destino>(
    `SELECT u.id, u.email, COALESCE(NULLIF(TRIM(p.display_name), ''), p.username, 'Otaku') AS nome
     FROM profiles p JOIN users u ON u.id = p.id
     WHERE p.social_email_opt_in = 1 AND u.status = 'ativo' AND u.deletion_requested_at IS NULL ${ids ? "AND u.id IN (?)" : ""}
       AND NOT EXISTS (SELECT 1 FROM email_log e WHERE e.user_id = u.id AND e.kind = ? AND e.status = 'enviado' AND e.created_at >= UTC_TIMESTAMP(3) - INTERVAL 6 DAY)
     LIMIT 2000`,
    ids ? [ids, kind] : [kind],
  );
}

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Monta e envia um aviso (texto puro e HTML), com o descadastro no rodapé e no cabeçalho, e registra em email_log. */
async function enviar(d: Destino, kind: string, assunto: string, linhas: string[], botao: string, caminho: string): Promise<boolean> {
  const sair = `${SITE.url}/unsubscribe?token=${await tokenDe(d.id)}`;
  const link = `${SITE.url}${caminho}`;
  const porque = "Você recebe este e-mail porque ligou os avisos do Quarto e dos amigos em Privacidade.";
  const text = `Olá, ${d.nome}!\n\n${linhas.join("\n")}\n\n${botao}: ${link}\n\n${porque}\nParar de receber: ${sair}`;
  const html = `<p>Olá, ${escapar(d.nome)}!</p>${linhas.map((l) => `<p>${escapar(l)}</p>`).join("")}<p><a href="${link}" style="display:inline-block;background:#c2352b;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">${botao}</a></p><p style="color:#555;font-size:13px">${porque}<br><a href="${sair}">Parar de receber estes avisos</a></p>`;
  const r = await sendMail({ to: d.email, subject: assunto, text, html, headers: { "List-Unsubscribe": `<${sair}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } });
  await registrarEmail(d.id, d.email, kind, r.ok ? "enviado" : "falhou", r.erro);
  return r.ok;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

async function novidadesDaSemana(userId: string) {
  const semana = "UTC_TIMESTAMP(3) - INTERVAL 7 DAY";
  const [r] = await query<{ interacoes: number; seguidores: number; amigos: number; vivas: number }>(
    `SELECT
       (SELECT COUNT(*) FROM room_interactions ri WHERE ri.to_user = ? AND ri.created_at >= NOW(3) - INTERVAL 7 DAY AND ${semBloqueio("ri.from_user")}) AS interacoes,
       (SELECT COUNT(*) FROM user_follows f WHERE f.following_id = ? AND f.created_at >= ${semana}) AS seguidores,
       (SELECT COUNT(*) FROM user_follows f JOIN user_follows v ON v.follower_id = f.following_id AND v.following_id = f.follower_id
          WHERE f.follower_id = ? AND GREATEST(f.created_at, v.created_at) >= ${semana}) AS amigos,
       (SELECT COUNT(*) FROM room_bonds rb WHERE (rb.user_a = ? OR rb.user_b = ?) AND rb.streak >= 2 AND rb.streak_day >= CURRENT_DATE - INTERVAL 1 DAY) AS vivas`,
    [userId, userId, userId, userId, userId, userId, userId],
  );
  return { interacoes: Number(r.interacoes), seguidores: Number(r.seguidores), amigos: Number(r.amigos), vivas: Number(r.vivas) };
}

/** Domingo 18h: o que aconteceu na semana. Sem novidade, não vai. */
export async function enviarResumoSemanal(): Promise<{ enviados: number; falhas: number; motivo?: string }> {
  if (!mailConfigured()) return { enviados: 0, falhas: 0, motivo: "SMTP não configurado" };
  let enviados = 0;
  let falhas = 0;
  for (const d of await destinos("social_resumo")) {
    if (enviados + falhas >= POR_RODADA) break;
    if (!(await abertoParaConta(d.id, "quarto"))) continue;
    const n = await novidadesDaSemana(d.id);
    const social = await abertoParaConta(d.id, "amigos");
    const partes = [
      n.interacoes && plural(n.interacoes, "interação", "interações"),
      social && n.amigos && plural(n.amigos, "amigo novo", "amigos novos"),
      social && n.seguidores && plural(n.seguidores, "seguidor novo", "seguidores novos"),
    ].filter(Boolean) as string[];
    if (!partes.length) continue;
    const linhas = [`Nesta semana: ${partes.join(", ")}.`, ...(n.vivas ? [`Você tem ${plural(n.vivas, "sequência viva", "sequências vivas")}. Não deixe apagar!`] : [])];
    if (await enviar(d, "social_resumo", `Sua semana no ${SITE.name}: ${partes.slice(0, 2).join(" e ")}`, linhas, "Ver meu quarto", "/quarto")) enviados++;
    else falhas++;
  }
  return { enviados, falhas };
}

/** 19h: sequência de 7 dias ou mais que acaba à meia-noite. */
export async function enviarRiscoPorEmail(agora = new Date()): Promise<{ emails: number; falhasEmail: number }> {
  let emails = 0;
  let falhasEmail = 0;
  if (!mailConfigured()) return { emails, falhasEmail };
  const porPessoa = await sequenciasEmRisco(agora, DIAS_PARA_AVISAR_POR_EMAIL);
  for (const d of await destinos("social_risco", [...porPessoa.keys()])) {
    if (emails + falhasEmail >= POR_RODADA) break;
    if (!(await abertoParaConta(d.id, "quarto"))) continue;
    const [maior, ...outras] = porPessoa.get(d.id)!;
    const linhas = [
      `Sua sequência de ${maior.dias} dias com ${maior.nome} acaba à meia-noite.`,
      ...(outras.length ? [`Também estão em risco: ${outras.map((o) => `${o.nome} (${o.dias} dias)`).join(", ")}.`] : []),
    ];
    if (await enviar(d, "social_risco", `Sua sequência de ${maior.dias} dias com ${maior.nome} acaba hoje`, linhas, "Interagir agora", "/quarto#lacos")) emails++;
    else falhasEmail++;
  }
  return { emails, falhasEmail };
}
