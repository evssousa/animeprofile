// Salvos (/salvos): as notícias, artigos e posts de blog que a pessoa guardou. Só para quem está logado.
import { data, Form, Link, redirect } from "react-router";
import { Bookmark, X } from "lucide-react";
import type { Route } from "./+types/salvos";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { sameOrigin } from "~/server/http.server";
import { listarSalvos, removerSalvo } from "~/server/perfil/salvos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA } from "~/lib/layout";

export const meta = () => [{ title: "Salvos | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "salvos");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/salvos");
  return { itens: await listarSalvos(u.userId) };
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "salvos");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/salvos");
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const f = await request.formData();
  await removerSalvo(u.userId, String(f.get("tipo") ?? ""), String(f.get("id") ?? ""));
  return { ok: true };
}

export default function Salvos({ loaderData }: Route.ComponentProps) {
  const { itens } = loaderData;
  return (
    <div className={PAGINA}>
      <h1 className="flex items-center gap-2 text-[1.75rem] font-extrabold">
        <Bookmark className="size-6 text-brand" aria-hidden /> Salvos
      </h1>
      {itens.length === 0 ? (
        <div className="mt-6 rounded-[14px] border border-line bg-surface p-6 text-center">
          <p className="font-semibold">Você ainda não salvou nada.</p>
          <p className="mt-1 text-[0.9rem] text-ink-soft">Use o botão “Salvar” nas notícias, artigos e posts do blog para guardar aqui.</p>
          <Link to="/noticias" className="mt-4 inline-flex h-11 items-center rounded-full bg-brand px-5 font-bold text-brand-ink">
            Ver notícias
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {itens.map((i) => (
            <li key={`${i.tipo}-${i.id}`} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3">
              <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-sunken">{i.imagem && <img src={i.imagem} alt="" loading="lazy" className="size-full object-cover" />}</div>
              <div className="min-w-0 flex-1">
                <Link to={i.url} className="line-clamp-2 font-semibold hover:underline">
                  {i.titulo}
                </Link>
                <p className="text-[0.8rem] text-ink-soft">{i.tipo === "blog" ? "Blog" : "Matéria"}</p>
              </div>
              <Form method="post">
                <input type="hidden" name="tipo" value={i.tipo} />
                <input type="hidden" name="id" value={i.id} />
                <button type="submit" aria-label={`Tirar “${i.titulo}” dos salvos`} className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-sunken">
                  <X className="size-5" aria-hidden />
                </button>
              </Form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
