// Números que aparecem no menu do painel (denúncias abertas, rascunhos do robô, falhas). Guardados 30 s em memória e nunca
// derrubam o painel: qualquer consulta que falhar vira "sem aviso".
import type { ContadoresMenu } from "~/lib/admin-nav";
import { hasDatabase, query } from "../db.server";

const TTL = 30_000;
const cache = new Map<boolean, { em: number; valor: ContadoresMenu }>();

async function contar(sql: string): Promise<number> {
  try {
    const [r] = await query<{ n: number }>(sql);
    return Number(r?.n ?? 0);
  } catch {
    return 0;
  }
}

export async function contadoresBarraPainel(papeis: readonly string[]): Promise<ContadoresMenu> {
  if (!hasDatabase()) return {};
  const admin = papeis.includes("admin");
  const podeDenuncias = admin || papeis.includes("moderator");
  if (!podeDenuncias) return {};
  const guardado = cache.get(admin);
  if (guardado && Date.now() - guardado.em < TTL) return guardado.valor;
  const valor: ContadoresMenu = {};
  const denuncias = await contar("SELECT COUNT(*) AS n FROM reports WHERE status = 'aberta'");
  if (denuncias > 0) valor["/admin/denuncias"] = { tipo: "acao", n: denuncias, texto: `${denuncias} abertas` };
  if (admin) {
    const [rascunhos, fontes, tarefas, emails, comentarios] = await Promise.all([
      contar("SELECT COUNT(*) AS n FROM posts WHERE origin = 'robo' AND status = 'draft'"),
      contar("SELECT COUNT(*) AS n FROM ai_news_sources WHERE active = 1 AND fail_streak >= 3"),
      contar("SELECT COUNT(DISTINCT job) AS n FROM cron_runs WHERE status = 'error' AND started_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR"),
      contar("SELECT COUNT(*) AS n FROM email_log WHERE status = 'falhou' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR"),
      contar("SELECT COUNT(DISTINCT target_id) AS n FROM reports WHERE target_type = 'post_comment' AND status = 'aberta'"),
    ]);
    // Matérias patrocinadas: o que espera o dono (envio para analisar e pedido do site já confirmado).
    const pedidos = await contar("SELECT COUNT(*) AS n FROM sponsored_orders WHERE status = 'em_analise' OR (origin = 'site' AND email_confirmed_at IS NOT NULL AND status = 'aguardando_envio')");
    if (pedidos > 0) valor["/admin/patrocinado"] = { tipo: "acao", n: pedidos, texto: `${pedidos} pedidos para analisar` };
    if (comentarios > 0) valor["/admin/comentarios"] = { tipo: "acao", n: comentarios, texto: `${comentarios} denunciados` };
    const feed = await contar("SELECT COUNT(DISTINCT target_id) AS n FROM reports WHERE target_type = 'feed_post' AND status = 'aberta'");
    if (feed > 0) valor["/admin/feed"] = { tipo: "acao", n: feed, texto: `${feed} denunciadas` };
    const mensagens = await contar("SELECT COUNT(DISTINCT target_id) AS n FROM reports WHERE target_type = 'mensagem' AND status = 'aberta'");
    if (mensagens > 0) valor["/admin/mensagens"] = { tipo: "acao", n: mensagens, texto: `${mensagens} denunciadas` };
    if (fontes > 0) valor["/admin/ai-news"] = { tipo: "alerta", texto: `${fontes} fontes com falha` };
    else if (rascunhos > 0) valor["/admin/ai-news"] = { tipo: "neutro", n: rascunhos, texto: `${rascunhos} rascunhos para revisar` };
    if (tarefas > 0) valor["/admin/agendamentos"] = { tipo: "alerta", texto: "tarefa com erro nas últimas 24 h" };
    if (emails > 0) valor["/admin/emails"] = { tipo: "alerta", texto: "e-mail com falha nas últimas 24 h" };
  }
  cache.set(admin, { em: Date.now(), valor });
  return valor;
}
