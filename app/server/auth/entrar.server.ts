// Login de uma conta do banco (e-mail ou @usuário + senha). Respostas genéricas: não revela quem tem conta.
import { query } from "../db.server";
import { clientIp } from "../http.server";
import { lerAbertura, podeEntrar } from "./abertura.server";
import { pedidoPendente } from "./cadastro.server";
import { mascarar } from "./emails.server";
import { conferirSenha, hashFalso, limiteLogin, regravarSeBcrypt, registrarTentativa } from "./senha.server";
import { criarSessao } from "./sessao.server";

export type ErroEntrar = "credenciais" | "bloqueado" | "fora_da_lista" | "suspenso" | "fechado" | "nao_confirmado";
export type ResultadoEntrar = { ok: true; cookies: string[]; precisaAceite: boolean; exclusaoPendente: boolean } | { ok: false; erro: ErroEntrar; ate?: string; emailMascarado?: string };

type Conta = { id: string; password_hash: string | null; status: string; suspended_until: string | null; released_at: string | null; terms_version: string | null; deletion_requested_at: string | null };

export async function entrarUsuario(request: Request, identificador: string, senha: string): Promise<ResultadoEntrar> {
  const ip = clientIp(request) || "local";
  const ident = identificador.trim().replace(/^@/, "").toLowerCase().slice(0, 255);
  if (!ident || !senha) return { ok: false, erro: "credenciais" };
  if (await limiteLogin(ip, ident)) return { ok: false, erro: "bloqueado" };

  const [conta] = await query<Conta>(
    `SELECT u.id, u.password_hash, u.status, u.suspended_until, u.released_at, u.terms_version, u.deletion_requested_at
       FROM users u LEFT JOIN profiles p ON p.id = u.id
      WHERE u.email = ? OR p.username = ? LIMIT 1`,
    [ident, ident],
  );
  // Sem conta: pode ser um cadastro que ainda não confirmou o e-mail.
  const pendente = conta ? undefined : await pedidoPendente(ident);
  // Sempre gasta o tempo de conferir uma senha, exista a conta ou não.
  const certa = await conferirSenha(conta?.password_hash ?? pendente?.password_hash ?? hashFalso(), senha);
  if (pendente && certa) {
    await registrarTentativa(ip, ident, false, "nao_confirmado");
    return { ok: false, erro: "nao_confirmado", emailMascarado: mascarar(pendente.email) };
  }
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
