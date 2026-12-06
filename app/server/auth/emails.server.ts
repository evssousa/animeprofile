// E-mails de conta (link de criar senha) e o registro em email_log (com o endereço mascarado).
import { SITE } from "~/lib/site";
import { exec } from "../db.server";
import { sendMail } from "../mail.server";
import { VALIDADE_MIN } from "./tokens.server";

export function mascarar(email: string) {
  const [u = "", d = ""] = email.split("@");
  return `${u.slice(0, 2)}***@${d}`;
}

export async function registrarEmail(userId: string | null, email: string, kind: string, status: "enviado" | "falhou" | "barrado", erro?: string) {
  await exec("INSERT INTO email_log (user_id, to_masked, kind, status, error) VALUES (?,?,?,?,?)", [userId, mascarar(email).slice(0, 120), kind, status, erro?.slice(0, 300) ?? null]);
}

export function textoLinkSenha(link: string) {
  const text = `Olá!\n\nVocê pediu para criar ou recuperar a senha do ${SITE.name}.\n\nAbra este link (vale por ${VALIDADE_MIN} minutos e só funciona uma vez):\n${link}\n\nSe não foi você, ignore este e-mail: nada muda na sua conta.\n\n${SITE.name}`;
  const html = `<p>Olá!</p><p>Você pediu para criar ou recuperar a senha do <strong>${SITE.name}</strong>.</p><p><a href="${link}" style="display:inline-block;background:#c2352b;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">Criar minha senha</a></p><p style="color:#555;font-size:13px">O link vale por ${VALIDADE_MIN} minutos e só funciona uma vez. Se o botão não abrir, copie este endereço:<br>${link}</p><p style="color:#555;font-size:13px">Se não foi você, ignore este e-mail: nada muda na sua conta.</p>`;
  return { text, html };
}

/** Cria o link e envia. Devolve o status gravado em email_log. */
export async function enviarLinkSenha(userId: string, email: string, token: string): Promise<"enviado" | "falhou"> {
  const link = `${SITE.url}/redefinir-senha?t=${token}`;
  const { text, html } = textoLinkSenha(link);
  const r = await sendMail({ to: email, subject: `Crie sua senha do ${SITE.name}`, text, html });
  await registrarEmail(userId, email, "senha", r.ok ? "enviado" : "falhou", r.erro);
  return r.ok ? "enviado" : "falhou";
}
