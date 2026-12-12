// Rodada dos amigos (docs/plano-quarto-amizades-retorno.md, fatia 5): interagir com N amigos no dia (Brasília) abre o
// Baú da amizade. Só conta amizade mútua; o AP só sai com N amigos aptos, para três contas falsas não renderem baú.
import { diaBR } from "~/lib/mundo/lacos";
import { query } from "../db.server";
import { lerConfig } from "../economia/config.server";
import { operacao } from "../economia/carteira.server";
import { abertoParaConta } from "../missoes/catalogo.server";
import { contaApta } from "../social/apto.server";
import { semBloqueio } from "../social/bloqueio.server";
import { apSocialRestante } from "./marcos.server";

const chaveBau = (userId: string, dia: string) => `laco_bau:${userId}:${dia}`;

/** Segundos desde a meia-noite de Brasília (assim o corte não depende do fuso do banco). */
function segundosDeHoje(agora = new Date()): number {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(agora);
  const [h, m, s] = p.split(":").map(Number);
  return h * 3600 + m * 60 + s;
}

export type AmigoDaRodada = { id: string; nome: string; username: string; retrato: string | null };

/** Amigos com quem eu interagi hoje, na ordem em que aconteceu. */
export async function amigosDeHoje(userId: string): Promise<AmigoDaRodada[]> {
  const linhas = await query<{ id: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null }>(
    `SELECT u.id, p.username, p.display_name, p.avatar_url, a.face_url
     FROM room_interactions ri
     JOIN users u ON u.id = ri.to_user AND u.status = 'ativo' JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL
     LEFT JOIN avatars a ON a.user_id = u.id
     WHERE ri.from_user = ? AND ri.created_at >= NOW(3) - INTERVAL ? SECOND
       AND EXISTS (SELECT 1 FROM user_follows f WHERE f.follower_id = ri.from_user AND f.following_id = ri.to_user)
       AND EXISTS (SELECT 1 FROM user_follows f WHERE f.follower_id = ri.to_user AND f.following_id = ri.from_user)
       AND ${semBloqueio("ri.to_user")}
     GROUP BY u.id, p.username, p.display_name, p.avatar_url, a.face_url ORDER BY MIN(ri.id) LIMIT 30`,
    [userId, segundosDeHoje(), userId, userId],
  );
  return linhas.map((l) => ({ id: l.id, username: l.username, nome: l.display_name?.trim() || l.username, retrato: l.face_url ?? l.avatar_url ?? null }));
}

export type Rodada = {
  meta: number;
  ap: number;
  amigos: { nome: string; username: string; retrato: string | null }[];
  aberto: boolean;
  /** Por que o baú não paga AP agora (null = paga). */
  semAp: "conta" | "teto" | null;
  semana: { ganho: number; teto: number };
};

async function ganhoDaSemana(userId: string, teto: number): Promise<number> {
  return teto - (await apSocialRestante(userId, teto));
}

/** null = sem a rodada para esta conta (sistema "amigos" fechado: não há como ter amigos). */
export async function estadoRodada(userId: string): Promise<Rodada | null> {
  if (!(await abertoParaConta(userId, "amigos"))) return null;
  const cfg = await lerConfig();
  const teto = cfg["social.teto_semana_ap"];
  const [amigos, [feito], apta, ganho] = await Promise.all([
    amigosDeHoje(userId),
    query("SELECT 1 AS x FROM economy_ops WHERE idem_key = ?", [chaveBau(userId, diaBR(new Date()))]),
    contaApta(userId),
    ganhoDaSemana(userId, teto),
  ]);
  return {
    meta: cfg["social.bau_amigos"],
    ap: cfg["social.bau_ap"],
    amigos: amigos.map(({ nome, username, retrato }) => ({ nome, username, retrato })),
    aberto: Boolean(feito),
    semAp: !apta ? "conta" : ganho >= teto ? "teto" : null,
    semana: { ganho, teto },
  };
}

export type RespostaBau = { ok: true; ap: number } | { ok: false; erro: string };

export async function abrirBau(userId: string): Promise<RespostaBau> {
  if (!(await abertoParaConta(userId, "amigos"))) return { ok: false, erro: "Indisponível." };
  const meta = (await lerConfig())["social.bau_amigos"];
  const amigos = await amigosDeHoje(userId);
  if (amigos.length < meta) return { ok: false, erro: `Interaja com ${meta} amigos hoje para abrir o baú.` };
  if (!(await contaApta(userId))) return { ok: false, erro: "Prêmios liberam quando sua conta tiver alguns dias e um pouco de nível." };
  let aptos = 0;
  for (const a of amigos) {
    if (await contaApta(a.id)) aptos++;
    if (aptos >= meta) break;
  }
  if (aptos < meta) return { ok: false, erro: "Algum desses amigos ainda é muito novo por aqui para contar no baú." };
  const r = await operacao(userId, "laco_bau", chaveBau(userId, diaBR(new Date())), async (ctx) => {
    const ap = Math.min(ctx.cfg["social.bau_ap"], await apSocialRestante(userId, ctx.cfg["social.teto_semana_ap"], ctx.conn));
    if (ap > 0) await ctx.creditar("ap", ap, "laco_bau");
    return { ap };
  });
  if (r.repetido) return { ok: false, erro: "O baú de hoje já foi aberto." };
  return { ok: true, ap: r.resultado.ap };
}
