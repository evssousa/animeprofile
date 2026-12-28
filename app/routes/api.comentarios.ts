// API dos comentários das matérias (/api/comentarios). Só usuário logado; sem cache (o /api já é no-store). Com o sistema "Comentários"
// desligado nada disto responde (404). O usuário vem sempre da sessão. docs/plano-comentarios-materias.md, fatia 3.
import { z } from "zod";
import type { Route } from "./+types/api.comentarios";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { hash16 } from "~/server/auth/senha.server";
import { apagar, comentar, curtir, editar, estadoDoLeitor, reportar, type Falha } from "~/server/comentarios/escrita.server";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { clientIp } from "~/server/http.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "Cache-Control": "no-store" } });
const falha = (f: Falha) => json({ ok: false, erro: f.erro, ...(f.motivo ? { motivo: f.motivo } : {}) }, f.codigo);
const id = z.string().regex(/^[0-9a-f-]{36}$/i);

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "comentarios");
  const u = await exigirUsuario(request);
  const post = id.safeParse(new URL(request.url).searchParams.get("post"));
  if (!post.success) return json({ ok: false, erro: "Matéria inválida." }, 400);
  const [lista, eu] = await Promise.all([comentariosDaMateria(post.data, await recursosAbertos(request), u.userId), estadoDoLeitor(u.userId, post.data)]);
  return json({ ok: true, lista, eu });
}

const esquemas = {
  comentar: z.object({ post: id, texto: z.string().max(5000), pai: id.optional() }),
  editar: z.object({ id, texto: z.string().max(5000) }),
  apagar: z.object({ id }),
  curtir: z.object({ id, ligar: z.enum(["1", "0"]) }),
  reportar: z.object({ id, motivo: z.string().max(16), nota: z.string().max(300).optional() }),
};

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "comentarios");
  const u = await exigirUsuario(request);
  const f = Object.fromEntries((await request.formData()).entries());
  const intent = String(f.intent ?? "") as keyof typeof esquemas;
  const esquema = esquemas[intent];
  if (!esquema) return json({ ok: false, erro: "Ação desconhecida." }, 400);
  const p = esquema.safeParse({ ...f, pai: f.pai || undefined });
  if (!p.success) return json({ ok: false, erro: "Pedido inválido." }, 400);
  const d = p.data as Record<string, string>;
  if (intent === "comentar") {
    const r = await comentar(u.userId, { postId: d.post, texto: d.texto, paiId: d.pai ?? null }, hash16(clientIp(request) || "local"), new Date(), await recursosAbertos(request));
    return r.ok ? json({ ok: true, item: r.item }) : falha(r);
  }
  if (intent === "editar") {
    const r = await editar(u.userId, d.id, d.texto, new Date(), await recursosAbertos(request));
    return r.ok ? json({ ok: true, item: r.item }) : falha(r);
  }
  if (intent === "apagar") {
    const r = await apagar(u.userId, d.id);
    return r.ok ? json({ ok: true }) : falha(r);
  }
  if (intent === "reportar") {
    const r = await reportar(u.userId, d.id, d.motivo, d.nota);
    return r.ok ? json({ ok: true }) : falha(r);
  }
  const r = await curtir(u.userId, d.id, d.ligar === "1");
  return r.ok ? json({ ok: true, curtiu: r.curtiu, curtidas: r.curtidas }) : falha(r);
}
