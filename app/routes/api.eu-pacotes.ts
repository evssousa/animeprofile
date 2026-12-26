// Pacotes de figurinhas de quem está logado. GET: a oferta (`?album=<id>` na página do álbum). POST: `abrir`, `evoluir`, `fixar` ou `vender`.
// Sem cache; tudo (preço, sorteio, saldo) é decidido no servidor.
import { data } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/api.eu-pacotes";
import { TIPOS_PACOTE } from "~/lib/economia/pacotes";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { ErroEconomia } from "~/server/economia/carteira.server";
import { fixarFigurinha } from "~/server/perfil/perfil.server";
import { sameOrigin } from "~/server/http.server";
import { abrirPacote, evoluirFigurinha, ofertaPacotes, venderFigurinhas } from "~/server/stickers/pacotes.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "figurinhas");
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false }, { headers });
  const album = new URL(request.url).searchParams.get("album");
  return Response.json({ logado: true, ...(await ofertaPacotes(u.userId, album && /^[0-9a-f-]{36}$/i.test(album) ? album : null)) }, { headers });
}

const Corpo = z.discriminatedUnion("acao", [
  z.object({
    acao: z.literal("abrir"),
    tipo: z.enum(TIPOS_PACOTE),
    albumId: z.string().uuid().nullish(),
    pedido: z.string().uuid(),
    precoVisto: z.object({ ap: z.number().int().optional() }).optional(),
  }),
  z.object({ acao: z.literal("evoluir"), stickerId: z.string().min(1).max(64), pedido: z.string().uuid() }),
  z.object({ acao: z.literal("fixar"), stickerId: z.string().min(1).max(64), fixar: z.boolean() }),
  z.object({
    acao: z.literal("vender"),
    pedido: z.string().uuid(),
    apVisto: z.number().int().min(0),
    itens: z.array(z.object({ id: z.string().min(1).max(64), qtd: z.number().int().min(1).max(10000) })).min(1).max(50).optional(),
    raridades: z.array(z.enum(["comum", "raro", "epico", "lendario"])).min(1).max(4).optional(),
  }),
]);

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "figurinhas");
  const u = await obterUsuarioLogado(request);
  if (!u) throw data("Entre para continuar", { status: 401 });
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const corpo = await request.json().catch(() => null);
  const p = Corpo.safeParse(corpo);
  // Aba aberta de antes da troca dos pacotes: pede um tipo que saiu de venda.
  if (!p.success && corpo?.acao === "abrir" && !TIPOS_PACOTE.includes(corpo.tipo)) return Response.json({ erro: "Este pacote saiu de venda. Recarregue a página para ver os novos." }, { status: 409, headers });
  if (!p.success) return Response.json({ erro: "Pedido inválido." }, { status: 400, headers });
  try {
    if (p.data.acao === "abrir") {
      const r = await abrirPacote(u.userId, p.data);
      return Response.json({ ok: true, ...r.resultado, oferta: await ofertaPacotes(u.userId, p.data.albumId) }, { headers });
    }
    if (p.data.acao === "fixar") {
      const r = await fixarFigurinha(u.userId, p.data.stickerId, p.data.fixar);
      return r.ok ? Response.json({ ok: true }, { headers }) : Response.json({ erro: r.erro }, { status: 409, headers });
    }
    if (p.data.acao === "vender") {
      const { itens, raridades, pedido, apVisto } = p.data;
      const unicos = itens && new Set(itens.map((i) => i.id)).size === itens.length;
      if (!raridades === !itens || (itens && !unicos)) return Response.json({ erro: "Pedido inválido." }, { status: 400, headers });
      const r = await venderFigurinhas(u.userId, itens ? { pedido, apVisto, itens } : { pedido, apVisto, raridades: [...new Set(raridades!)] });
      return Response.json({ ok: true, ...r.resultado }, { headers });
    }
    const r = await evoluirFigurinha(u.userId, p.data.stickerId, p.data.pedido);
    return Response.json({ ok: true, ...r.resultado }, { headers });
  } catch (e) {
    if (e instanceof ErroEconomia) return Response.json({ erro: e.message, codigo: e.codigo }, { status: e.status, headers });
    console.error(`[pacotes] ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return Response.json({ erro: "Não deu certo agora. Tente de novo." }, { status: 500, headers });
  }
}
