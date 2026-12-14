// Categorias e tags (/admin/categories), só leitura: quantas matérias cada uma tem. Para trocar, use o editor de Posts.
import { Link } from "react-router";
import type { Route } from "./+types/categorias";
import { Aviso, Cabecalho, Cartao, Numero, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { categoriasETags } from "~/server/admin/painel-leitura.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Categorias e tags");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return categoriasETags();
}

export default function Categorias({ loaderData: d }: Route.ComponentProps) {
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Categorias e tags" desc="Como as matérias estão organizadas. Só leitura." />
      <div className="grid grid-cols-3 gap-3">
        <Numero rotulo="Categorias" valor={d.categorias.length} />
        <Numero rotulo="Tags" valor={d.totalTags} />
        <Numero rotulo="Tags sem uso" valor={d.semUso} />
      </div>
      <Cartao titulo="Categorias">
        <Tabela
          colunas={[{ rotulo: "Nome" }, { rotulo: "Tipo" }, { rotulo: "Matérias", alinhar: "dir" }]}
          linhas={d.categorias.map((c) => [<Link key={c.slug} to={`/categoria/${c.slug}`} className="font-semibold underline">{c.name}</Link>, c.kind === "news" ? "Notícias" : c.kind === "publi" ? "Publicidade" : "Artigos", Number(c.n)])}
          vazio={<Vazio titulo="Nenhuma categoria" />}
        />
      </Cartao>
      <Cartao titulo="Tags mais usadas (60)">
        <Tabela colunas={[{ rotulo: "Tag" }, { rotulo: "Matérias", alinhar: "dir" }]} linhas={d.tags.map((t) => [<Link key={t.slug} to={`/tag/${t.slug}`} className="font-semibold underline">{t.name}</Link>, Number(t.n)])} vazio={<Vazio titulo="Nenhuma tag" />} />
      </Cartao>
      <Aviso tom="info">Para trocar a categoria ou as tags de uma matéria, abra a matéria em Posts.</Aviso>
    </div>
  );
}
