// API das Mensagens (/api/mensagens): lista, novidades e páginas da conversa; enviar e marcar como lida. Só para quem tem conta, sem cache.
// Quem não participa recebe 404, como se a conversa não existisse. docs/plano-mensagens.md.
import { z } from "zod";
import type { Route } from "./+types/api.mensagens";
import { exigirUsuario, obterUsuarioLogado } from "~/server/auth/usuario.server";
import { query } from "~/server/db.server";
import { sameOrigin } from "~/server/http.server";
import { apagarMensagem, enviar, limparConversa, marcarLida, responderPedido, silenciar } from "~/server/mensagens/escrita.server";
import { denunciar } from "~/server/mensagens/moderacao.server";
import { bloquear } from "~/server/social/bloqueio.server";
import { contarMensagens, lerConversa, listar, novidades, pessoasPara } from "~/server/mensagens/leitura.server";
import { minhasPecas } from "~/server/feed/feed.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
const naoAchei = () => json({ ok: false, erro: "Conversa não encontrada." }, 404);
const id = z.string().regex(/^[0-9a-f-]{36}$/i);

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "mensagens");
  const u = await obterUsuarioLogado(request);
  if (!u) return json({ ok: false, erro: "Entre na sua conta." }, 401);
  const sp = new URL(request.url).searchParams;
  if (sp.has("pecas")) return json({ ok: true, figurinhas: (await minhasPecas(u.userId)).figurinhas });
  if (sp.has("lista")) return json({ ok: true, ...(await listar(u.userId, await recursosAbertos(request))), contagem: await contarMensagens(u.userId) });
  const pessoas = sp.get("pessoas");
  if (pessoas !== null) return json({ ok: true, pessoas: await pessoasPara(u.userId, pessoas) });
  const conversa = id.safeParse(sp.get("conversa"));
  if (!conversa.success) return naoAchei();
  const antes = Number(sp.get("antes"));
  if (antes > 0) {
    const c = await lerConversa(u.userId, conversa.data, Math.floor(antes), await recursosAbertos(request));
    return c ? json({ ok: true, ...c }) : naoAchei();
  }
  const n = await novidades(u.userId, conversa.data, Math.max(0, Math.floor(Number(sp.get("desde")) || 0)), await recursosAbertos(request));
  return n ? json({ ok: true, ...n }) : naoAchei();
}

const Enviar = z.object({
  conversa: id.optional(),
  para: z.string().max(40).optional(),
  texto: z.string().max(6000),
  envio: id,
  responde: id.optional(),
  figurinha: z.string().max(40).optional(),
  anime: z.coerce.number().int().positive().optional(),
});

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "mensagens");
  if (!sameOrigin(request)) return json({ ok: false, erro: "Origem inválida." }, 403);
  const { userId } = await exigirUsuario(request);
  if (Number(request.headers.get("content-length") ?? 0) > 40_000) return json({ ok: false, erro: "Mensagem grande demais." }, 413);
  const f = await request.formData().catch(() => null);
  if (!f) return json({ ok: false, erro: "Envio inválido." }, 400);
  const intent = f.get("intent");
  if (intent === "lida") {
    const c = id.safeParse(f.get("conversa"));
    if (!c.success) return naoAchei();
    const r = await marcarLida(userId, c.data);
    return r.ok ? json({ ok: true, contagem: await contarMensagens(userId) }) : naoAchei();
  }
  if (intent === "denunciar") {
    const c = id.safeParse(f.get("conversa"));
    const m = id.safeParse(f.get("mensagem"));
    if (!c.success || !m.success) return naoAchei();
    const r = await denunciar(userId, c.data, m.data, String(f.get("motivo") ?? ""), String(f.get("nota") ?? ""));
    if (!r.ok) return json({ ok: false, erro: r.erro }, r.codigo);
    if (f.get("bloquear") === "1") await bloquear(userId, r.outro);
    return json({ ok: true });
  }
  if (["aceitar", "recusar", "apagar", "limpar", "silenciar"].includes(String(intent))) {
    const c = id.safeParse(f.get("conversa"));
    if (!c.success) return naoAchei();
    let r;
    if (intent === "aceitar" || intent === "recusar") r = await responderPedido(userId, c.data, intent === "aceitar");
    else if (intent === "limpar") r = await limparConversa(userId, c.data);
    else if (intent === "silenciar") r = await silenciar(userId, c.data, f.get("sim") === "1");
    else {
      const m = id.safeParse(f.get("mensagem"));
      if (!m.success) return naoAchei();
      r = await apagarMensagem(userId, c.data, m.data);
    }
    return r.ok ? json({ ok: true }) : json({ ok: false, erro: r.erro }, r.codigo);
  }
  if (intent !== "enviar") return json({ ok: false, erro: "Ação desconhecida." }, 400);
  const p = Enviar.safeParse(Object.fromEntries([...f.entries()].filter(([k, v]) => k === "texto" || (typeof v === "string" && v !== ""))));
  if (!p.success) return json({ ok: false, erro: "Pedido inválido." }, 400);
  const d = p.data;
  // O navegador só conhece o @: o id da pessoa fica no servidor.
  let para: string | undefined;
  if (!d.conversa && d.para) para = (await query<{ id: string }>("SELECT id FROM profiles WHERE username = ?", [d.para.toLowerCase()]))[0]?.id;
  const r = await enviar(userId, { conversa: d.conversa, para, texto: d.texto, envio: d.envio, responde: d.responde, figurinha: d.figurinha, anime: d.anime });
  return r.ok ? json(r) : json({ ok: false, erro: r.erro, ...(r.motivo ? { motivo: r.motivo } : {}) }, r.codigo);
}
