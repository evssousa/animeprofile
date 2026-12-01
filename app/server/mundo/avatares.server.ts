// Bonecos do mundo otaku (avatars): por enquanto só o boneco de teste do painel (user_id NULL). A entrega 5 usa o
// mesmo formato para o boneco de cada usuário. Sem regra de admin aqui dentro: as rotas conferem.
// docs/plano-quarto-otaku.md, "Avatar" e Tela 3.
import { exec, query, tx } from "~/server/db.server";
import { conferirLook, lerLook, lookPadrao, type Look } from "~/lib/mundo/avatar";
import { itensParaTeste } from "./catalogo.server";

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
