// Etapa Perfis (docs/plano-contas-fase2.md, "Etapa 2" e 2.4): profiles (identidade, fotos e o resto sem destino em
// `legado`), quem segue quem, consentimentos, links de descadastro, gostos e domínios de e-mail bloqueados.
// Saldos e itens equipados ficam para as etapas Economia e Coleção (leem profiles de novo).
import { chaveUsername, motivoUsernameInvalido, sugerirUsername } from "~/lib/username";
import { query } from "~/server/db.server";
import { contagemVazia, type Ctx } from "../contexto";
import { converter, copiarTabela, gravar, idsUsuarios, somar } from "../copiar.server";
import { importarFoto, type TipoFoto } from "../fotos.server";
import { idCurto } from "../mascara";
import { esquema, linhas } from "../pacote.server";

/** Colunas de profiles que vão para a tabela profiles do site novo, com o mesmo nome. */
const IDENTIDADE = [
  "id", "username", "display_name", "avatar_url", "cover_url", "background_url", "bio", "personal_bio", "birthdate", "gender",
  "location", "preferred_lang", "dm_privacy", "hide_profile_visits", "showcase_achievement_id", "marketing_opt_in",
  "cookie_consent", "tos_accepted_version", "tos_accepted_at", "privacy_accepted_version", "privacy_accepted_at",
  "banned_until", "ban_reason", "username_changed_at", "last_seen_at", "last_checked_updates", "created_at", "updated_at",
];
/** Guardadas em profiles.legado (sem uso no site novo, mas não se perdem). */
const LEGADO = ["favorite_track_id", "forum_karma", "forum_signature", "forum_name_color", "cla"];

const FOTOS: { coluna: string; tipo: TipoFoto }[] = [
  { coluna: "avatar_url", tipo: "avatar" },
  { coluna: "cover_url", tipo: "cover" },
  { coluna: "background_url", tipo: "background" },
];

export async function etapaPerfis(ctx: Ctx) {
  const { colunas } = await esquema("public.profiles");
  const tipo = new Map(colunas.map((c) => [c.coluna, c.udt_name]));
  const ids = await idsUsuarios(ctx.conn, true);
  const admins = new Set((await query<{ user_id: string }>("SELECT user_id FROM user_roles WHERE role = 'admin'", [], ctx.conn)).map((r) => r.user_id));
  const meta = new Map<string, { nome: string | null; avatar: string | null }>();
  for await (const u of linhas("auth.users")) meta.set(String(u.id), { nome: (u.meta_nome as string) ?? null, avatar: (u.meta_avatar as string) ?? null });

  const perfis: Record<string, unknown>[] = [];
  for await (const p of linhas("public.profiles")) perfis.push(p);
  const cont = contagemVazia();
  cont.origem = perfis.length;

  // @ ocupados: os de outras contas já no banco (site novo) + os válidos do próprio antigo.
  const ocupados = new Set(
    (await query<{ username: string; id: string }>("SELECT id, username FROM profiles WHERE username IS NOT NULL", [], ctx.conn))
      .filter((r) => !perfis.some((p) => p.id === r.id))
      .map((r) => chaveUsername(r.username)),
  );
  const porChave = new Map<string, string[]>();
  for (const p of perfis) {
    if (!p.username || !ids.has(String(p.id))) continue; // perfil sem conta não ocupa @
    const k = chaveUsername(String(p.username));
    porChave.set(k, [...(porChave.get(k) ?? []), String(p.id)]);
  }
  // Válido: fica com quem chegou primeiro (nos repetidos, os outros recebem sugestão).
  for (const k of porChave.keys()) if (!motivoUsernameInvalido(k)) ocupados.add(k);

  const fotos = { storage_ok: 0, google: 0, sem_arquivo: 0, falha_download: 0, invalida: 0 };
  const registros: Record<string, unknown>[] = [];
  let feitos = 0;
  for (const p of perfis) {
    feitos++;
    if (feitos % 10 === 0) await ctx.progresso(feitos, perfis.length, "Perfis e fotos");
    const id = String(p.id);
    if (!ids.has(id)) {
      cont.orfaos++;
      continue;
    }
    const r: Record<string, unknown> = {};
    for (const c of IDENTIDADE) if (tipo.has(c)) r[c] = converter(p[c], tipo.get(c));

    // @usuário
    if (p.username) {
      const original = String(p.username);
      const k = chaveUsername(original);
      const motivo = motivoUsernameInvalido(original.toLowerCase(), { admin: admins.has(id) });
      const repetido = (porChave.get(k)?.length ?? 0) > 1 && porChave.get(k)![0] !== id;
      if (motivo || repetido) {
        cont.conflitos++;
        const sugestao = sugerirUsername(original, ocupados);
        ocupados.add(sugestao); // duas contas não recebem a mesma sugestão
        const res = await ctx.conflito({
          tipo: repetido ? "username_duplicado" : "username_invalido",
          origemId: id,
          bloqueia: true,
          valor: sugestao,
          detalhe: { username: original, motivo: repetido ? "igual a outro @" : motivo, sugestao },
        });
        if (res.resolucao === "renomear" && res.valor) {
          r.username = res.valor.toLowerCase();
          ocupados.add(chaveUsername(res.valor));
        } else if (res.resolucao === "pular") r.username = null;
        else r.username = sugestao; // só no ensaio (aplicar com pendência que bloqueia é recusado antes)
      } else r.username = original.toLowerCase();
    } else {
      r.username = null;
      await ctx.log("aviso", `perfil ${idCurto(id)} sem @`, id);
    }

    if (!r.display_name) r.display_name = meta.get(id)?.nome ?? null;

    // Fotos (avatar do Google pela conta, se o perfil não tem foto)
    for (const f of FOTOS) {
      const url = (p[f.coluna] as string | null) ?? (f.tipo === "avatar" ? meta.get(id)?.avatar : null) ?? null;
      if (!url) continue;
      const res = await importarFoto(url, f.tipo, ctx.ensaio);
      if (res.url) {
        if (url.includes("googleusercontent")) fotos.google++;
        else fotos.storage_ok++;
      } else if (res.motivo) {
        fotos[res.motivo === "formato" ? "invalida" : res.motivo]++;
        await ctx.log("aviso", `perfil ${idCurto(id)}: ${f.coluna} sem foto (${res.motivo})`, id);
      }
      r[f.coluna] = res.url;
    }

    const legado: Record<string, unknown> = {};
    for (const c of LEGADO) if (p[c] != null && p[c] !== "") legado[c] = p[c];
    r.legado = Object.keys(legado).length ? JSON.stringify(legado) : null;
    // Quem já usava o site antigo não vê os primeiros passos de novo.
    r.onboarding_done_at = r.created_at;
    registros.push(r);
  }
  for (const [k, v] of Object.entries(fotos)) ctx.extras[`fotos_${k}`] = v;

  await ctx.progresso(perfis.length, perfis.length, "Gravando profiles");
  const g = await gravar(ctx, "profiles", registros, ["id"]);
  cont.criar = g.criar;
  cont.atualizar = g.atualizar;
  somar(ctx, "profiles", cont);

  const outras: [string, string, string[]?][] = [
    ["public.user_follows", "user_follows", ["follower_id", "following_id"]],
    ["public.user_consents", "user_consents", ["user_id"]],
    ["public.email_unsubscribe_tokens", "email_unsubscribe_tokens"],
    ["public.user_taste_prefs", "user_taste_prefs", ["user_id"]],
    ["public.blocked_email_domains", "blocked_email_domains"],
  ];
  for (const [origem, destino, dono] of outras) {
    await ctx.progresso(perfis.length, perfis.length, `Gravando ${destino}`);
    await copiarTabela(ctx, {
      origem,
      destino,
      dono,
      transformar: destino === "email_unsubscribe_tokens" ? (l) => ({ ...l, email: String(l.email).toLowerCase() }) : undefined,
    });
  }
  await ctx.progresso(perfis.length, perfis.length, "Perfis prontos");
}
