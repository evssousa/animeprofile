// Etapa Contas (docs/plano-contas-fase2.md, "Etapa 1" e 2.3): auth.users → users, identidades do Google, papéis e o
// histórico de bonificações. A senha só entra se for bcrypt; nunca é trocada depois que a pessoa entrou no site novo.
import { query } from "~/server/db.server";
import { contagemVazia, type Ctx } from "../contexto";
import { converter, copiarTabela, gravar, idsUsuarios, somar } from "../copiar.server";
import { idCurto, mascararEmail } from "../mascara";
import { linhas } from "../pacote.server";

const BCRYPT = /^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAPEIS = new Set(["admin", "moderator", "author"]);

type UsuarioAntigo = {
  id: string;
  email: string | null;
  encrypted_password: string | null;
  email_confirmed_at: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  banned_until: string | null;
  deleted_at: string | null;
  is_anonymous: boolean | null;
};

const dt = (v: string | null) => converter(v, "timestamptz") as string | null;

export async function etapaContas(ctx: Ctx) {
  const usuarios: UsuarioAntigo[] = [];
  for await (const u of linhas("auth.users")) usuarios.push(u as UsuarioAntigo);
  const google = new Set<string>();
  const identidades: Record<string, unknown>[] = [];
  for await (const i of linhas("auth.identities")) {
    identidades.push(i);
    if (i.provider === "google") google.add(String(i.user_id));
  }

  const cont = contagemVazia();
  cont.origem = usuarios.length;
  await ctx.progresso(0, usuarios.length, "Lendo auth.users");

  // E-mails repetidos (depois de minúsculo) e e-mails que já existem no site novo com outro id.
  const porEmail = new Map<string, string[]>();
  for (const u of usuarios) {
    const e = (u.email ?? "").trim().toLowerCase();
    if (e) porEmail.set(e, [...(porEmail.get(e) ?? []), u.id]);
  }
  const existentes = new Map(
    (await query<{ id: string; email: string }>("SELECT id, email FROM users", [], ctx.conn)).map((r) => [r.email, r.id]),
  );

  const registros: Record<string, unknown>[] = [];
  const extras = { com_senha: 0, so_google: 0, senha_e_google: 0, sem_forma_de_entrar: 0, nao_confirmados: 0, suspensos: 0 };
  const agora = Date.now();
  for (const u of usuarios) {
    const email = (u.email ?? "").trim().toLowerCase();
    if (u.is_anonymous || u.deleted_at || !EMAIL.test(email)) {
      cont.pular++;
      await ctx.log("info", `conta ${idCurto(u.id)} pulada (${u.is_anonymous ? "anônima" : u.deleted_at ? "apagada" : "e-mail inválido"})`, u.id);
      continue;
    }
    const mesmos = porEmail.get(email)!;
    if (mesmos.length > 1) {
      cont.conflitos++;
      const r = await ctx.conflito({ tipo: "email_duplicado", origemId: u.id, bloqueia: true, detalhe: { email: mascararEmail(email), contas: mesmos.length, criada: u.created_at, ultimo_acesso: u.last_sign_in_at } });
      if (r.resolucao !== "manter") {
        cont.pular++;
        continue;
      }
    }
    const outro = existentes.get(email);
    if (outro && outro !== u.id) {
      cont.conflitos++;
      await ctx.conflito({ tipo: "email_ja_existe", origemId: u.id, bloqueia: true, detalhe: { email: mascararEmail(email) } });
      cont.pular++;
      continue;
    }

    const senha = u.encrypted_password && BCRYPT.test(u.encrypted_password) ? u.encrypted_password : null;
    const temGoogle = google.has(u.id);
    if (senha && temGoogle) extras.senha_e_google++;
    else if (senha) extras.com_senha++;
    else if (temGoogle) extras.so_google++;
    else {
      extras.sem_forma_de_entrar++;
      cont.conflitos++;
      await ctx.conflito({ tipo: "sem_forma_de_entrar", origemId: u.id, bloqueia: false, detalhe: { email: mascararEmail(email) } });
    }
    if (!u.email_confirmed_at) extras.nao_confirmados++;
    const banido = u.banned_until && new Date(u.banned_until).getTime() > agora;
    if (banido) {
      extras.suspensos++;
      cont.conflitos++;
      await ctx.conflito({ tipo: "banido", origemId: u.id, bloqueia: false, detalhe: { email: mascararEmail(email), ate: u.banned_until } });
    }
    registros.push({
      id: u.id,
      email,
      email_confirmed_at: dt(u.email_confirmed_at),
      password_hash: senha,
      status: banido ? "suspenso" : "ativo",
      suspended_until: banido ? dt(u.banned_until) : null,
      origin: "supabase",
      old_last_sign_in_at: dt(u.last_sign_in_at),
      created_at: dt(u.created_at),
    });
  }

  await ctx.progresso(0, registros.length, "Gravando users");
  // A senha nunca é trocada depois que a pessoa entrou no site novo (Parte B).
  const g = await gravar(ctx, "users", registros, ["id"], {
    password_hash: "IF(edited_at IS NULL AND last_login_at IS NULL, VALUES(password_hash), password_hash)",
  });
  cont.criar = g.criar;
  cont.atualizar = g.atualizar;
  somar(ctx, "users", cont);
  Object.assign(ctx.extras, extras);
  const ids = await idsUsuarios(ctx.conn, true);

  await ctx.progresso(registros.length, registros.length, "Gravando identidades do Google");
  const ci = contagemVazia();
  const regIdent: Record<string, unknown>[] = [];
  for (const i of identidades) {
    if (i.provider !== "google") continue;
    ci.origem++;
    if (!ids.has(String(i.user_id))) {
      ci.orfaos++;
      continue;
    }
    regIdent.push({
      id: i.id,
      user_id: i.user_id,
      provider: "google",
      provider_id: i.provider_id,
      email: i.email ? String(i.email).toLowerCase() : null,
      created_at: dt(i.created_at as string),
      last_sign_in_at: dt(i.last_sign_in_at as string | null),
    });
  }
  const gi = await gravar(ctx, "user_identities", regIdent, ["id"]);
  ci.criar = gi.criar;
  ci.atualizar = gi.atualizar;
  somar(ctx, "user_identities", ci);

  await ctx.progresso(registros.length, registros.length, "Gravando papéis");
  const cr = contagemVazia();
  const regPapeis: Record<string, unknown>[] = [];
  for await (const p of linhas("public.user_roles")) {
    cr.origem++;
    if (!PAPEIS.has(String(p.role))) {
      cr.pular++;
      continue;
    }
    if (!ids.has(String(p.user_id))) {
      cr.orfaos++;
      continue;
    }
    regPapeis.push({ user_id: p.user_id, role: p.role, created_at: dt(p.created_at as string) });
  }
  const gp = await gravar(ctx, "user_roles", regPapeis, ["user_id", "role"]);
  cr.criar = gp.criar;
  cr.atualizar = gp.atualizar;
  somar(ctx, "user_roles", cr);

  // O admin das variáveis de ambiente tem conta no antigo? Se tiver e não for admin lá, avisa (resolver dá o papel).
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (adminEmail) {
    const [a] = await query<{ id: string; admin: number }>(
      "SELECT u.id, EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id AND r.role = 'admin') admin FROM users u WHERE u.email = ?",
      [adminEmail],
      ctx.conn,
    );
    if (a && !Number(a.admin)) {
      const r = await ctx.conflito({ tipo: "admin_ausente", origemId: a.id, bloqueia: false, detalhe: { email: mascararEmail(adminEmail) } });
      if (r.resolucao === "aceito") await ctx.conn.query("INSERT IGNORE INTO user_roles (user_id, role, imported_at) VALUES (?, 'admin', ?)", [a.id, ctx.inicio]);
    }
  }

  await ctx.progresso(registros.length, registros.length, "Gravando admin_grant_log");
  await copiarTabela(ctx, { origem: "public.admin_grant_log", destino: "admin_grant_log" });
  await ctx.progresso(registros.length, registros.length, "Contas prontas");
}
