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

// Só conta importada do site antigo (conta criada aqui não "voltou"): ativa, com e-mail confirmado ou do Google, sem pedido de exclusão e sem descadastro.
const PODE_RECEBER = `u.origin = 'supabase' AND u.status = 'ativo' AND u.deletion_requested_at IS NULL AND u.email NOT LIKE '%@invalid.local'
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

const FAZER: [nome: string, desc: string, novo?: boolean][] = [
  ["Check-in diário", "AP Coins todo dia, com prêmio que cresce até o dia 30."],
  ["Figurinhas", "abra pacotes e complete álbuns de anime."],
  ["Missões", "tarefas diárias e semanais que pagam AP Coins e XP."],
  ["Loja", "molduras, cores de nome e emblemas para o seu perfil."],
  ["Quarto Otaku", "decore seu canto, monte seu boneco, siga a galera e interaja com os quartos deles.", true],
];

// HTML do e-mail (docs/plano-email-reabertura-design.md): tabelas e estilo na própria tag, para Gmail e Outlook.
const C = { brand: "#c2352b", brandEscuro: "#a32b22", night: "#111111", glow: "#ff9a90", ink: "#1a1314", suave: "#5f5354", linha: "#e5dede", fundo: "#f3f0f0", papel: "#fcfafa", brandClaro: "#fbedec" };
const FONTE = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const tabela = (linhas: string, attrs = "") => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${attrs}>${linhas}</table>`;
const bloco = (conteudo: string, estilo: string, cor = "#ffffff") => `<tr><td bgcolor="${cor}" style="background:${cor};${FONTE};${estilo}">${conteudo}</td></tr>`;
const titulo = (texto: string, cor: string, margem: string) => `<div style="font-size:20px;line-height:26px;font-weight:800;color:${cor};margin:${margem}">${texto}</div>`;

const cartao = (pergunta: string, resposta: string) =>
  tabela(
    `<tr><td bgcolor="${C.papel}" style="background:${C.papel};border:1px solid ${C.linha};border-left:4px solid ${C.brand};border-radius:12px;padding:16px 18px;${FONTE}"><div style="font-size:16px;line-height:22px;font-weight:700;color:${C.ink};margin:0 0 4px">${pergunta}</div><div style="font-size:15px;line-height:24px;color:${C.suave}">${resposta}</div></td></tr>`,
    ' style="margin-top:12px"',
  );

const itemFazer = ([nome, desc, novo]: (typeof FAZER)[number], i: number) => {
  const borda = i ? "border-top:1px solid #2a2a2a;" : "";
  const selo = novo ? ` <span style="background:${C.brand};color:#ffffff;font-size:11px;line-height:16px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:2px 7px;border-radius:999px;margin-left:6px;vertical-align:2px">novo</span>` : "";
  return `<tr><td width="20" valign="top" style="${borda}padding:21px 0 0"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="8" height="8" bgcolor="${C.brand}" style="background:${C.brand};font-size:0;line-height:0">&nbsp;</td></tr></table></td><td style="${borda}padding:14px 0;${FONTE}"><span style="font-size:16px;line-height:22px;font-weight:700;color:#ffffff">${nome}</span>${selo}<span style="display:block;font-size:14px;line-height:22px;color:#bdb5b6">${desc}</span></td></tr>`;
};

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
${FAZER.map(([t, d, novo]) => `- ${t}${novo ? " (novo)" : ""}: ${d}`).join("\n")}

${ajuda} ${contato}

Até já,
Equipe ${SITE.name}

${porque} Não quer receber avisos como este? Cancelar e-mails: ${sair}
${excluir}`;
  const chip = "Esqueceu sua senha? Criar ou redefinir";
  const resposta = semSenha[1].replace(chip, `<span style="background:${C.brandClaro};color:${C.brandEscuro};font-weight:700;padding:1px 0;border-radius:4px">${chip}</span>`);
  const topo = `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="40"><img src="${SITE.url}/logo-192.png" width="40" height="40" alt="" style="display:block;border:0;border-radius:10px"></td><td valign="middle" style="padding-left:12px;${FONTE};font-size:18px;font-weight:700;color:#ffffff">Anime <span style="color:${C.glow}">Profile</span></td></tr></table><div style="margin-top:24px;font-size:15px;line-height:22px;font-weight:700;color:${C.glow}">Olá, ${escapar(nome)}!</div><h1 style="margin:8px 0 0;font-size:28px;line-height:34px;font-weight:800;letter-spacing:-0.5px;color:#ffffff">${assunto}</h1><div style="margin-top:14px;font-size:16px;line-height:26px;color:#d6cfd0">${abertura}</div>`;
  const botao = tabela(
    `<tr><td align="center" bgcolor="${C.brand}" style="background:${C.brand};background-image:linear-gradient(135deg,${C.brand},${C.brandEscuro});border-radius:12px"><a href="${entrar}" style="display:block;padding:16px 24px;${FONTE};font-size:17px;line-height:22px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px">Entrar na minha conta</a></td></tr>`,
  );
  const painel = tabela(
    `<tr><td bgcolor="${C.night}" style="background:${C.night};border-radius:14px;padding:24px 20px 8px;${FONTE}">${titulo("O que tem para fazer agora", "#ffffff", "0 0 8px")}${tabela(FAZER.map(itemFazer).join(""))}</td></tr>`,
  );
  const cartoes = titulo("Como entrar", C.ink, "0 0 4px") + cartao(comSenha[0], comSenha[1]) + cartao(semSenha[0], resposta);
  const despedida = `<div style="font-size:15px;line-height:24px;color:${C.suave}">${ajuda} <a href="${contato}" style="color:${C.brand};font-weight:700;text-decoration:underline">${contato.replace(/^https?:\/\//, "")}</a></div><div style="margin-top:20px;font-size:15px;line-height:24px;color:${C.ink}">Até já,<br><strong>Equipe ${SITE.name}</strong></div>`;
  const rodape = `<div style="font-size:12px;line-height:18px;color:#6e6263">${porque} Não quer receber avisos como este? <a href="${sair}" style="color:${C.suave};text-decoration:underline">Cancelar e-mails</a><br>${excluir}</div><div style="margin-top:8px;font-size:12px;font-weight:700"><a href="${SITE.url}" style="color:#8a7d7e;text-decoration:none">${SITE.url.replace(/^https?:\/\//, "")}</a></div>`;
  const corpo = tabela(
    bloco(topo, "border-radius:16px 16px 0 0;padding:28px 24px 32px", C.night) +
      `<tr><td height="4" bgcolor="${C.brand}" style="background:${C.brand};height:4px;font-size:0;line-height:0">&nbsp;</td></tr>` +
      bloco(cartoes, "padding:32px 24px 8px") +
      bloco(botao, "padding:20px 24px 32px") +
      bloco(painel, "padding:0 24px 32px") +
      bloco(despedida, "border-radius:0 0 16px 16px;padding:0 24px 32px") +
      `<tr><td align="center" style="${FONTE};padding:20px 24px 8px">${rodape}</td></tr>`,
    ' style="max-width:600px"',
  );
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${assunto}</title></head><body style="margin:0;padding:0;background:${C.fundo}"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${previa}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>${tabela(`<tr><td align="center" bgcolor="${C.fundo}" style="background:${C.fundo};padding:24px 12px"><!--[if mso]><table width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->${corpo}<!--[if mso]></td></tr></table><![endif]--></td></tr>`)}</body></html>`;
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
