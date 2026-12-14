// Catálogo da Loja visto do painel (docs/plano-painel-molduras-emblemas-receita.md). Por enquanto, as molduras.
import { abaDaMoldura, type DadosMoldura } from "~/lib/loja/admin-regras";
import { exec, query, tx } from "../db.server";
import { limparCatalogo } from "../loja/catalogo.server";
import { log } from "./log.server";

type Linha = {
  id: string; label: string; anime: string; description: string; category: string; tier: string; price: number; currency: string; image_url: string;
  scale: number; offset_x: number; offset_y: number; rotation: number; active: number; sort_order: number; level_required: number | null;
  available_from: string | null; available_until: string | null; promo_price: number | null; promo_until: string | null;
};

const ORDEM = "sort_order, created_at, id";

export async function listarMolduras() {
  const [linhas, donos, usando, vendas] = await Promise.all([
    query<Linha>(`SELECT * FROM profile_frames ORDER BY ${ORDEM}`),
    query<{ id: string; n: number }>("SELECT frame_id AS id, COUNT(*) AS n FROM user_profile_frames GROUP BY frame_id"),
    query<{ id: string; n: number }>("SELECT equipped_frame_id AS id, COUNT(*) AS n FROM user_equipped WHERE equipped_frame_id IS NOT NULL GROUP BY equipped_frame_id"),
    query<{ id: string; n: number; ap: number }>(
      `SELECT f.frame_id AS id, COUNT(*) AS n, SUM(IF(p.currency = 'coins', f.price_paid, 0)) AS ap
         FROM user_profile_frames f JOIN profile_frames p ON p.id = f.frame_id
        WHERE f.imported_at IS NULL AND f.price_paid > 0 AND f.unlocked_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY GROUP BY f.frame_id`,
    ),
  ]);
  const mapa = (l: { id: string; n: number }[]) => new Map(l.map((x) => [x.id, Number(x.n)]));
  const d = mapa(donos);
  const u = mapa(usando);
  const v = mapa(vendas);
  const [pessoas] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM user_equipped WHERE equipped_frame_id IS NOT NULL");
  return {
    molduras: linhas.map((l) => ({
      id: l.id, nome: l.label, anime: l.anime, descricao: l.description, categoria: l.category, raridade: l.tier, preco: Number(l.price), moeda: l.currency,
      imagem: l.image_url, encaixe: { scale: Number(l.scale), x: Number(l.offset_x), y: Number(l.offset_y), rot: Number(l.rotation) },
      ativa: !!Number(l.active), ordem: Number(l.sort_order), nivel: l.level_required == null ? null : Number(l.level_required),
      de: l.available_from, ate: l.available_until, promo: l.promo_price == null ? null : Number(l.promo_price), promoAte: l.promo_until,
      donos: d.get(l.id) ?? 0, usando: u.get(l.id) ?? 0, vendas30: v.get(l.id) ?? 0,
    })),
    pessoasUsando: Number(pessoas?.n ?? 0),
    vendas30: vendas.reduce((s, x) => s + Number(x.n), 0),
    ap30: vendas.reduce((s, x) => s + Number(x.ap), 0),
  };
}
export type MolduraAdmin = Awaited<ReturnType<typeof listarMolduras>>["molduras"][number];

export async function salvarMoldura(id: string, dados: DadosMoldura): Promise<boolean> {
  const [antes] = await query<Record<string, unknown>>("SELECT * FROM profile_frames WHERE id = ?", [id]);
  if (!antes) return false;
  const campos = Object.keys(dados) as (keyof DadosMoldura)[];
  await exec(`UPDATE profile_frames SET ${campos.map((c) => `\`${c}\` = ?`).join(", ")}, updated_at = UTC_TIMESTAMP(3) WHERE id = ?`, [...campos.map((c) => dados[c]), id]);
  await log(null, "loja_item", { tipo: "moldura", id, de: Object.fromEntries(campos.map((c) => [c, antes[c]])), para: dados });
  limparCatalogo();
  return true;
}

export async function alternarMoldura(id: string, ativa: boolean): Promise<boolean> {
  const r = await exec("UPDATE profile_frames SET active = ?, updated_at = UTC_TIMESTAMP(3) WHERE id = ?", [ativa ? 1 : 0, id]);
  if (!r.affected) return false;
  await log(null, "loja_item", { tipo: "moldura", id, para: { active: ativa } });
  limparCatalogo();
  return true;
}

/** Moldura nova nasce desligada: o dono confere antes de pôr à venda. */
export async function criarMoldura(id: string, dados: DadosMoldura): Promise<"ok" | "existe"> {
  const campos = Object.keys(dados) as (keyof DadosMoldura)[];
  try {
    await exec(
      `INSERT INTO profile_frames (id, active, ${campos.map((c) => `\`${c}\``).join(", ")}) VALUES (?, 0, ${campos.map(() => "?").join(", ")})`,
      [id, ...campos.map((c) => dados[c])],
    );
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") return "existe";
    throw e;
  }
  await log(null, "loja_item", { tipo: "moldura", id, criada: dados });
  limparCatalogo();
  return "ok";
}

/** Só apaga o que ninguém tem e que não é prêmio de nível; com dono, o caminho é desligar "À venda". */
export async function apagarMoldura(id: string): Promise<"ok" | "com_dono" | "de_nivel" | "nao_existe"> {
  const r = await tx(async (conn) => {
    const [m] = await query<{ id: string }>("SELECT id FROM profile_frames WHERE id = ? FOR UPDATE", [id], conn);
    if (!m) return "nao_existe" as const;
    const [n] = await query<{ donos: number; nivel: number }>(
      "SELECT (SELECT COUNT(*) FROM user_profile_frames WHERE frame_id = ?) AS donos, (SELECT COUNT(*) FROM level_rewards WHERE grant_frame_id = ?) AS nivel",
      [id, id], conn,
    );
    if (Number(n.donos)) return "com_dono" as const;
    if (Number(n.nivel)) return "de_nivel" as const;
    await exec("DELETE FROM profile_frames WHERE id = ?", [id], conn);
    return "ok" as const;
  });
  if (r === "ok") {
    await log(null, "loja_item", { tipo: "moldura", id, apagada: true });
    limparCatalogo();
  }
  return r;
}

/** Sobe ou desce dentro da aba. Regrava a ordem da aba inteira, porque as importadas podem repetir o número. */
export async function moverMoldura(id: string, direcao: -1 | 1): Promise<boolean> {
  const mudou = await tx(async (conn) => {
    const todas = await query<{ id: string; category: string; level_required: number | null; sort_order: number }>(
      `SELECT id, category, level_required, sort_order FROM profile_frames ORDER BY ${ORDEM} FOR UPDATE`, [], conn,
    );
    const aba = (l: (typeof todas)[number]) => abaDaMoldura({ categoria: l.category, nivel: l.level_required });
    const alvo = todas.find((l) => l.id === id);
    if (!alvo) return false;
    const grupo = todas.filter((l) => aba(l) === aba(alvo));
    const i = grupo.indexOf(alvo);
    const j = i + direcao;
    if (j < 0 || j >= grupo.length) return false;
    const numeros = grupo.map((l) => Number(l.sort_order));
    for (let k = 1; k < numeros.length; k++) numeros[k] = Math.max(numeros[k], numeros[k - 1] + 1);
    [grupo[i], grupo[j]] = [grupo[j], grupo[i]];
    for (const [k, l] of grupo.entries()) await exec("UPDATE profile_frames SET sort_order = ? WHERE id = ?", [numeros[k], l.id], conn);
    return true;
  });
  if (mudou) {
    await log(null, "loja_item", { tipo: "moldura", id, para: { mover: direcao } });
    limparCatalogo();
  }
  return mudou;
}
