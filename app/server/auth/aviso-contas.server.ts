// Aviso de reabertura aos cadastrados (docs/email-reabertura.md, texto aprovado pelo dono em 2026-12-13).
// Nada sai sozinho: o envio começa pelo botão em /admin/emails e só anda com o login em "Todos". Lotes de 20 a cada
// 10 min (tarefa aviso-contas); uma pessoa nunca recebe duas vezes (email_log) e pode se descadastrar em um clique.
import { randomBytes } from "node:crypto";
import { SITE } from "~/lib/site";
import { exec, json, query, uuidv7 } from "../db.server";
import { mailConfigured, sendMail } from "../mail.server";
import { lerAbertura } from "./abertura.server";
import { registrarEmail } from "./emails.server";

export const TIPO = "aviso_abertura";
export const LOTE = 20;
const MAX_TENTATIVAS = 3;
/** Falhas seguidas que pausam o envio (limite do provedor ou SMTP fora do ar). */
export const FALHAS_PARA_PAUSAR = 3;

export type EstadoAviso = { ligado: boolean; motivoPausa: string | null };

export async function lerAviso(): Promise<EstadoAviso> {
  const [row] = await query<{ value: unknown }>("SELECT value FROM system_config WHERE name = 'contas.aviso'");
  const v = json<Partial<EstadoAviso>>(row?.value, {});
  return { ligado: v.ligado === true, motivoPausa: v.motivoPausa ?? null };
}

export async function gravarAviso(ligado: boolean, motivoPausa: string | null = null) {
  await exec("INSERT INTO system_config (name, value) VALUES ('contas.aviso', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify({ ligado, motivoPausa })]);
}

// Conta ativa, com e-mail confirmado ou do Google, sem pedido de exclusão e sem descadastro.
const PODE_RECEBER = `u.status = 'ativo' AND u.deletion_requested_at IS NULL AND u.email NOT LIKE '%@invalid.local'
  AND (u.email_confirmed_at IS NOT NULL OR EXISTS (SELECT 1 FROM user_identities i WHERE i.user_id = u.id AND i.provider = 'google'))
  AND NOT EXISTS (SELECT 1 FROM email_unsubscribe_tokens t WHERE t.email = u.email AND t.used_at IS NOT NULL)`;
const JA_RECEBEU = `EXISTS (SELECT 1 FROM email_log e WHERE e.user_id = u.id AND e.kind = '${TIPO}' AND e.status = 'enviado')`;
const TENTATIVAS = `(SELECT COUNT(*) FROM email_log f WHERE f.user_id = u.id AND f.kind = '${TIPO}' AND f.status = 'falhou')`;

export async function contarAviso(): Promise<{ faltam: number; enviados: number; desistidos: number }> {
  const [r] = await query<{ faltam: number; desistidos: number }>(
    `SELECT COALESCE(SUM(${TENTATIVAS} < ${MAX_TENTATIVAS}), 0) AS faltam, COALESCE(SUM(${TENTATIVAS} >= ${MAX_TENTATIVAS}), 0) AS desistidos
       FROM users u WHERE ${PODE_RECEBER} AND NOT ${JA_RECEBEU}`,
  );
  const [e] = await query<{ n: number }>("SELECT COUNT(DISTINCT user_id) AS n FROM email_log WHERE kind = ? AND status = 'enviado'", [TIPO]);
  return { faltam: Number(r?.faltam ?? 0), enviados: Number(e?.n ?? 0), desistidos: Number(r?.desistidos ?? 0) };
}

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FAZER: [string, string][] = [
  ["Check-in diário", "AP Coins todo dia, com prêmio que cresce até o dia 30."],
  ["Figurinhas", "abra pacotes e complete álbuns de anime."],
  ["Missões", "tarefas diárias e semanais que pagam AP Coins e XP."],
  ["Loja", "molduras, cores de nome e emblemas para o seu perfil."],
  ["Quarto Otaku (novo)", "decore seu canto, monte seu boneco, siga a galera e interaja com os quartos deles."],
];

export function textoAviso(nome: string, sair: string) {
  const assunto = `Sua conta no ${SITE.name} está de volta`;
  const previa = "Suas moedas e figurinhas estão guardadas. Veja como entrar.";
  const entrar = `${SITE.url}/login`;
  const contato = `${SITE.url}/contato`;
  const abertura = `O ${SITE.name} mudou de casa e está de cara nova. Sua conta continua lá, com o seu perfil, suas AP Coins e suas figurinhas.`;
  const comSenha = ["Você entrava com e-mail e senha?", "Use a mesma senha."];
  const semSenha = ["Você entrava com o Google, ou esqueceu a senha?", 'O botão do Google não existe mais. Na tela de entrada, toque em "Esqueceu sua senha? Criar ou redefinir", digite este e-mail e crie sua senha pelo link que vai chegar.'];
  const ajuda = "Se algo da sua conta estiver diferente do que você lembra, ou se não conseguir entrar, fale com a gente:";
  const porque = `Você está recebendo este e-mail porque tem uma conta no ${SITE.name}.`;
  const excluir = "Para excluir a conta, entre e vá em Configurações → Privacidade.";
  const text = `Olá, ${nome}!

${abertura}

COMO ENTRAR
- ${comSenha.join(" ")}
- ${semSenha.join(" ")}

Entrar na minha conta: ${entrar}

O QUE TEM PARA FAZER AGORA
${FAZER.map(([t, d]) => `- ${t}: ${d}`).join("\n")}

${ajuda} ${contato}

Até já,
Equipe ${SITE.name}

${porque} Não quer receber avisos como este? Cancelar e-mails: ${sair}
${excluir}`;
  const item = ([t, d]: string[]) => `<li style="margin-bottom:6px"><strong>${t}</strong> ${d}</li>`;
  const html = `<div style="display:none;max-height:0;overflow:hidden">${previa}</div><p>Olá, ${escapar(nome)}!</p><p>${abertura}</p><p><strong>Como entrar</strong></p><ul>${[comSenha, semSenha].map(item).join("")}</ul><p><a href="${entrar}" style="display:inline-block;background:#c2352b;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">Entrar na minha conta</a></p><p><strong>O que tem para fazer agora</strong></p><ul>${FAZER.map(([t, d]) => item([`${t}:`, d])).join("")}</ul><p>${ajuda} <a href="${contato}">${contato}</a></p><p>Até já,<br>Equipe ${SITE.name}</p><p style="color:#555;font-size:13px">${porque} Não quer receber avisos como este? <a href="${sair}">Cancelar e-mails</a>.<br>${excluir}</p>`;
  return { assunto, text, html };
}

/** Link de descadastro do e-mail (o mesmo formato dos links antigos, que /unsubscribe já entende). */
async function linkSair(email: string) {
  await exec("INSERT IGNORE INTO email_unsubscribe_tokens (id, token, email) VALUES (?, ?, ?)", [uuidv7(), randomBytes(24).toString("base64url"), email]);
  const [t] = await query<{ token: string }>("SELECT token FROM email_unsubscribe_tokens WHERE email = ?", [email]);
  return `${SITE.url}/unsubscribe?token=${t.token}`;
}

async function enviar(email: string, nome: string, sair: string) {
  const { assunto, text, html } = textoAviso(nome, sair);
  return sendMail({ to: email, subject: assunto, text, html, headers: { "List-Unsubscribe": `<${sair}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } });
}

/** Uma cópia para conferir como chega. Não conta como aviso enviado; o link de descadastro é só de exemplo. */
export async function enviarTeste(para: string): Promise<{ ok: boolean; erro?: string }> {
  const r = await enviar(para, "Teste", `${SITE.url}/unsubscribe?token=exemplo-de-teste`);
  await registrarEmail(null, para, "teste", r.ok ? "enviado" : "falhou", r.erro);
  return r;
}

export type LoteAviso = { enviados: number; falhas: number; motivo?: string };

/** Tarefa do cron: até 20 pessoas. Pausa sozinha nas falhas seguidas e desliga quando não falta ninguém. */
export async function enviarLoteAviso(): Promise<LoteAviso> {
  const nada = (motivo: string) => ({ enviados: 0, falhas: 0, motivo });
  if (!(await lerAviso()).ligado) return nada("desligado");
  if (!mailConfigured()) return nada("SMTP não configurado");
  if ((await lerAbertura()) !== "todos") return nada('o login não está em "Todos"');
  const fila = await query<{ id: string; email: string; nome: string }>(
    `SELECT u.id, u.email, COALESCE(NULLIF(TRIM(p.display_name), ''), p.username, 'Otaku') AS nome
       FROM users u LEFT JOIN profiles p ON p.id = u.id
      WHERE ${PODE_RECEBER} AND NOT ${JA_RECEBEU} AND ${TENTATIVAS} < ${MAX_TENTATIVAS}
      ORDER BY ${TENTATIVAS}, u.created_at, u.id LIMIT ${LOTE}`,
  );
  if (!fila.length) {
    await gravarAviso(false);
    return nada("todos já receberam");
  }
  let enviados = 0;
  let falhas = 0;
  let seguidas = 0;
  for (const d of fila) {
    const r = await enviar(d.email, d.nome, await linkSair(d.email));
    await registrarEmail(d.id, d.email, TIPO, r.ok ? "enviado" : "falhou", r.erro);
    if (r.ok) {
      enviados++;
      seguidas = 0;
    } else {
      falhas++;
      if (++seguidas >= FALHAS_PARA_PAUSAR) {
        await gravarAviso(false, `Pausado após ${FALHAS_PARA_PAUSAR} falhas seguidas: ${r.erro ?? "erro no envio"}`);
        break;
      }
    }
  }
  return { enviados, falhas };
}
