// API do Feed (/api/feed): a lista e as publicações para o navegador (visitante também lê) e as ações de quem tem conta. Sem cache (o /api já
// é no-store). Rota sem página de propósito: ação em JSON não pode ficar numa rota com componente. docs/plano-feed.md.
import { z } from "zod";
import type { Route } from "./+types/api.feed";
import { REGRAS_FEED, visaoDe } from "~/lib/feed";
import { hash16 } from "~/server/auth/senha.server";
import { exigirUsuario, obterUsuarioLogado } from "~/server/auth/usuario.server";
import { apagarPublicacao, curtirPublicacao, denunciarPublicacao, editarPublicacao, publicar, type FalhaFeed } from "~/server/feed/escrita.server";
import { euNoFeed, listarFeed, minhasPecas, publicacaoPorId } from "~/server/feed/feed.server";
import { darParabens, momentos } from "~/server/feed/momentos.server";
import { perguntaDoDia } from "~/server/feed/pergunta.server";
import { clientIp, sameOrigin } from "~/server/http.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";
import { sugestoesPara } from "~/server/social/sugestoes.server";

const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const falha = (f: FalhaFeed) => json({ ok: false, erro: f.erro, ...(f.motivo ? { motivo: f.motivo } : {}) }, f.codigo);
const id = z.string().regex(/^[0-9a-f-]{36}$/i);

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "feed");
  const sp = new URL(request.url).searchParams;
  const u = await obterUsuarioLogado(request);
  const leitor = u?.userId ?? null;
  if (sp.has("pecas")) return u ? json({ ok: true, ...(await minhasPecas(u.userId)) }) : json({ ok: false, erro: "Entre na sua conta." }, 401);
  const abertos = await recursosAbertos(request);
  const um = sp.get("abrir") ?? sp.get("post");
  if (um !== null) {
    const p = id.safeParse(um);
    const item = p.success ? await publicacaoPorId(p.data, { leitor, abertos, abrir: sp.has("abrir") }) : null;
    if (!item) return json({ ok: false, erro: "Publicação não encontrada." }, 404);
    return json({ ok: true, item, eu: leitor ? await euNoFeed(leitor, [item.id]) : null });
  }
  const antes = id.safeParse(sp.get("antes"));
  const anime = Number(sp.get("anime")) || null;
  const lista = await listarFeed({ visao: visaoDe(sp.get("ver")), anime: anime && Number.isSafeInteger(anime) && anime > 0 ? anime : null, antes: antes.success ? antes.data : null, leitor, abertos });
  const eu = leitor ? await euNoFeed(leitor, lista.itens.map((i) => i.id)) : null;
  if (antes.success || !leitor) return json({ ok: true, ...lista, eu });
  const [pergunta, comemorar, sugestoes] = await Promise.all([perguntaDoDia(leitor), momentos(leitor), sugestoesPara(leitor).catch(() => [])]);
  return json({ ok: true, ...lista, eu, pergunta, momentos: comemorar, sugestoes: sugestoes.slice(0, 3).map(({ id: _id, foto, ...s }) => ({ ...s, retrato: foto ?? s.retrato })) });
}

const sim = z.enum(["1", "0"]).optional();
const esquemas = {
  publicar: z.object({ texto: z.string().max(3000), spoiler: sim, pergunta: sim, quarto: sim, anime: z.coerce.number().int().positive().max(4_000_000_000).optional(), figurinha: z.string().max(64).optional() }),
  editar: z.object({ id, texto: z.string().max(3000), spoiler: sim }),
  apagar: z.object({ id }),
  curtir: z.object({ id, ligar: z.enum(["1", "0"]) }),
  denunciar: z.object({ id, motivo: z.string().max(16), nota: z.string().max(300).optional() }),
  parabens: z.object({ chave: z.string().regex(/^(album|checkin|lendaria|blog):[0-9a-f-]{1,36}$/i) }),
};

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "feed");
  if (!sameOrigin(request)) return json({ ok: false, erro: "Origem inválida." }, 403);
  const { userId } = await exigirUsuario(request);
  // Barra pelo tamanho antes de ler o corpo inteiro para a memória.
  if (Number(request.headers.get("content-length") ?? 0) > REGRAS_FEED.fotos * REGRAS_FEED.fotoBytes + 100_000) return json({ ok: false, erro: "As fotos passaram do tamanho aceito." }, 413);
  const f = await request.formData().catch(() => null);
  if (!f) return json({ ok: false, erro: "Envio inválido." }, 400);
  const campos = Object.fromEntries([...f.entries()].filter(([k, v]) => k !== "foto" && typeof v === "string" && v !== "" || k === "texto"));
  const intent = String(campos.intent ?? "");
  if (!Object.hasOwn(esquemas, intent)) return json({ ok: false, erro: "Ação desconhecida." }, 400);
  const p = esquemas[intent as keyof typeof esquemas].safeParse(campos);
  if (!p.success) return json({ ok: false, erro: "Pedido inválido." }, 400);
  const d = p.data as Record<string, string | undefined> & { anime?: number };
  switch (intent) {
    case "publicar": {
      const r = await publicar(
        userId,
        { texto: d.texto!, spoiler: d.spoiler === "1", pergunta: d.pergunta === "1", quarto: d.quarto === "1", animeId: d.anime ?? null, figurinha: d.figurinha ?? null, fotos: f.getAll("foto") },
        hash16(clientIp(request) || "local"),
      );
      if (!r.ok) return falha(r);
      const [item, eu] = await Promise.all([publicacaoPorId(r.id, { leitor: userId, abertos: await recursosAbertos(request), abrir: true }), euNoFeed(userId, [r.id])]);
      return json({ ok: true, item, eu });
    }
    case "editar": {
      const r = await editarPublicacao(userId, d.id!, d.texto!, d.spoiler === "1");
      return r.ok ? json({ ok: true, item: await publicacaoPorId(d.id!, { leitor: userId, abertos: await recursosAbertos(request), abrir: true }) }) : falha(r);
    }
    case "apagar": {
      const r = await apagarPublicacao(userId, d.id!);
      return r.ok ? json({ ok: true }) : falha(r);
    }
    case "curtir": {
      const r = await curtirPublicacao(userId, d.id!, d.ligar === "1");
      return r.ok ? json(r) : falha(r);
    }
    case "denunciar": {
      const r = await denunciarPublicacao(userId, d.id!, d.motivo!, d.nota);
      return r.ok ? json({ ok: true }) : falha(r);
    }
    default: {
      const r = await darParabens(userId, d.chave!);
      return r.ok ? json({ ok: true }) : falha(r);
    }
  }
}
