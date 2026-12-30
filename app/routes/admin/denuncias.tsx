// Denúncias (/admin/denuncias), só leitura: fila aberta de todos os tipos. Os posts do blog se resolvem em Blog dos usuários → Denunciados.
import { Link } from "react-router";
import type { Route } from "./+types/denuncias";
import { Cabecalho, Cartao, Numero, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { denunciasAbertas } from "~/server/admin/painel-leitura.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Denúncias");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return denunciasAbertas();
}

const dh = (s: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const TIPO: Record<string, string> = { blog_post: "Post do blog", quarto: "Quarto", post_comment: "Comentário", feed_post: "Publicação do Feed", mensagem: "Mensagem" };
const MOTIVO: Record<string, string> = { ofensivo: "Ofensivo ou ódio", menor: "Risco a menor de idade", assedio: "Assédio ou insistência", spam: "Spam", spoiler: "Spoiler sem aviso", copia: "Cópia de outro autor", curtidas: "Abuso de curtidas", outro: "Outro" };
const ONDE: Record<string, string> = { blog_post: "/admin/blog?aba=denunciados", post_comment: "/admin/comentarios?aba=denunciados", feed_post: "/admin/feed?aba=denunciadas", mensagem: "/admin/mensagens" };

export default function Denuncias({ loaderData: d }: Route.ComponentProps) {
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Denúncias" desc="Fila aberta. Cada tipo se resolve na própria tela: toque no tipo para ir até lá." />
      <div className="grid grid-cols-2 gap-3">
        <Numero rotulo="Abertas" valor={d.linhas.length} />
        <Numero rotulo="Já tratadas" valor={d.resolvidas} />
      </div>
      <Cartao>
        <Tabela
          colunas={[{ rotulo: "Tipo" }, { rotulo: "Motivo" }, { rotulo: "Nota" }, { rotulo: "Quando" }]}
          linhas={d.linhas.map((l) => [
            ONDE[l.target_type] ? (
              <Link key={l.id} to={ONDE[l.target_type]} className="font-semibold underline">
                {TIPO[l.target_type]}
              </Link>
            ) : (
              TIPO[l.target_type] ?? l.target_type
            ),
            MOTIVO[l.reason] ?? l.reason,
            l.note ?? "—",
            dh(l.created_at),
          ])}
          vazio={<Vazio titulo="Nenhuma denúncia aberta" texto="Quando alguém denunciar um post, ele aparece aqui." />}
        />
      </Cartao>
    </div>
  );
}
