// Quarto Otaku de quem está logado, para páginas cacheáveis (perfil público): GET /api/eu/quarto[?de=<@>] devolve o meu
// boneco (para a cena da interação), quantas interações novas e se curti o quarto de <@>; ?laco=<@> devolve o laço com a pessoa. POST: interagir, curtir, descurtir.
// docs/plano-quarto-otaku-social.md.
import { z } from "zod";
import type { Route } from "./+types/api.eu-quarto";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { query } from "~/server/db.server";
import { sameOrigin } from "~/server/http.server";
import { obterBonecoDoUsuario } from "~/server/mundo/avatares.server";
import { vestiveisDoLook } from "~/server/mundo/editor-lugar.server";
import { bonecoPublico, contarNovas, enviarInteracao, interacoesRecebidas, lacoCom } from "~/server/mundo/interacoes.server";
import { curtir, descurtir } from "~/server/mundo/social.server";
import { abrirBau } from "~/server/mundo/rodada.server";
import { escolhaDeNakamas, fixarNakamas } from "~/server/mundo/nakamas.server";
import { abertoParaConta } from "~/server/missoes/catalogo.server";
import { sugestoesPara } from "~/server/social/sugestoes.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const USERNAME = /^[A-Za-z0-9_.-]{1,40}$/;

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "quarto");
  const busca = new URL(request.url).searchParams;
  // ?boneco=<@>: o boneco público de alguém (para repetir a cena de uma interação recebida).
  const de2 = busca.get("boneco");
  if (de2) {
    const b = USERNAME.test(de2) ? await bonecoPublico(de2) : null;
    return Response.json(b ? { ok: true, boneco: b } : { ok: false }, { status: b ? 200 : 404, headers: HEADERS });
  }
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false }, { headers: HEADERS });
  // ?nakamas=1: os meus laços no nível máximo, para escolher os do perfil
  if (busca.get("nakamas")) return Response.json({ ok: true, ...(await escolhaDeNakamas(u.userId)) }, { headers: HEADERS });
  // ?recebidas=1: quem passou pelo meu quarto (aba Quarto do próprio perfil)
  if (busca.get("recebidas")) return Response.json({ ok: true, recebidas: await interacoesRecebidas(u.userId, 4) }, { headers: HEADERS });
  // ?laco=<@>: o meu laço com essa pessoa (janela de interação)
  const comQuem = busca.get("laco");
  if (comQuem) return Response.json({ ok: true, laco: USERNAME.test(comQuem) ? await lacoCom(u.userId, comQuem) : null }, { headers: HEADERS });
  // ?conhecer=1: pessoas para conhecer (a página /quartos é igual para todos e não lê a sessão)
  if (busca.get("conhecer")) {
    const pessoas = (await abertoParaConta(u.userId, "amigos")) ? await sugestoesPara(u.userId) : [];
    return Response.json({ ok: true, pessoas: pessoas.map(({ nome, username, retrato, motivo }) => ({ nome, username, retrato, motivo, relacao: motivo === "Te segue" ? "te_segue" : "nenhuma" })) }, { headers: HEADERS });
  }
  const de = busca.get("de");
  const boneco = await obterBonecoDoUsuario(u.userId);
  const [vestiveis, novas, curtiu] = await Promise.all([
    vestiveisDoLook(boneco.look),
    contarNovas(u.userId),
    de && USERNAME.test(de)
      ? query<{ n: number }>(
          "SELECT 1 AS n FROM place_likes pl JOIN places p ON p.id = pl.place_id AND p.kind = 'quarto' JOIN profiles pr ON pr.id = p.user_id WHERE pr.username = ? AND pl.user_id = ? LIMIT 1",
          [de, u.userId],
        )
      : Promise.resolve([]),
  ]);
  return Response.json(
    { logado: true, username: u.username, nome: u.nome, boneco: { look: boneco.look, vestiveis, padrao: boneco.version === 0 }, novas, curtiu: curtiu.length > 0 },
    { headers: HEADERS },
  );
}

const Pedido = z.discriminatedUnion("intent", [
  z.object({ intent: z.literal("interagir"), para: z.string().regex(USERNAME), tipo: z.string().max(16) }),
  z.object({ intent: z.enum(["curtir", "descurtir"]), para: z.string().regex(USERNAME) }),
  z.object({ intent: z.literal("abrir_bau") }),
  z.object({ intent: z.literal("fixar_nakamas"), para: z.string().max(130) }),
]);

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "quarto");
  if (!sameOrigin(request)) return Response.json({ ok: false, erro: "Origem inválida." }, { status: 403, headers: HEADERS });
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ ok: false, erro: "Entre para interagir." }, { status: 401, headers: HEADERS });
  const p = Pedido.safeParse(Object.fromEntries(await request.formData()));
  if (!p.success) return Response.json({ ok: false, erro: "Pedido inválido." }, { status: 400, headers: HEADERS });
  try {
    if (p.data.intent === "abrir_bau") {
      const r = await abrirBau(u.userId);
      return Response.json(r, { status: r.ok ? 200 : 409, headers: HEADERS });
    }
    if (p.data.intent === "fixar_nakamas") {
      const r = await fixarNakamas(u.userId, p.data.para.split(",").filter((x) => USERNAME.test(x)));
      return Response.json(r, { status: r.ok ? 200 : 409, headers: HEADERS });
    }
    if (p.data.intent === "interagir") {
      const r = await enviarInteracao(u.userId, p.data.para, p.data.tipo);
      return Response.json(r, { status: r.ok ? 200 : 409, headers: HEADERS });
    }
    const r = p.data.intent === "curtir" ? await curtir(p.data.para, u.userId) : await descurtir(p.data.para, u.userId);
    return Response.json(r, { status: r.ok ? 200 : 409, headers: HEADERS });
  } catch (e) {
    console.error(`[quarto] /api/eu/quarto ${p.data.intent}: ${String((e as Error)?.message ?? e).slice(0, 160)}`);
    return Response.json({ ok: false, erro: "Não deu agora. Tente de novo." }, { status: 500, headers: HEADERS });
  }
}
