// Ações do leitor do blog (/api/blog/leitor): GET devolve o estado de quem está logado neste post (curtiu, salvou, segue); POST curte, salva,
// segue ou denuncia. Só usuário logado (login ainda fechado: 403). Sem cache (o /api já é no-store). docs/plano-blog-usuarios.md, fatia F.
import type { Route } from "./+types/api.blog-leitor";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { alternar, denunciarPost, estadoDoLeitor } from "~/server/blog/leitor.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "Cache-Control": "no-store" } });

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "blog");
  const u = await exigirUsuario(request);
  const post = new URL(request.url).searchParams.get("post") ?? "";
  const estado = await estadoDoLeitor(u.userId, post);
  return estado ? json({ ok: true, estado }) : json({ ok: false, erro: "Post não encontrado." }, 404);
}

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "blog");
  const u = await exigirUsuario(request);
  const f = await request.formData();
  const post = String(f.get("post") ?? "");
  const intent = String(f.get("intent") ?? "");
  if (intent === "denunciar") {
    const r = await denunciarPost(u.userId, post, String(f.get("motivo") ?? ""), String(f.get("nota") ?? ""));
    return r.ok ? json({ ok: true }) : json(r, 400);
  }
  if (intent !== "curtir" && intent !== "salvar" && intent !== "seguir") return json({ ok: false, erro: "Ação desconhecida." }, 400);
  const r = await alternar(u.userId, post, intent, f.get("ligar") === "1");
  return r.ok ? json(r) : json(r, 400);
}
