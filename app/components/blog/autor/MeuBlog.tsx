// "Meu blog" (/blog/dashboard e a prévia do painel): números do autor, abas Publicados · Rascunhos · Escondidos e a lista de posts
// com Editar, Ver, Voltar para rascunho e Apagar. docs/plano-blog-usuarios.md, seção 3.5.
import { useState } from "react";
import { Link } from "react-router";
import { Eye, ExternalLink, Heart, MessageCircle, PenLine, PenSquare } from "lucide-react";
import { Aviso, Botao, Confirmar, Vazio } from "~/components/admin/ui";
import { BOTAO_MARCA } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { blogAuthorUrl, blogUrl } from "~/lib/blog";
import { timeAgo } from "~/lib/format";
import type { AbaBlog, NumerosDoAutor, PostDoAutor } from "~/server/blog/autoria.server";
import { PAGINA } from "~/lib/layout";

type Props = {
  username: string | null;
  numeros: NumerosDoAutor;
  aba: AbaBlog;
  posts: PostDoAutor[];
  /** Base dos links das abas (a própria rota), do editor (sem `?id=`) e endereço que recebe as ações. */
  baseHref: string;
  editorHref: string;
  acao: string;
  agora: string;
};

const n = (v: number) => v.toLocaleString("pt-BR");

export function MeuBlog({ username, numeros, aba, posts, baseHref, editorHref, acao, agora }: Props) {
  const [erro, setErro] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<{ tipo: "rascunho" | "apagar"; post: PostDoAutor } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const now = new Date(agora);
  const abas: { id: AbaBlog; rotulo: string; total: number }[] = [
    { id: "publicados", rotulo: "Publicados", total: numeros.publicados },
    { id: "rascunhos", rotulo: "Rascunhos", total: numeros.rascunhos },
    ...(numeros.escondidos > 0 ? [{ id: "escondidos" as const, rotulo: "Escondidos", total: numeros.escondidos }] : []),
  ];

  async function executar() {
    if (!confirmar) return;
    const { tipo, post } = confirmar;
    setConfirmar(null);
    setOcupado(true);
    setErro(null);
    const f = new FormData();
    f.set("intent", tipo);
    f.set("id", post.id);
    f.set("version", String(post.version));
    try {
      const r = await fetch(acao, { method: "POST", body: f, credentials: "same-origin", headers: { Accept: "application/json" } });
      const j = (await r.json()) as { ok: boolean; erro?: string; conflito?: boolean };
      if (j.ok) window.location.reload();
      else setErro(j.conflito ? "Este post mudou em outra aba. Recarregue a página." : (j.erro ?? "Não foi possível."));
    } catch {
      setErro("Sem conexão. Tente de novo.");
    }
    setOcupado(false);
  }

  const quando = (p: PostDoAutor) => (p.status === "published" && p.publishedAt ? `Publicado ${timeAgo(p.publishedAt, now)}` : `Rascunho, salvo ${timeAgo(p.updatedAt, now)}`);

  return (
    <>
      <PageHeader label="Blog da comunidade" title="Meu blog" intro="O que você publicou, os rascunhos e quantas pessoas leram.">
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link to={editorHref} className={BOTAO_MARCA}>
            <PenSquare className="size-4" aria-hidden /> Escrever post
          </Link>
          {username && (
            <Link to={blogAuthorUrl(username)} className="inline-flex min-h-11 items-center font-semibold text-link hover:underline">
              Ver meu blog público
            </Link>
          )}
        </div>
      </PageHeader>

      <div className={PAGINA}>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Posts publicados", numeros.publicados],
            ["Leituras", numeros.leituras],
            ["Curtidas", numeros.curtidas],
            ["Seguidores", numeros.seguidores],
          ].map(([rotulo, valor]) => (
            <div key={rotulo as string} className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
              <dd className="font-display text-3xl leading-none font-bold tabular-nums">{n(valor as number)}</dd>
              <dt className="mt-1.5 text-[0.8rem] text-ink-soft">{rotulo}</dt>
            </div>
          ))}
        </dl>

        <nav aria-label="Posts" className="mt-8 flex flex-wrap gap-2">
          {abas.map((a) => (
            <Link
              key={a.id}
              to={a.id === "publicados" ? baseHref : `${baseHref}?aba=${a.id}`}
              aria-current={a.id === aba ? "page" : undefined}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${a.id === aba ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}
            >
              {a.rotulo} <span className={a.id === "escondidos" && a.id !== aba ? "font-bold text-brand dark:text-glow" : "opacity-60"}>{a.total}</span>
            </Link>
          ))}
        </nav>

        {erro && (
          <div className="mt-4">
            <Aviso tom="erro">{erro}</Aviso>
          </div>
        )}

        {posts.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-line bg-surface">
            <Vazio
              icone={PenSquare}
              titulo={aba === "publicados" ? "Você ainda não publicou nenhum post" : aba === "rascunhos" ? "Nenhum rascunho" : "Nenhum post escondido"}
              texto="Conte o que achou do último episódio, faça uma lista ou uma teoria."
              acao={
                aba !== "escondidos" ? (
                  <Botao variante="primario" href={editorHref}>
                    Escrever {numeros.publicados + numeros.rascunhos === 0 ? "o primeiro " : "um "}post
                  </Botao>
                ) : undefined
              }
            />
          </div>
        ) : (
          <ul className="mt-6 flex flex-col gap-4">
            {posts.map((p) => (
              <li key={p.id} className="rounded-3xl border border-line bg-surface p-3 shadow-card sm:p-4">
                <div className="flex gap-4 sm:gap-5">
                  {p.capaUrl ? (
                    <img src={p.capaUrl} alt="" loading="lazy" className="aspect-[4/3] w-28 shrink-0 rounded-2xl object-cover sm:w-44" />
                  ) : (
                    <span className="grid aspect-[4/3] w-28 shrink-0 place-items-center rounded-xl bg-sunken text-2xl font-extrabold text-ink-soft/60 sm:w-44" aria-hidden>
                      {p.titulo.trim()[0]?.toUpperCase() ?? "B"}
                    </span>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <h3 className="line-clamp-2 font-sans text-[1.05rem] leading-snug font-semibold sm:text-lg">{p.titulo}</h3>
                    <p className="text-[0.82rem] text-ink-soft">{quando(p)}</p>
                    {p.status === "published" && (
                      <span className="flex items-center gap-3 text-[0.8rem] text-ink-soft">
                        <span className="inline-flex items-center gap-1" title="Leituras">
                          <Eye className="size-3.5" aria-hidden /> {n(p.leituras)}
                        </span>
                        <span className="inline-flex items-center gap-1" title="Curtidas">
                          <Heart className="size-3.5" aria-hidden /> {n(p.curtidas)}
                        </span>
                        <span className="inline-flex items-center gap-1" title="Comentários">
                          <MessageCircle className="size-3.5" aria-hidden /> {n(p.comentarios)}
                        </span>
                      </span>
                    )}
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                      <Link to={`${editorHref}?id=${p.id}`} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[0.85rem] font-semibold hover:bg-sunken sm:h-10">
                        <PenLine className="size-4" aria-hidden /> Editar
                      </Link>
                      {p.status === "published" && !p.hiddenAt && username && (
                        <Link to={blogUrl(username, p.slug)} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[0.85rem] font-semibold hover:bg-sunken sm:h-10">
                          <ExternalLink className="size-4" aria-hidden /> Ver
                        </Link>
                      )}
                      {p.status === "published" && (
                        <button type="button" disabled={ocupado} onClick={() => setConfirmar({ tipo: "rascunho", post: p })} className="h-11 px-2 text-[0.85rem] font-semibold text-ink-soft hover:text-ink sm:h-10">
                          Voltar para rascunho
                        </button>
                      )}
                      <button type="button" disabled={ocupado} onClick={() => setConfirmar({ tipo: "apagar", post: p })} className="h-11 px-2 text-[0.85rem] font-semibold text-brand sm:h-10 dark:text-glow">
                        Apagar
                      </button>
                    </div>
                  </div>
                </div>
                {p.hiddenAt && (
                  <p className="mt-3 rounded-xl bg-warn-soft px-4 py-2.5 text-[0.85rem] text-warn">
                    Escondido pela equipe{p.hiddenReason ? `: ${p.hiddenReason}` : ""}. Edite o texto e peça revisão pelo Contato.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Confirmar
        aberto={confirmar?.tipo === "rascunho"}
        titulo="Voltar para rascunho?"
        texto="O post sai do site e o endereço dele deixa de abrir até você publicar de novo."
        botao="Voltar para rascunho"
        tom="primario"
        onConfirmar={() => void executar()}
        onCancelar={() => setConfirmar(null)}
      />
      <Confirmar
        aberto={confirmar?.tipo === "apagar"}
        titulo="Apagar este post?"
        texto="O post, as reações e os comentários dele são apagados para sempre. Se ele já virou artigo do site, o artigo continua."
        botao="Apagar post"
        onConfirmar={() => void executar()}
        onCancelar={() => setConfirmar(null)}
      />
    </>
  );
}
