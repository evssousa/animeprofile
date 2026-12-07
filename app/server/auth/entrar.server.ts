// Login de uma conta do banco (e-mail ou @usuário + senha). Respostas genéricas: não revela quem tem conta.
import { query } from "../db.server";
import { clientIp } from "../http.server";
import { lerAbertura, podeEntrar } from "./abertura.server";
import { conferirSenha, hashFalso, limiteLogin, regravarSeBcrypt, registrarTentativa } from "./senha.server";
import { criarSessao } from "./sessao.server";
import { pedirLinkSenha, temGoogle } from "./link-senha.server";

export type ErroEntrar = "credenciais" | "bloqueado" | "fora_da_lista" | "suspenso" | "fechado" | "senha_enviada" | "senha_limite" | "senha_falhou";
export type ResultadoEntrar = { ok: true; cookies: string[]; precisaAceite: boolean; exclusaoPendente: boolean } | { ok: false; erro: ErroEntrar; ate?: string; google?: boolean };

type Conta = { id: string; email: string | null; password_hash: string | null; status: string; suspended_until: string | null; released_at: string | null; terms_version: string | null; deletion_requested_at: string | null };

export async function entrarUsuario(request: Request, identificador: string, senha: string): Promise<ResultadoEntrar> {
  const ip = clientIp(request) || "local";
  const ident = identificador.trim().replace(/^@/, "").toLowerCase().slice(0, 255);
  if (!ident) return { ok: false, erro: "credenciais" };
  if (await limiteLogin(ip, ident)) return { ok: false, erro: "bloqueado" };

  const [conta] = await query<Conta>(
    `SELECT u.id, u.email, u.password_hash, u.status, u.suspended_until, u.released_at, u.terms_version, u.deletion_requested_at
       FROM users u LEFT JOIN profiles p ON p.id = u.id
      WHERE u.email = ? OR p.username = ? LIMIT 1`,
    [ident, ident],
  );
  // Conta sem senha (criada com o Google ou importada do site antigo): em vez de "senha incorreta", manda o link para criar a senha.
  // O e-mail só sai para o endereço cadastrado na conta, nunca para o que foi digitado; vale o limite de 3 por conta e 10 por IP por hora.
  if (conta && !conta.password_hash && conta.email) {
    if (!podeEntrar(conta, await lerAbertura()).ok) return { ok: false, erro: "credenciais" };
    const r = await pedirLinkSenha(ip, conta.email.toLowerCase());
    return { ok: false, erro: r === "enviado" ? "senha_enviada" : r === "limite" ? "senha_limite" : r === "falhou" ? "senha_falhou" : "credenciais", google: await temGoogle(conta.id) };
  }
  if (!senha) return { ok: false, erro: "credenciais" };
  // Sempre gasta o tempo de conferir uma senha, exista a conta ou não.
  const certa = await conferirSenha(conta?.password_hash ?? hashFalso(), senha);
  if (!conta || !conta.password_hash || !certa) {
    await registrarTentativa(ip, ident, false, !conta || certa === false ? (conta && !conta.password_hash ? "sem_senha" : "credenciais") : "credenciais", conta?.id ?? null);
    return { ok: false, erro: "credenciais" };
  }
  const modo = await lerAbertura();
  const pode = podeEntrar(conta, modo);
  if (!pode.ok) {
    await registrarTentativa(ip, ident, false, pode.motivo, conta.id);
    return { ok: false, erro: pode.motivo, ate: pode.motivo === "suspenso" ? (conta.suspended_until ?? undefined) : undefined };
  }
  await regravarSeBcrypt(conta.id, conta.password_hash, senha);
  const { cookies } = await criarSessao(conta.id, request);
  await registrarTentativa(ip, ident, true, null, conta.id);
  return { ok: true, cookies, precisaAceite: !conta.terms_version, exclusaoPendente: !!conta.deletion_requested_at };
}
