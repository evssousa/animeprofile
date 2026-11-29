// Etapa Coleção (docs/plano-contas-fase2.md, "Etapa 4" e 5.2): catálogos de cosméticos, conquistas e missões (com as
// imagens), depois o que cada um tem (figurinhas, álbuns completos, lista de desejos, molduras, cores, emblemas,
// conquistas, missões, vencedores do ranking) e o que cada um usava no perfil (user_equipped).
// Item que não existe no catálogo vira conflito por item (bloqueia; "pular" ou "importar mesmo assim").
// Conferência: soma de `count` de user_stickers gravada = soma do pacote (das linhas que entraram).
import { query } from "~/server/db.server";
import { contagemVazia, type Ctx } from "../contexto";
import { converter, copiarTabela, gravar, idsUsuarios, somar } from "../copiar.server";
import { importarCosmetico } from "../cosmeticos.server";
import { esquema, linhas } from "../pacote.server";

const CATALOGOS: [string, string][] = [
  ["public.profile_frames", "profile_frames"],
  ["public.custom_emblem_templates", "custom_emblem_templates"],
  ["public.achievements", "achievements"],
  ["public.event_achievement_calendar", "event_achievement_calendar"],
  ["public.quest_catalog", "quest_catalog"],
];

const SIMPLES: [string, string, string[]][] = [
  ["public.user_album_completions", "user_album_completions", ["user_id"]],
  ["public.user_name_colors", "user_name_colors", ["user_id"]],
  ["public.user_nick_emblems", "user_nick_emblems", ["user_id"]],
  ["public.user_quest_slots", "user_quest_slots", ["user_id"]],
  ["public.quest_progress", "quest_progress", ["user_id"]],
  ["public.ranking_week_winners", "ranking_week_winners", ["user_id"]],
];

const EQUIPADOS = ["equipped_frame_id", "equipped_name_color", "equipped_nick_emblem", "equipped_custom_emblem_id", "equipped_custom_emblem_ids"] as const;

async function ids(ctx: Ctx, sql: string): Promise<Set<string>> {
  return new Set((await query<{ id: string }>(sql, [], ctx.conn)).map((r) => String(r.id)));
}

export async function etapaColecao(ctx: Ctx) {
  const usuarios = await idsUsuarios(ctx.conn);
  const extras: Record<string, number> = { imagens_ok: 0, imagens_sem_arquivo: 0, itens_inexistentes: 0, equipado_sem_ter: 0, figurinhas_total: 0 };

  // 1. Catálogos (com imagens)
  let i = 0;
  for (const [origem, destino] of CATALOGOS) {
    await ctx.progresso(++i, CATALOGOS.length + SIMPLES.length + 6, `Gravando ${destino}`);
    await copiarTabela(ctx, {
      origem,
      destino,
      transformar: async (l) => {
        if (!("image_url" in l) || !l.image_url) return l;
        const r = await importarCosmetico(String(l.image_url), ctx.ensaio);
        if (r.url) extras.imagens_ok++;
        else {
          extras.imagens_sem_arquivo++;
          await ctx.log("aviso", `${destino}: imagem sem arquivo (${r.motivo}), fica sem imagem: ${String(l.image_url).slice(0, 80)}`);
        }
        // profile_frames.image_url é obrigatório no antigo: sem arquivo, mantém o endereço antigo para conferir depois
        return { ...l, image_url: r.url ?? (destino === "profile_frames" ? l.image_url : null) };
      },
    });
  }

  // 2. Itens de cada um, com conferência de catálogo
  const figurinhas = await ids(ctx, "SELECT id FROM sticker_catalog");
  const molduras = await ids(ctx, "SELECT id FROM profile_frames");
  const emblemas = await ids(ctx, "SELECT id FROM custom_emblem_templates");
  const conquistas = await ids(ctx, "SELECT id FROM achievements");

  /** Item fora do catálogo: conflito por item (vale para todas as linhas dele). true = importar a linha. */
  const confere = async (catalogo: Set<string>, tipo: string, item: unknown): Promise<boolean> => {
    const id = String(item);
    if (catalogo.has(id)) return true;
    extras.itens_inexistentes++;
    const r = await ctx.conflito({ tipo, origemId: id.slice(0, 80), bloqueia: true, detalhe: { item: id } });
    return r.resolucao === "aceito" || (ctx.ensaio && r.resolucao === "pendente");
  };

  await ctx.progresso(++i, CATALOGOS.length + SIMPLES.length + 6, "Gravando user_stickers");
  let somaPacote = 0;
  await copiarTabela(ctx, {
    origem: "public.user_stickers",
    destino: "user_stickers",
    dono: ["user_id"],
    transformar: async (l) => {
      if (!(await confere(figurinhas, "sticker_inexistente", l.sticker_id))) return null;
      somaPacote += Number(l.count ?? 0);
      return l;
    },
  });
  const [s] = await query<{ s: number }>("SELECT COALESCE(SUM(`count`), 0) s FROM user_stickers WHERE imported_at = ?", [ctx.inicio], ctx.conn);
  if (Number(s.s) !== somaPacote) throw new Error(`Conferência não bateu na soma de figurinhas: esperado ${somaPacote}, gravado ${Number(s.s)}`);
  extras.figurinhas_total = somaPacote;

  const comItem: [string, string, Set<string>, string, string][] = [
    ["public.wishlist", "wishlist", figurinhas, "sticker_id", "sticker_inexistente"],
    ["public.user_profile_frames", "user_profile_frames", molduras, "frame_id", "item_inexistente"],
    ["public.user_custom_emblems", "user_custom_emblems", emblemas, "template_id", "item_inexistente"],
    ["public.user_achievements", "user_achievements", conquistas, "achievement_id", "item_inexistente"],
  ];
  for (const [origem, destino, catalogo, col, tipo] of comItem) {
    await ctx.progresso(++i, CATALOGOS.length + SIMPLES.length + 6, `Gravando ${destino}`);
    await copiarTabela(ctx, { origem, destino, dono: ["user_id"], transformar: async (l) => ((await confere(catalogo, tipo, l[col])) ? l : null) });
  }
  for (const [origem, destino, dono] of SIMPLES) {
    await ctx.progresso(++i, CATALOGOS.length + SIMPLES.length + 6, `Gravando ${destino}`);
    await copiarTabela(ctx, { origem, destino, dono });
  }

  // 3. O que cada um usava no perfil
  await ctx.progresso(++i, CATALOGOS.length + SIMPLES.length + 6, "Gravando user_equipped");
  const { colunas } = await esquema("public.profiles");
  const tipo = new Map(colunas.map((c) => [c.coluna, c.udt_name]));
  const tem = async (sql: string) => new Map<string, Set<string>>(
    Object.entries(
      (await query<{ u: string; i: string }>(sql, [], ctx.conn)).reduce<Record<string, Set<string>>>((m, r) => ((m[r.u] ??= new Set()).add(String(r.i)), m), {}),
    ),
  );
  const temMoldura = await tem("SELECT user_id u, frame_id i FROM user_profile_frames");
  const temCor = await tem("SELECT user_id u, color_id i FROM user_name_colors");
  const temNick = await tem("SELECT user_id u, emblem_id i FROM user_nick_emblems");
  const temEmblema = await tem("SELECT user_id u, template_id i FROM user_custom_emblems");
  const cont = contagemVazia();
  const regs: Record<string, unknown>[] = [];
  for await (const p of linhas("public.profiles")) {
    cont.origem++;
    const id = String(p.id);
    if (!usuarios.has(id)) {
      cont.orfaos++;
      continue;
    }
    const lista = Array.isArray(p.equipped_custom_emblem_ids) ? (p.equipped_custom_emblem_ids as string[]) : [];
    if (!EQUIPADOS.some((c) => (c === "equipped_custom_emblem_ids" ? lista.length : p[c]))) {
      cont.pular++; // nada equipado: sem linha
      continue;
    }
    const r: Record<string, unknown> = { user_id: id };
    for (const c of EQUIPADOS) r[c] = tipo.has(c) ? converter(p[c], tipo.get(c)) : null;
    const semTer = [
      p.equipped_frame_id && !temMoldura.get(id)?.has(String(p.equipped_frame_id)) ? "moldura" : null,
      p.equipped_name_color && !temCor.get(id)?.has(String(p.equipped_name_color)) ? "cor do nome" : null,
      p.equipped_nick_emblem && !temNick.get(id)?.has(String(p.equipped_nick_emblem)) ? "emblema de nick" : null,
      ...[p.equipped_custom_emblem_id, ...lista].filter(Boolean).map((e) => (temEmblema.get(id)?.has(String(e)) ? null : "emblema")),
    ].filter(Boolean);
    if (semTer.length) {
      extras.equipado_sem_ter++;
      cont.conflitos++;
      await ctx.conflito({ tipo: "equipado_sem_ter", origemId: id, bloqueia: false, detalhe: { itens: [...new Set(semTer)].join(", ") } });
    }
    regs.push(r);
  }
  const g = await gravar(ctx, "user_equipped", regs, ["user_id"]);
  cont.criar = g.criar;
  cont.atualizar = g.atualizar;
  somar(ctx, "user_equipped", cont);
  Object.assign(ctx.extras, extras);
  await ctx.progresso(1, 1, "Coleção pronta");
}
