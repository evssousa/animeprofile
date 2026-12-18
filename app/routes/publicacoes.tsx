// "Criar publicação" (/publicacoes): as notícias e os artigos da conta logada, dentro do site. A mesma tela de /admin/posts, mas o dono
// vem sempre da sessão. Papel "author" (ficha do usuário no painel) ou admin. Sempre noindex e sem cache (server-app.js).
import { BookOpen, Newspaper } from "lucide-react";
import type { Route } from "./+types/publicacoes";
import { TelaPosts } from "~/components/admin/TelaPosts";
import { Botao } from "~/components/admin/ui";
import { Pagina } from "~/components/layout/Pagina";
import { PageHeader } from "~/components/PageHeader";
import { acaoDaLista } from "~/server/admin/posts-acoes.server";
import { lerFiltros, listarPostsDoAutor } from "~/server/admin/posts.server";
import { requireAutor } from "~/server/auth/viewer.server";

export const meta = () => [{ title: "Criar publicação | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  const v = await requireAutor(request);
  const filtros = { ...lerFiltros(new URL(request.url).searchParams), origem: "" as const, autor: "" };
  try {
    return { erro: false as const, filtros, lista: await listarPostsDoAutor(filtros, v.id) };
  } catch (e) {
    console.error(`[publicacoes] não consegui listar: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true as const };
  }
}

export async function action({ request }: Route.ActionArgs) {
  const v = await requireAutor(request);
  return acaoDaLista(await request.formData(), v.id);
}

export default function Publicacoes({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <>
      <PageHeader title="Criar" destaque="publicação" intro="Escreva notícias e artigos e acompanhe os que você já fez.">
        <div className="mt-5 flex flex-wrap gap-2">
          <Botao href="/publicacoes/novo" variante="primario" icone={Newspaper}>
            Nova notícia
          </Botao>
          <Botao href="/publicacoes/novo?tipo=article" icone={BookOpen}>
            Novo artigo
          </Botao>
        </div>
      </PageHeader>
      <Pagina semTopo>
        <TelaPosts dados={loaderData} resposta={actionData} base="/publicacoes" doAutor cabecalho={<h2 className="text-[1.2rem] font-bold">Minhas publicações</h2>} />
      </Pagina>
    </>
  );
}
