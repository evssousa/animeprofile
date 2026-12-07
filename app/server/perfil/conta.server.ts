// Conta: aparelhos (sessões) e troca de e-mail por link. docs/plano-editar-perfil.md, fatia 5.
import { createHash, randomBytes } from "node:crypto";
import { SITE } from "~/lib/site";
import { resumoAparelho, haQuanto } from "~/lib/perfil/aparelho";
import { exec, query, tx } from "../db.server";
import { mascarar, registrarEmail } from "../auth/emails.server";
import { sendMail } from "../mail.server";
import { conferirSenha } from "../auth/senha.server";
import { encerrarOutras } from "../auth/sessao.server";

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
export const VALIDADE_EMAIL_MIN = 30;
const POR_HORA = 3;

export type Aparelho = { chave: string; navegador: string; sistema: string; celular: boolean; ultimoUso: string; atual: boolean };

/** Sessões abertas da conta, a mais recente primeiro. `chave` = 12 primeiros caracteres do id (não revela o cookie). */
export async function listarAparelhos(userId: string, idAtual: string | null): Promise<Aparelho[]> {
  const linhas = await query<{ id: string; user_agent: string | null; last_seen_at: string }>(
    "SELECT id, user_agent, last_seen_at FROM sessions WHERE user_id = ? AND expires_at > UTC_TIMESTAMP(3) ORDER BY last_seen_at DESC LIMIT 20",
    [userId],
  );
  return linhas.map((l) => ({ chave: l.id.slice(0, 12), ...resumoAparelho(l.user_agent), ultimoUso: haQuanto(l.last_seen_at), atual: l.id === idAtual }));
}

/** Sai de um aparelho (nunca do atual). */
export async function sairDoAparelho(userId: string, chave: string, idAtual: string | null): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{12}$/.test(chave)) return false;
  const r = await exec("DELETE FROM sessions WHERE user_id = ? AND id LIKE ? AND id <> ?", [userId, `${chave}%`, idAtual ?? ""]);
  return r.affected > 0;
}

export const sairDosOutros = (userId: string, idAtual: string | null) => encerrarOutras(userId, idAtual);

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export type ResultadoTroca = { ok: true; para: string } | { ok: false; erro: string };

/** Pede a troca: confere a senha, o e-mail livre e o limite de 3 por hora; manda o link ao endereço NOVO e um aviso ao antigo. */
export async function pedirTrocaEmail(userId: string, novoBruto: string, senha: string): Promise<ResultadoTroca> {
  const novo = novoBruto.trim().toLowerCase();
  if (!EMAIL_RE.test(novo) || novo.length > 254) return { ok: false, erro: "Esse e-mail não parece certo." };
  const [u] = await query<{ email: string; password_hash: string | null }>("SELECT email, password_hash FROM users WHERE id = ?", [userId]);
  if (!u) return { ok: false, erro: "Conta não encontrada." };
  if (!u.password_hash) return { ok: false, erro: "Crie uma senha antes de trocar o e-mail (veja “Senha”, logo abaixo)." };
  if (novo === u.email.toLowerCase()) return { ok: false, erro: "Esse já é o seu e-mail." };
  if (!(await conferirSenha(u.password_hash, senha))) return { ok: false, erro: "Senha errada." };
  const [uso] = await query<{ id: string }>("SELECT id FROM users WHERE email = ? AND id <> ?", [novo, userId]);
  if (uso) return { ok: false, erro: "Esse e-mail já está em uso." };
  const [n] = await query<{ n: number }>("SELECT COUNT(*) n FROM auth_tokens WHERE user_id = ? AND kind = 'email' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 1 HOUR", [userId]);
  if (Number(n?.n) >= POR_HORA) return { ok: false, erro: "Muitos pedidos. Tente de novo daqui a pouco." };

  const token = randomBytes(32).toString("base64url");
  await exec("UPDATE auth_tokens SET used_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND kind = 'email' AND used_at IS NULL", [userId]);
  await exec(`INSERT INTO auth_tokens (id, user_id, kind, payload, expires_at) VALUES (?,?, 'email', ?, UTC_TIMESTAMP(3) + INTERVAL ${VALIDADE_EMAIL_MIN} MINUTE)`, [sha(token), userId, novo]);
  const link = `${SITE.url}/configuracoes/email?t=${token}`;
  const r = await sendMail({
    to: novo,
    subject: `Confirme seu novo e-mail do ${SITE.name}`,
    text: `Olá!\n\nVocê pediu para usar este endereço na sua conta do ${SITE.name}.\n\nAbra este link para confirmar (vale por ${VALIDADE_EMAIL_MIN} minutos e só funciona uma vez):\n${link}\n\nSe não foi você, ignore este e-mail: nada muda na sua conta.\n\n${SITE.name}`,
    html: `<p>Olá!</p><p>Você pediu para usar este endereço na sua conta do <strong>${SITE.name}</strong>.</p><p><a href="${link}" style="display:inline-block;background:#c2352b;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">Confirmar novo e-mail</a></p><p style="color:#555;font-size:13px">O link vale por ${VALIDADE_EMAIL_MIN} minutos e só funciona uma vez. Se o botão não abrir, copie este endereço:<br>${link}</p><p style="color:#555;font-size:13px">Se não foi você, ignore este e-mail: nada muda na sua conta.</p>`,
  });
  await registrarEmail(userId, novo, "email_troca", r.ok ? "enviado" : "falhou", r.erro);
  if (!r.ok) {
    await exec("UPDATE auth_tokens SET used_at = UTC_TIMESTAMP(3) WHERE id = ?", [sha(token)]);
    return { ok: false, erro: "Não foi possível enviar o e-mail agora. Tente de novo mais tarde." };
  }
  // Aviso ao endereço antigo (se falhar, a troca segue valendo só com a confirmação no novo).
  const aviso = await sendMail({
    to: u.email,
    subject: `Seu e-mail do ${SITE.name} está sendo trocado`,
    text: `Olá!\n\nAlguém pediu para trocar o e-mail da sua conta do ${SITE.name} para ${mascarar(novo)}. A troca só vale se o novo endereço for confirmado.\n\nSe não foi você, troque a sua senha agora em Editar perfil > Conta.\n\n${SITE.name}`,
  });
  await registrarEmail(userId, u.email, "email_aviso", aviso.ok ? "enviado" : "falhou", aviso.erro);
  return { ok: true, para: novo };
}

export type EstadoTrocaEmail = { estado: "ok"; para: string; userId: string } | { estado: "invalido" | "vencido" | "usado" };

export async function estadoTrocaEmail(token: string): Promise<EstadoTrocaEmail> {
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(token)) return { estado: "invalido" };
  const [r] = await query<{ user_id: string; payload: string | null; usado: number; vencido: number }>(
    "SELECT user_id, payload, used_at IS NOT NULL AS usado, expires_at < UTC_TIMESTAMP(3) AS vencido FROM auth_tokens WHERE id = ? AND kind = 'email'",
    [sha(token)],
  );
  if (!r?.payload) return { estado: "invalido" };
  if (Number(r.usado)) return { estado: "usado" };
  if (Number(r.vencido)) return { estado: "vencido" };
  return { estado: "ok", para: r.payload, userId: r.user_id };
}

/** Confirma: uso único; o e-mail novo ainda precisa estar livre. Troca, marca como confirmado e derruba as outras sessões. */
export async function confirmarTrocaEmail(token: string, idSessaoAtual: string | null): Promise<{ ok: true; para: string } | { ok: false; erro: string }> {
  const e = await estadoTrocaEmail(token);
  if (e.estado !== "ok") return { ok: false, erro: e.estado === "vencido" ? "Este link venceu. Peça a troca de novo." : e.estado === "usado" ? "Este link já foi usado." : "Este link não é válido." };
  const feito = await tx(async (conn) => {
    const uso = await exec("UPDATE auth_tokens SET used_at = UTC_TIMESTAMP(3) WHERE id = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP(3)", [sha(token)], conn);
    if (uso.affected !== 1) return "usado" as const;
    const [outro] = await query<{ id: string }>("SELECT id FROM users WHERE email = ? AND id <> ? FOR UPDATE", [e.para, e.userId], conn);
    if (outro) return "em-uso" as const;
    await exec("UPDATE users SET email = ?, email_confirmed_at = UTC_TIMESTAMP(3), edited_at = UTC_TIMESTAMP(3) WHERE id = ?", [e.para, e.userId], conn);
    return "ok" as const;
  });
  if (feito === "usado") return { ok: false, erro: "Este link já foi usado." };
  if (feito === "em-uso") return { ok: false, erro: "Esse e-mail já está em uso por outra conta." };
  await encerrarOutras(e.userId, idSessaoAtual);
  return { ok: true, para: e.para };
}
