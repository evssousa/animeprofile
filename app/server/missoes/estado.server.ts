// O que a tela /missoes mostra: missões do período atual com progresso, estado, bloqueio, bônus e tetos. docs/plano-missoes.md.
import { eventoPorTipo, type TipoEvento } from "~/lib/missoes/eventos";
import { chaveDia, chavePeriodo, estadoDaMissao, ordenar, proximaViradaSemana, type EstadoMissao, type Periodo } from "~/lib/missoes/regras";
import { proximaVirada } from "~/lib/economia/regras";
import { lerConfig } from "../economia/config.server";
import { query } from "../db.server";
import { podeComentar, type MotivoNegado } from "../comentarios/escrita.server";
import { eventoAbertoParaTodos, missoesAtivas, type Missao } from "./catalogo.server";
import { legadosResgatados, prontasDaConta, reconciliar } from "./progresso.server";

export type MissaoVista = {
  code: string;
  titulo: string;
  descricao: string;
  rota: string | null;
  evento: TipoEvento;
  icone: string;
  periodo: Periodo;
  meta: number;
  progresso: number;
  coins: number;
  xp: number;
  estado: EstadoMissao;
  bloqueio?: string;
  legado?: boolean;
  pago?: { coins: number; xp: number };
};

export type EstadoMissoes = {
  diarias: MissaoVista[];
  semanais: MissaoVista[];
  unicas: MissaoVista[];
  viradaDia: string;
  viradaSemana: string;
  /** Hora (Brasília) em que o dia vira, para o texto da página. */
  viradaHora: number;
  bonus: { coins: number; xp: number; feitas: number; total: number; resgatado: boolean; disponivel: boolean };
  hoje: { ap: number; xp: number; tetoAp: number; tetoXp: number };
  semana: { ap: number; tetoAp: number };
  prontas: number;
  antigoResgatadas: number;
};

const MOTIVO_COMENTAR: Record<MotivoNegado, string> = {
  sem_arroba: "Escolha seu @ em Editar perfil para comentar.",
  termos: "Aceite os termos para comentar.",
  email: "Confirme seu e-mail para comentar.",
  exclusao: "Sua conta não pode comentar agora.",
  suspenso: "Sua conta não pode comentar agora.",
};


/** Missões visíveis para a conta: ativas e com o sistema do evento aberto. */
export async function missoesVisiveis(userId: string): Promise<Missao[]> {
  const out: Missao[] = [];
  for (const m of await missoesAtivas()) if (await eventoAbertoParaTodos(eventoPorTipo(m.event)?.sistema ?? null)) out.push(m);
  return out;
}

export async function estadoMissoes(userId: string, agora = new Date()): Promise<EstadoMissoes> {
  await reconciliar(userId, agora);
  const cfg = await lerConfig();
  const hora = cfg["checkin.virada_hora"];
  const dia = chaveDia(agora, hora);
  const semana = chavePeriodo("semanal", agora, hora);
  const visiveis = await missoesVisiveis(userId);

  const prog = await query<{ mission_id: number; period_key: string; progress: number; target: number; completed_at: string | null; claimed_at: string | null; coins_paid: number; xp_paid: number }>(
    "SELECT mission_id, period_key, progress, target, completed_at, claimed_at, coins_paid, xp_paid FROM mission_progress WHERE user_id = ? AND period_key IN (?, ?, 'unica')",
    [userId, dia, semana],
  );
  const porMissao = new Map<string, (typeof prog)[number]>();
  for (const p of prog) porMissao.set(`${p.mission_id}:${p.period_key}`, p);

  const [bonusRow] = await query<{ coins: number; xp: number }>("SELECT coins, xp FROM mission_bonus WHERE user_id = ? AND period_key = ?", [userId, dia]);
  const pagoDia = prog.filter((p) => p.period_key === dia).reduce((s, p) => ({ ap: s.ap + Number(p.coins_paid), xp: s.xp + Number(p.xp_paid) }), { ap: 0, xp: 0 });
  const hoje = { ap: pagoDia.ap + Number(bonusRow?.coins ?? 0), xp: pagoDia.xp + Number(bonusRow?.xp ?? 0), tetoAp: cfg["missoes.teto_diario_ap"], tetoXp: cfg["missoes.teto_diario_xp"] };
  const semanaAp = prog.filter((p) => p.period_key === semana).reduce((s, p) => s + Number(p.coins_paid), 0);

  const legado = await legadosResgatados(userId, visiveis);
  const podeComentarAgora = visiveis.some((m) => m.event === "comentar") ? await podeComentar(userId, agora) : { ok: true as const };

  const vista = (m: Missao): MissaoVista => {
    const p = porMissao.get(`${m.id}:${chavePeriodo(m.period, agora, hora)}`);
    const ev = eventoPorTipo(m.event)!;
    const ehLegado = !!m.legacy_code && legado.has(m.legacy_code);
    const resgatada = ehLegado || !!p?.claimed_at;
    const completa = !!p?.completed_at || Number(p?.progress ?? 0) >= m.target;
    let bloqueio: string | undefined;
    if (!resgatada && completa) {
      const apCortado = m.coins === 0 || (m.period === "diaria" ? hoje.ap >= hoje.tetoAp : m.period === "semanal" ? semanaAp >= cfg["missoes.teto_semanal_ap"] : false);
      const xpCortado = m.xp === 0 || (m.period === "diaria" ? hoje.xp >= hoje.tetoXp : false);
      if (m.period !== "unica" && apCortado && xpCortado && (m.coins > 0 || m.xp > 0)) bloqueio = m.period === "diaria" ? "Teto de hoje atingido. Volta amanhã." : "Teto da semana atingido. Volta na segunda.";
    }
    if (!resgatada && !completa && m.event === "comentar" && !podeComentarAgora.ok) bloqueio = MOTIVO_COMENTAR[podeComentarAgora.motivo];
    return {
      code: m.code, titulo: m.title, descricao: m.description, rota: m.route, evento: m.event as TipoEvento, icone: ev.icone, periodo: m.period,
      meta: Number(p?.target ?? m.target), progresso: Math.min(Number(p?.progress ?? 0), Number(p?.target ?? m.target)), coins: m.coins, xp: m.xp,
      estado: estadoDaMissao({ progresso: Number(p?.progress ?? 0), meta: Number(p?.target ?? m.target), concluida: completa, resgatada, bloqueio }),
      ...(bloqueio ? { bloqueio } : {}), ...(ehLegado ? { legado: true } : {}),
      ...(p?.claimed_at ? { pago: { coins: Number(p.coins_paid), xp: Number(p.xp_paid) } } : {}),
    };
  };
  const por = (periodo: Periodo) => ordenar(visiveis.filter((m) => m.period === periodo).map((m) => ({ ...vista(m), ordem: m.sort_order }))).map(({ ordem: _o, ...v }) => v);
  const diarias = por("diaria");
  const feitas = diarias.filter((d) => d.estado === "resgatada").length;

  const [antigo] = await query<{ n: number }>("SELECT COUNT(*) n FROM user_quest_slots WHERE user_id = ? AND claimed = 1", [userId]);
  return {
    diarias, semanais: por("semanal"), unicas: por("unica"),
    viradaDia: proximaVirada(agora, hora), viradaSemana: proximaViradaSemana(agora, hora), viradaHora: hora,
    bonus: {
      coins: cfg["missoes.bonus_dia_coins"], xp: cfg["missoes.bonus_dia_xp"], feitas, total: diarias.length,
      resgatado: !!bonusRow, disponivel: !bonusRow && diarias.length > 0 && feitas === diarias.length,
    },
    hoje, semana: { ap: semanaAp, tetoAp: cfg["missoes.teto_semanal_ap"] },
    prontas: diarias.concat(por("semanal"), por("unica")).filter((m) => m.estado === "pronta").length,
    antigoResgatadas: Number(antigo?.n ?? 0),
  };
}

/** Sem sessão: só o que está aberto para todos, tudo em andamento e zerado. */
export async function previaMissoes(agora = new Date()): Promise<EstadoMissoes> {
  const cfg = await lerConfig();
  const hora = cfg["checkin.virada_hora"];
  const { lerSistemas } = await import("../sistemas/sistemas.server");
  const abertos = await lerSistemas();
  const lista = (await missoesAtivas()).filter((m) => {
    const s = eventoPorTipo(m.event)?.sistema;
    return !s || abertos[s].todos;
  });
  const por = (periodo: Periodo): MissaoVista[] =>
    lista.filter((m) => m.period === periodo).map((m) => ({
      code: m.code, titulo: m.title, descricao: m.description, rota: m.route, evento: m.event as TipoEvento, icone: eventoPorTipo(m.event)!.icone,
      periodo, meta: m.target, progresso: 0, coins: m.coins, xp: m.xp, estado: "andamento" as const,
    }));
  const diarias = por("diaria");
  return {
    diarias, semanais: por("semanal"), unicas: por("unica"), viradaDia: proximaVirada(agora, hora), viradaSemana: proximaViradaSemana(agora, hora), viradaHora: hora,
    bonus: { coins: cfg["missoes.bonus_dia_coins"], xp: cfg["missoes.bonus_dia_xp"], feitas: 0, total: diarias.length, resgatado: false, disponivel: false },
    hoje: { ap: 0, xp: 0, tetoAp: cfg["missoes.teto_diario_ap"], tetoXp: cfg["missoes.teto_diario_xp"] },
    semana: { ap: 0, tetoAp: cfg["missoes.teto_semanal_ap"] }, prontas: 0, antigoResgatadas: 0,
  };
}

/** Consulta leve (sem reconciliar) para atalhos e para o cronômetro do navegador. */
export async function resumoMissoes(userId: string, agora = new Date()) {
  const cfg = await lerConfig();
  const hora = cfg["checkin.virada_hora"];
  const dia = chaveDia(agora, hora);
  const diarias = (await missoesVisiveis(userId)).filter((m) => m.period === "diaria");
  const pagas = diarias.length
    ? await query<{ mission_id: number; coins_paid: number }>("SELECT mission_id, coins_paid FROM mission_progress WHERE user_id = ? AND period_key = ? AND claimed_at IS NOT NULL AND mission_id IN (?)", [userId, dia, diarias.map((m) => m.id)])
    : [];
  const jaPagas = new Set(pagas.map((p) => Number(p.mission_id)));
  const abertas = diarias.filter((m) => !jaPagas.has(Number(m.id))).reduce((s, m) => s + m.coins, 0);
  const livre = Math.max(0, cfg["missoes.teto_diario_ap"] - pagas.reduce((s, p) => s + Number(p.coins_paid), 0));
  return {
    diariasFeitas: jaPagas.size, diariasTotal: diarias.length, apRestante: Math.min(abertas, livre), prontas: (await prontasDaConta(userId, agora)).length,
    leituraSeg: cfg["missoes.leitura_min_seg"],
  };
}

