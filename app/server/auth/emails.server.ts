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

const botao = (link: string, rotulo: string) => `<p><a href="${link}" style="display:inline-block;background:#c2352b;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">${rotulo}</a></p>`;
const miudo = (t: string) => `<p style="color:#555;font-size:13px">${t}</p>`;

export function textoConfirmacaoCadastro(username: string, link: string) {
  const text = `Olá, @${username}!\n\nFalta só um passo para criar sua conta no ${SITE.name}.\n\nAbra este link para confirmar o e-mail e entrar (vale por 24 horas):\n${link}\n\nSe não foi você, ignore este e-mail: nenhuma conta será criada.\n\n${SITE.name}`;
  const html = `<p>Olá, @${username}!</p><p>Falta só um passo para criar sua conta no <strong>${SITE.name}</strong>.</p>${botao(link, "Confirmar minha conta")}${miudo(`O link vale por 24 horas. Se o botão não abrir, copie este endereço:<br>${link}`)}${miudo("Se não foi você, ignore este e-mail: nenhuma conta será criada.")}`;
  return { text, html };
}

/** O @ já passou pela regra de caracteres (letras, números, _ e .), então pode ir no HTML. */
export async function enviarConfirmacaoCadastro(email: string, username: string, link: string): Promise<boolean> {
  const r = await sendMail({ to: email, subject: `Confirme sua conta no ${SITE.name}`, ...textoConfirmacaoCadastro(username, link) });
  await registrarEmail(null, email, "cadastro", r.ok ? "enviado" : "falhou", r.erro);
  return r.ok;
}

export async function enviarJaTemConta(email: string): Promise<void> {
  const entrar = `${SITE.url}/login`;
  const senha = `${SITE.url}/esqueci-senha`;
  const text = `Olá!\n\nAlguém (talvez você) tentou criar uma conta com este e-mail, mas ele já tem conta.\n\nPara entrar: ${entrar}\nEsqueceu a senha? ${senha}\n\nSe não foi você, ignore este e-mail.\n\n${SITE.name}`;
  const html = `<p>Olá!</p><p>Alguém (talvez você) tentou criar uma conta com este e-mail, mas ele já tem conta.</p>${botao(entrar, "Entrar")}${miudo(`Esqueceu a senha? <a href="${senha}">Crie uma nova</a>.`)}${miudo("Se não foi você, ignore este e-mail.")}`;
  const r = await sendMail({ to: email, subject: `Você já tem conta no ${SITE.name}`, text, html });
  await registrarEmail(null, email, "cadastro_existe", r.ok ? "enviado" : "falhou", r.erro);
}

/** Cria o link e envia. Devolve o status gravado em email_log. */
export async function enviarLinkSenha(userId: string, email: string, token: string): Promise<"enviado" | "falhou"> {
  const link = `${SITE.url}/redefinir-senha?t=${token}`;
  const { text, html } = textoLinkSenha(link);
  const r = await sendMail({ to: email, subject: `Crie sua senha do ${SITE.name}`, text, html });
  await registrarEmail(userId, email, "senha", r.ok ? "enviado" : "falhou", r.erro);
  return r.ok ? "enviado" : "falhou";
}
