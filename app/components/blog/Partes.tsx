// Partes das páginas do Blog que se repetem: filtros, convite para escrever e o cartão de quem escreveu.
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { BOTAO_MARCA, CARTAO } from "~/components/base";
import { BlogAvatar, quantosPosts } from "~/components/blog";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { PageHeader } from "~/components/PageHeader";
import { FaixaFim } from "~/components/news/FaixaFim";
import { LinhaFiltros } from "~/components/news/Listas";

export const ORDENS = [
  { nome: "Mais recentes", to: "/blog" },
  { nome: "Mais curtidos", to: "/blog?ordem=populares" },
  { nome: "Mais comentados", to: "/blog?ordem=comentados" },
];

export const FiltrosBlog = ({ atual, fixos, categorias }: { atual: string; fixos: { nome: string; to: string }[]; categorias: { name: string; slug: string }[] }) => (
  <LinhaFiltros rotulo="Filtrar posts" atual={atual} fixos={fixos} itens={categorias.map((c) => ({ nome: c.name, to: `/blog/categoria/${c.slug}` }))} aVista={4} />
);

export const ConviteBlog = () => <FaixaFim pacote={false} titulo="Agora é a sua vez de escrever" texto="Crie sua conta grátis e publique aqui sua opinião, sua lista ou aquela teoria que ninguém escuta." />;

/** Tela de escrever e "Meu blog" para quem não entrou. O admin das variáveis não é conta de usuário: usa a prévia pela ficha. */
export function EntrarParaEscrever({ volta, admin }: { volta: string; admin: boolean }) {
  return (
    <PageHeader label="Blog da comunidade" title="Escreva no Blog" intro="Com uma conta grátis você publica opiniões, listas, reviews e teorias, com o seu nome e o seu @. O rascunho fica guardado e você publica quando quiser.">
      <div className="mt-6">
        {admin ? (
          <p>
            Você entrou como administrador, que não é uma conta de usuário. Para escrever por alguém, abra a ficha em <Link to="/admin/users" className="font-semibold text-link underline">Usuários</Link>.
          </p>
        ) : (
          <BotoesConta redirect={volta} className={BOTAO_MARCA} criar="Criar conta grátis" />
        )}
      </div>
    </PageHeader>
  );
}

/** Quem escreveu, depois do texto. */
export function CartaoAutor({ autor: a }: { autor: { name: string; url: string; avatarUrl: string | null; bio: string | null; posts: number } }) {
  return (
    <section aria-labelledby="quem-escreveu" className={`${CARTAO} relative flex items-center gap-4 rounded-3xl p-4 sm:gap-6 sm:p-6`}>
      <BlogAvatar src={a.avatarUrl} name={a.name} size="size-18 sm:size-24" />
      <div className="min-w-0 flex-1">
        <h2 id="quem-escreveu" className="font-display text-xl leading-tight font-bold sm:text-2xl">
          {a.name}
        </h2>
        {a.bio && <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-ink-soft sm:text-[15px]">{a.bio}</p>}
        <Link to={a.url} className="mt-1 inline-flex min-h-11 items-center gap-0.5 font-semibold text-link after:absolute after:inset-0 hover:underline">
          Ver {a.posts > 1 ? `os ${quantosPosts(a.posts)}` : "o blog"} <ChevronRight className="size-4.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
