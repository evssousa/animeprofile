// Bonecos do mundo otaku (avatars): por enquanto só o boneco de teste do painel (user_id NULL). A entrega 5 usa o
// mesmo formato para o boneco de cada usuário. Sem regra de admin aqui dentro: as rotas conferem.
// docs/plano-quarto-otaku.md, "Avatar" e Tela 3.
import { exec, query, tx } from "~/server/db.server";
import { conferirLook, lerLook, lookPadrao, type Look } from "~/lib/mundo/avatar";
import { conferirPosseLook } from "~/lib/mundo/posse";
import { infoPosse, itensParaTeste, obterItens } from "./catalogo.server";

export type Boneco = { look: Look; version: number };

/** Boneco de teste do painel; se ainda não existe (ou o visual guardado ficou inválido), o visual padrão na versão 0. */
export async function obterBonecoTeste(): Promise<Boneco> {
  const [l] = await query<{ look: string; version: number }>("SELECT look, version FROM avatars WHERE user_id IS NULL ORDER BY id LIMIT 1");
  if (!l) return { look: lookPadrao(), version: 0 };
  const r = lerLook(l.look);
  if (!r.ok) console.error(`[mundo] boneco de teste com visual inválido: ${r.erro}`);
  return { look: r.ok ? r.look : lookPadrao(), version: Number(l.version) };
}

export type ResultadoSalvar = { ok: true; version: number } | { ok: false; erro: string; conflito?: boolean };

/** Grava o visual se a versão bate com a do banco (outra aba pode ter salvo antes). */
export async function salvarBonecoTeste(valor: unknown, version: number): Promise<ResultadoSalvar> {
  const r = lerLook(valor);
  if (!r.ok) return { ok: false, erro: r.erro };
  const itens = await itensParaTeste("vestivel");
  const problema = conferirLook(r.look, itens);
  if (problema) return { ok: false, erro: problema };
  const json = JSON.stringify(r.look);
  return tx(async (conn) => {
    const [atual] = await query<{ id: number; version: number }>("SELECT id, version FROM avatars WHERE user_id IS NULL ORDER BY id LIMIT 1 FOR UPDATE", [], conn);
    if (!atual) {
      if (version !== 0) return { ok: false, erro: "Este boneco mudou em outra aba. Recarregue a página.", conflito: true };
      await exec("INSERT INTO avatars (user_id, look, version) VALUES (NULL, ?, 1)", [json], conn);
      return { ok: true, version: 1 };
    }
    if (Number(atual.version) !== version) return { ok: false, erro: "Este boneco mudou em outra aba. Recarregue a página.", conflito: true };
    await exec("UPDATE avatars SET look = ?, version = version + 1 WHERE id = ?", [json, atual.id], conn);
    return { ok: true, version: version + 1 };
  });
}

// ---------- Boneco de cada usuário (entrega 5) ----------

/** Boneco do usuário; sem linha ainda (ou visual inválido), o padrão na versão 0. */
export async function obterBonecoDoUsuario(userId: string): Promise<Boneco & { faceUrl: string | null }> {
  const [l] = await query<{ look: string; version: number; face_url: string | null }>("SELECT look, version, face_url FROM avatars WHERE user_id = ?", [userId]);
  if (!l) return { look: lookPadrao(), version: 0, faceUrl: null };
  const r = lerLook(l.look);
  if (!r.ok) console.error(`[mundo] boneco de ${userId} com visual inválido: ${r.erro}`);
  return { look: r.ok ? r.look : lookPadrao(), version: Number(l.version), faceUrl: l.face_url };
}

/** Grava o visual do usuário: confere slots e variantes (como o de teste) e a posse (o que já estava vestido continua valendo). */
export async function salvarBonecoDoUsuario(userId: string, valor: unknown, version: number): Promise<ResultadoSalvar> {
  const r = lerLook(valor);
  if (!r.ok) return { ok: false, erro: r.erro };
  const antes = (await obterBonecoDoUsuario(userId)).look;
  const usados = [...new Set([...Object.values(r.look.slots), ...Object.values(antes.slots)].flatMap((p) => (p ? [p.item] : [])))];
  const catalogo = await itensParaTeste("vestivel");
  const extras = (await obterItens(usados.filter((id) => !catalogo.some((c) => c.id === id)))).filter((i) => i.kind === "vestivel");
  const problema = conferirLook(r.look, [...catalogo, ...extras]);
  if (problema) return { ok: false, erro: problema };
  const posse = new Map((await query<{ item_id: number; qty: number }>("SELECT item_id, qty FROM world_inventory WHERE user_id = ?", [userId])).map((x) => [Number(x.item_id), Number(x.qty)]));
  const semPosse = conferirPosseLook(r.look, await infoPosse(usados), posse, antes);
  if (semPosse) return { ok: false, erro: semPosse };
  const json = JSON.stringify(r.look);
  const conflito = { ok: false as const, erro: "Este boneco mudou em outra aba. Recarregue a página.", conflito: true };
  try {
    return await tx(async (conn) => {
      const [atual] = await query<{ id: number; version: number }>("SELECT id, version FROM avatars WHERE user_id = ? FOR UPDATE", [userId], conn);
      if (!atual) {
        if (version !== 0) return conflito;
        await exec("INSERT INTO avatars (user_id, look, version) VALUES (?, ?, 1)", [userId, json], conn);
        return { ok: true as const, version: 1 };
      }
      if (Number(atual.version) !== version) return conflito;
      await exec("UPDATE avatars SET look = ?, version = version + 1 WHERE id = ?", [json, atual.id], conn);
      return { ok: true as const, version: version + 1 };
    });
  } catch (e) {
    if ((e as { code?: string })?.code === "ER_DUP_ENTRY") return conflito;
    throw e;
  }
}

/** Retrato do boneco (tirado no navegador ao salvar): o rosto ou o corpo inteiro. */
export async function salvarRostoDoUsuario(userId: string, url: string, parte: "rosto" | "corpo" = "rosto"): Promise<boolean> {
  if (!url.startsWith("/media/mundo/")) return false;
  return (await exec(`UPDATE avatars SET ${parte === "corpo" ? "body_url" : "face_url"} = ? WHERE user_id = ?`, [url, userId])).affected > 0;
}
