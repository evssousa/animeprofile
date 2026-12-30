// Telas só de leitura do painel: Segurança, E-mails e Denúncias (docs/plano-fechar-menus-e-abrir-usuarios.md, fatia 10).
import { query } from "../db.server";

export async function segurancaResumo() {
  const [n] = await query<{ falhas: number; entradas: number; bloqueios: number; senha_link: number }>(
    `SELECT SUM(ok = 0 AND motivo IN ('credenciais','sem_senha')) AS falhas, SUM(ok = 1 AND motivo IS NULL) AS entradas,
            SUM(motivo IN ('fechado','fora_da_lista','suspenso')) AS bloqueios, SUM(motivo = 'senha_link') AS senha_link
       FROM login_attempts WHERE created_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR`,
  );
  const motivos = await query<{ motivo: string; n: number }>(
    "SELECT COALESCE(motivo, 'ok') AS motivo, COUNT(*) AS n FROM login_attempts WHERE created_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR GROUP BY motivo ORDER BY n DESC",
  );
  const suspensas = await query<{ id: string; email: string; username: string | null; suspended_until: string | null; status_reason: string | null }>(
    "SELECT u.id, u.email, p.username, u.suspended_until, u.status_reason FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.status = 'suspenso' ORDER BY u.edited_at DESC LIMIT 50",
  );
  const acoes = await query<{ action: string; target_user_id: string | null; reason: string | null; created_at: string }>(
    "SELECT action, target_user_id, reason, created_at FROM admin_log WHERE action IN ('abertura','liberar','tirar_lista','suspender','reativar','encerrar_sessoes','encerrar_todas','link_senha') ORDER BY id DESC LIMIT 30",
  );
  return { numeros: { falhas: Number(n?.falhas ?? 0), entradas: Number(n?.entradas ?? 0), bloqueios: Number(n?.bloqueios ?? 0), senhaLink: Number(n?.senha_link ?? 0) }, motivos, suspensas, acoes };
}

export async function emailsRecentes() {
  const [n] = await query<{ enviados: number; falhas: number; barrados: number }>(
    `SELECT SUM(status = 'enviado') AS enviados, SUM(status = 'falhou') AS falhas, SUM(status = 'barrado') AS barrados
       FROM email_log WHERE created_at > UTC_TIMESTAMP(3) - INTERVAL 7 DAY`,
  );
  const linhas = await query<{ id: number; to_masked: string; kind: string; status: string; error: string | null; created_at: string }>(
    "SELECT id, to_masked, kind, status, error, created_at FROM email_log ORDER BY id DESC LIMIT 100",
  );
  return { numeros: { enviados: Number(n?.enviados ?? 0), falhas: Number(n?.falhas ?? 0), barrados: Number(n?.barrados ?? 0) }, linhas };
}

export async function denunciasAbertas() {
  const linhas = await query<{ id: number; target_type: string; target_id: string; reason: string; note: string | null; created_at: string }>(
    "SELECT id, target_type, target_id, reason, note, created_at FROM reports WHERE status = 'aberta' ORDER BY (reason = 'menor') DESC, created_at DESC LIMIT 100",
  );
  const [n] = await query<{ resolvidas: number }>("SELECT COUNT(*) AS resolvidas FROM reports WHERE status <> 'aberta'");
  return { linhas, resolvidas: Number(n?.resolvidas ?? 0) };
}

export async function agendamentos() {
  const jobs = await query<{ name: string; schedule: string; enabled: number; next_run_at: string | null; last_run_at: string | null; last_status: string | null }>(
    "SELECT name, schedule, enabled, next_run_at, last_run_at, last_status FROM cron_jobs ORDER BY name",
  );
  const erros = await query<{ job: string; started_at: string; message: string | null }>(
    "SELECT job, started_at, message FROM cron_runs WHERE status = 'error' AND started_at > UTC_TIMESTAMP(3) - INTERVAL 7 DAY ORDER BY id DESC LIMIT 20",
  );
  return { jobs, erros };
}

export async function categoriasETags() {
  const categorias = await query<{ name: string; slug: string; kind: string; n: number }>(
    "SELECT c.name, c.slug, c.kind, COUNT(pc.post_id) AS n FROM categories c LEFT JOIN post_categories pc ON pc.category_id = c.id GROUP BY c.id, c.name, c.slug, c.kind ORDER BY c.kind, n DESC",
  );
  const tags = await query<{ name: string; slug: string; n: number }>(
    "SELECT t.name, t.slug, COUNT(pt.post_id) AS n FROM tags t LEFT JOIN post_tags pt ON pt.tag_id = t.id GROUP BY t.id, t.name, t.slug ORDER BY n DESC, t.name LIMIT 60",
  );
  const [tot] = await query<{ n: number; sem: number }>("SELECT COUNT(*) AS n, SUM(NOT EXISTS (SELECT 1 FROM post_tags x WHERE x.tag_id = tags.id)) AS sem FROM tags");
  return { categorias, tags, totalTags: Number(tot?.n ?? 0), semUso: Number(tot?.sem ?? 0) };
}
