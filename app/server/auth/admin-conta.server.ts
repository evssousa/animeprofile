// A conta do administrador (a do ADMIN_EMAIL) também entra pela senha que ela tem no banco (a criada por "Esqueceu sua senha?").
// Só vale para o e-mail do ADMIN_EMAIL, só se a conta tiver o papel admin e só com a senha certa; usa os mesmos limites do login.
import { abrirSessaoAdmin, adminConfig } from "../admin/auth.server";
import { query } from "../db.server";
import { clientIp } from "../http.server";
import { conferirSenha, hashFalso, limiteLogin, registrarTentativa } from "./senha.server";

export async function loginAdminPelaConta(request: Request, identificador: string, senha: string): Promise<{ ok: true; cookies: string[] } | { ok: false }> {
  const cfg = adminConfig();
  const quem = identificador.trim().toLowerCase();
  if (!cfg.ready || !senha || quem !== cfg.email) return { ok: false };
  const ip = clientIp(request) || "local";
  if (await limiteLogin(ip, quem)) return { ok: false };
  const [conta] = await query<{ id: string; password_hash: string | null; admin: number }>(
    "SELECT u.id, u.password_hash, EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id AND r.role = 'admin') AS admin FROM users u WHERE u.email = ?",
    [quem],
  );
  const certa = await conferirSenha(conta?.password_hash ?? hashFalso(), senha); // gasta o mesmo tempo com ou sem conta
  if (!conta || !conta.password_hash || !certa || !Number(conta.admin)) {
    await registrarTentativa(ip, quem, false, "credenciais", conta?.id ?? null);
    return { ok: false };
  }
  await registrarTentativa(ip, quem, true, null, conta.id);
  return { ok: true, cookies: await abrirSessaoAdmin() };
}
