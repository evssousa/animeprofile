// Cadastro de contas novas: o pedido fica em signup_requests e a conta só nasce ao confirmar o e-mail (docs/plano-cadastro.md).
// A tela sempre responde "confira seu e-mail": não revela quem já tem conta.
import { createHash, randomBytes } from "node:crypto";
import { dominioBloqueado, dominioDe, emailCanonico, validarCadastro, type ErrosCadastro } from "~/lib/cadastro";
import { pecaDe } from "~/lib/divulgacao/catalogo";
import { TERMOS_VERSAO } from "~/lib/legal";
import { safeRedirect } from "~/lib/safe-redirect";
import { SITE } from "~/lib/site";
import { chaveUsername, sugerirUsername } from "~/lib/username";
import { isAdmin, temCookieAdmin } from "../admin/auth.server";
import { exec, query, tx, uuidv7 } from "../db.server";
import { contarPedido } from "../divulgacao/resultados.server";
import { lerConfig } from "../economia/config.server";
import { clientIp } from "../http.server";
import { lerSistemas } from "../sistemas/sistemas.server";
import { lerAbertura } from "./abertura.server";
import { avisarTeto, conferirCarimbo, tetoAtingido, temMx } from "./anti-robo.server";
import { enviarConfirmacaoCadastro, enviarJaTemConta, mascarar, registrarEmail } from "./emails.server";
import { hash16, hashPassword, registrarTentativa } from "./senha.server";
import { criarSessao } from "./sessao.server";
import { conferirTurnstile, turnstileChaves } from "./turnstile.server";

const VALIDADE_MS = 24 * 3600_000;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

/** "todos" = aberto ao público; "previa" = só o admin testando; null = fechado. */
export async function cadastroAberto(request: Request): Promise<"todos" | "previa" | null> {
  const [abertura, sistemas] = await Promise.all([lerAbertura(), lerSistemas()]);
  if (abertura === "fechado") return null;
  const s = sistemas.cadastro;
  if (s.todos && abertura === "todos") return "todos";
  return (s.admin || s.todos) && temCookieAdmin(request) && (await isAdmin(request)) ? "previa" : null;
}

/** O @ está livre? (para visitante; quem já tem conta usa conferirUsername do perfil.) */
export async function usernameOcupado(username: string, conn?: Parameters<typeof query>[2]): Promise<boolean> {
  const r = await query("SELECT id FROM profiles WHERE username = ? LIMIT 1", [username], conn);
  return r.length > 0;
}

export async function sugerirLivre(username: string, conn?: Parameters<typeof query>[2]): Promise<string> {
  const base = chaveUsername(username).replace(/[^a-z0-9_.]/g, "").slice(0, 14);
  const usados = await query<{ username: string }>("SELECT username FROM profiles WHERE username LIKE ?", [`${base.replaceAll("_", "\\_")}%`], conn);
  return sugerirUsername(username, new Set(usados.map((u) => chaveUsername(u.username))));
}

export type PedidoCadastro = {
  email: string;
  username: string;
  senha: string;
  idade: boolean;
  marketing: boolean;
  isca: string;
  carimbo: string;
  turnstile: string;
  ref: string;
  redirect: string;
  /** Código da peça de divulgação por onde a pessoa chegou (só os do catálogo são guardados). */
  campanha?: string;
};

export type ResultadoPedido =
  | { estado: "enviado" | "fechado" | "robo" | "limite" | "teto" | "erro_email" }
  | { estado: "campos"; erros: ErrosCadastro; sugestao?: string };

async function contar(motivos: string[], coluna: "ip_hash" | "ident_hash", valor: string, horas: number): Promise<number> {
  const [r] = await query<{ n: number }>(
    `SELECT COUNT(*) AS n FROM login_attempts WHERE ${coluna} = ? AND motivo IN (${motivos.map(() => "?").join(",")}) AND created_at > UTC_TIMESTAMP(3) - INTERVAL ${horas} HOUR`,
    [valor, ...motivos],
  );
  return Number(r?.n ?? 0);
}

const PEDIDOS = ["cadastro", "cadastro_ja_existe"];

/** Limites por rede e por endereço. As linhas entram com ok = 1 para não mexer no limite do login. */
async function passouDoLimite(ip: string, canon: string): Promise<boolean> {
  const cfg = await lerConfig();
  const [hora, dia, email] = await Promise.all([
    contar(PEDIDOS, "ip_hash", hash16(ip), 1),
    contar(PEDIDOS, "ip_hash", hash16(ip), 24),
    contar(PEDIDOS, "ident_hash", hash16(canon), 1),
  ]);
  return hora >= cfg["cadastro.ip_hora"] || dia >= cfg["cadastro.ip_dia"] || email >= cfg["cadastro.email_hora"];
}

async function enviarLink(id: string, email: string, username: string, token: string): Promise<boolean> {
  const r = await enviarConfirmacaoCadastro(email, username, `${SITE.url}/confirmar-conta?t=${token}`);
  if (r) await exec("UPDATE signup_requests SET sent_at = UTC_TIMESTAMP(3) WHERE id = ?", [id]);
  return r;
}

export async function pedirCadastro(request: Request, p: PedidoCadastro): Promise<ResultadoPedido> {
  const ip = clientIp(request) || "local";
  const emailBruto = p.email.trim().toLowerCase().slice(0, 255);
  // Robô: campo-isca preenchido, formulário sem carimbo nosso ou enviado rápido demais. Sucesso falso, sem gravar pedido.
  const tempo = conferirCarimbo(p.carimbo);
  if (p.isca || tempo === "falso" || tempo === "rapido") {
    await registrarTentativa(ip, emailBruto, true, "cadastro_robo");
    return { estado: "enviado" };
  }
  if (!(await cadastroAberto(request))) return { estado: "fechado" };
  // Carimbo velho: a tela ficou aberta demais; a página recarrega o carimbo e a pessoa envia de novo.
  if (tempo === "velho") return { estado: "robo" };

  if (turnstileChaves()) {
    const t = await conferirTurnstile(p.turnstile, ip);
    if (t === "recusado") return { estado: "robo" };
    if (t === "fora") await registrarTentativa(ip, emailBruto, true, "turnstile_fora");
  }

  const v = validarCadastro({ email: p.email, username: p.username, senha: p.senha, idade: p.idade, marketing: p.marketing });
  if (!v.ok) return { estado: "campos", erros: v.erros };
  const { email, username, senha, marketing } = v.dados;
  const canon = emailCanonico(email);

  if (await passouDoLimite(ip, canon)) return { estado: "limite" };
  const teto = await tetoAtingido(await lerConfig());
  if (teto) {
    await avisarTeto(teto).catch((e) => console.error("[cadastro] aviso do teto:", (e as Error).message));
    return { estado: "teto" };
  }

  const dominio = dominioDe(email);
  const bloqueados = await query<{ domain: string }>("SELECT domain FROM blocked_email_domains");
  if (dominioBloqueado(dominio, new Set(bloqueados.map((b) => b.domain.toLowerCase())))) {
    return { estado: "campos", erros: { email: "Esse provedor de e-mail não é aceito (e-mail temporário). Use um e-mail permanente, como Gmail ou Outlook." } };
  }
  if (!(await temMx(dominio))) return { estado: "campos", erros: { email: "Esse domínio de e-mail não recebe mensagens. Confira o endereço." } };

  if (await usernameOcupado(username)) return { estado: "campos", erros: { username: "Esse @ já está em uso." }, sugestao: await sugerirLivre(username) };

  // O hash é calculado nos dois caminhos: o tempo de resposta não revela se o e-mail já tem conta.
  const passwordHash = await hashPassword(senha);
  const [existe] = await query<{ email: string }>("SELECT email FROM users WHERE email = ? OR email_canon = ? LIMIT 1", [email, canon]);
  if (existe) {
    const jaAvisou = (await contar(["cadastro_ja_existe"], "ident_hash", hash16(canon), 1)) > 0;
    await registrarTentativa(ip, canon, true, "cadastro_ja_existe");
    if (!jaAvisou) await enviarJaTemConta(existe.email);
    return { estado: "enviado" };
  }

  const id = uuidv7();
  const token = randomBytes(32).toString("base64url");
  const ref = p.ref.trim().toUpperCase();
  const redirect = p.redirect ? safeRedirect(p.redirect, "") : "";
  const campanha = pecaDe(p.campanha)?.codigo ?? null;
  await exec(
    `INSERT INTO signup_requests (id, token_hash, email, email_canon, username, password_hash, marketing, ref_code, redirect, ip_hash, terms_version, campaign, expires_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?, UTC_TIMESTAMP(3) + INTERVAL 24 HOUR)`,
    [id, sha(token), email, canon, username, passwordHash, marketing ? 1 : 0, /^[A-Z0-9]{4,12}$/.test(ref) ? ref : null, redirect.slice(0, 200) || null, hash16(ip), TERMOS_VERSAO, campanha],
  );
  if (campanha) await contarPedido(campanha);
  await registrarTentativa(ip, canon, true, "cadastro");
  return (await enviarLink(id, email, username, token)) ? { estado: "enviado" } : { estado: "erro_email" };
}

export async function reenviarCadastro(request: Request, emailBruto: string): Promise<ResultadoPedido> {
  const ip = clientIp(request) || "local";
  const canon = emailCanonico(emailBruto.slice(0, 255));
  if (!(await cadastroAberto(request))) return { estado: "fechado" };
  if (await passouDoLimite(ip, canon)) return { estado: "limite" };
  await registrarTentativa(ip, canon, true, "cadastro");
  const [p] = await query<{ id: string; email: string; username: string }>(
    "SELECT id, email, username FROM signup_requests WHERE email_canon = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP(3) ORDER BY created_at DESC LIMIT 1",
    [canon],
  );
  if (!p) return { estado: "enviado" }; // nada sai, mas a resposta é a mesma
  const token = randomBytes(32).toString("base64url");
  await exec("UPDATE signup_requests SET token_hash = ?, expires_at = UTC_TIMESTAMP(3) + INTERVAL 24 HOUR WHERE id = ?", [sha(token), p.id]);
  return (await enviarLink(p.id, p.email, p.username, token)) ? { estado: "enviado" } : { estado: "erro_email" };
}

export type EstadoLink =
  | { estado: "ok"; username: string; email: string }
  | { estado: "invalido" | "vencido" | "usado" | "fechado" };

type Pedido = {
  id: string; email: string; email_canon: string; username: string; password_hash: string; marketing: number;
  ref_code: string | null; redirect: string | null; ip_hash: string; terms_version: string; campaign: string | null; used_at: string | null; expires_at: string;
};

const lerPedido = async (token: string, conn?: Parameters<typeof query>[2]) =>
  (await query<Pedido>("SELECT * FROM signup_requests WHERE token_hash = ?", [sha(token)], conn))[0];

const vencido = (p: Pedido) => Date.parse(`${p.expires_at.replace(" ", "T")}Z`) <= Date.now();

/** Só lê: leitores de e-mail que abrem links não gastam o link. */
export async function estadoPedido(token: string): Promise<EstadoLink> {
  const p = token ? await lerPedido(token) : undefined;
  if (!p) return { estado: "invalido" };
  if (p.used_at) return { estado: "usado" };
  if (vencido(p)) return { estado: "vencido" };
  if ((await lerAbertura()) === "fechado") return { estado: "fechado" };
  return { estado: "ok", username: p.username, email: mascarar(p.email) };
}

export type ResultadoConfirmar =
  | { estado: "ok"; cookies: string[]; trocouUsername: boolean; redirect: string | null }
  | { estado: "invalido" | "vencido" | "usado" | "fechado" | "ja_existe" };

export async function confirmarPedido(request: Request, token: string): Promise<ResultadoConfirmar> {
  const antes = await estadoPedido(token);
  if (antes.estado !== "ok") return { estado: antes.estado };

  const criada = await tx(async (conn) => {
    // Só o primeiro clique vence.
    const { affected } = await exec("UPDATE signup_requests SET used_at = UTC_TIMESTAMP(3) WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP(3)", [sha(token)], conn);
    if (!affected) return { estado: "usado" as const };
    const p = (await lerPedido(token, conn))!;
    const existe = await query("SELECT id FROM users WHERE email = ? OR email_canon = ? LIMIT 1", [p.email, p.email_canon], conn);
    if (existe.length) return { estado: "ja_existe" as const };

    const id = uuidv7();
    await exec(
      `INSERT INTO users (id, email, email_canon, email_confirmed_at, password_hash, status, terms_version, terms_accepted_at, origin, signup_ip_hash, released_at, signup_campaign)
       VALUES (?,?,?, UTC_TIMESTAMP(3), ?, 'ativo', ?, UTC_TIMESTAMP(3), 'novo', ?, UTC_TIMESTAMP(3), ?)`,
      [id, p.email, p.email_canon, p.password_hash, p.terms_version, p.ip_hash, p.campaign], conn,
    );
    let username = p.username;
    for (let i = 0; ; i++) {
      try {
        await exec(
          `INSERT INTO profiles (id, username, display_name, marketing_opt_in, tos_accepted_version, tos_accepted_at, privacy_accepted_version, privacy_accepted_at)
           VALUES (?,?,?,?,?, UTC_TIMESTAMP(3), ?, UTC_TIMESTAMP(3))`,
          [id, username, username, p.marketing ? 1 : 0, p.terms_version, p.terms_version], conn,
        );
        break;
      } catch (e) {
        if ((e as { code?: string }).code !== "ER_DUP_ENTRY" || i >= 4) throw e;
        username = await sugerirLivre(p.username, conn);
      }
    }
    await exec("INSERT IGNORE INTO wallets (user_id) VALUES (?)", [id], conn);
    const consentimentos = ["termos", "privacidade", "idade_minima", ...(p.marketing ? ["marketing_email"] : [])];
    for (const purpose of consentimentos) {
      await exec("INSERT INTO user_consents (id, user_id, purpose, granted, version) VALUES (?, ?, ?, 1, ?)", [uuidv7(), id, purpose, p.terms_version], conn);
    }
    if (p.ref_code) {
      // Indicação guardada como pendente, sem prêmio (o prêmio vem com o sistema Indicações).
      await exec(
        `INSERT IGNORE INTO referrals (referred_user_id, referrer_user_id, code_used, status)
         SELECT ?, r.user_id, r.code, 'pending' FROM referral_codes r JOIN users u ON u.id = r.user_id AND u.status = 'ativo' WHERE r.code = ?`,
        [id, p.ref_code], conn,
      );
    }
    await exec("UPDATE signup_requests SET user_id = ? WHERE id = ?", [id, p.id], conn);
    return { estado: "ok" as const, id, ident: p.email_canon, trocouUsername: username !== p.username, redirect: p.redirect };
  });

  if (criada.estado !== "ok") return { estado: criada.estado };
  const { cookies } = await criarSessao(criada.id, request);
  await registrarTentativa(clientIp(request) || "local", criada.ident, true, "cadastro_ok", criada.id);
  return { estado: "ok", cookies, trocouUsername: criada.trocouUsername, redirect: criada.redirect };
}

/** Pedido ainda não confirmado desse e-mail cuja senha bate (o login avisa que falta confirmar). */
export async function pedidoPendente(email: string): Promise<{ password_hash: string; email: string } | undefined> {
  const [p] = await query<{ password_hash: string; email: string }>(
    "SELECT password_hash, email FROM signup_requests WHERE email = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP(3) ORDER BY created_at DESC LIMIT 1",
    [email],
  );
  return p;
}
