// Comentários do post do Blog.
import { formatDate } from "~/lib/format";
import type { Labeled } from "~/lib/sidebar";
import type { CommentItem } from "~/server/content/posts.server";
import { Avatar } from "./sidebar";

export type { Labeled };

/** Comentários do BLOG (só leitura por enquanto). Os das matérias (notícias e artigos) estão em components/comentarios/. */
export function Comments({ items }: { items: (Labeled<CommentItem> & { replies: Labeled<CommentItem>[] })[] }) {
  const total = items.reduce((n, c) => n + 1 + c.replies.length, 0);
  if (!total) return null;
  return (
    <section id="comentarios" aria-labelledby="comentarios-titulo" className="mt-4 scroll-mt-24">
      <h2 id="comentarios-titulo" className="font-display text-2xl font-bold">
        {total === 1 ? "1 comentário" : `${total} comentários`}
      </h2>
      {total > 0 && (
        <>
          <ul className="mt-6 flex flex-col gap-6">{items.slice(0, VISIVEIS).map((c) => <Comentario key={c.id} c={c} />)}</ul>
          {/* os demais ficam recolhidos (sem JavaScript funciona: é um <details>); a página não vira uma lista sem fim no celular */}
          {items.length > VISIVEIS && (
            <details className="group mt-6">
              <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-surface px-4 text-[0.9rem] font-bold hover:bg-sunken group-open:hidden">
                Ver todos os {total} comentários
              </summary>
              <ul className="flex flex-col gap-6">{items.slice(VISIVEIS).map((c) => <Comentario key={c.id} c={c} />)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}

const VISIVEIS = 3;

function Comentario({ c }: { c: Labeled<CommentItem> & { replies: Labeled<CommentItem>[] } }) {
  return (
    <li>
      <CommentBody c={c} />
      {c.replies.length > 0 && (
        <ul className="mt-4 ml-6 flex flex-col gap-4 border-l-2 border-line pl-5">
          {c.replies.map((r) => (
            <li key={r.id}>
              <CommentBody c={r} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function CommentBody({ c }: { c: Labeled<CommentItem> }) {
  return (
    <div className="flex gap-3">
      <Avatar src={c.author.avatar} name={c.author.name} size="size-10" />
      <div className="min-w-0">
        <p className="text-[0.9rem]">
          <span className="font-bold">{c.author.name}</span> <span className="text-ink-soft">@{c.author.slug}</span>{" "}
          <time className="text-ink-soft" dateTime={c.createdAt} title={formatDate(c.createdAt)}>
            {c.ago}
          </time>
        </p>
        <p className="mt-1 whitespace-pre-line text-[0.95rem] leading-relaxed">{c.content}</p>
      </div>
    </div>
  );
}
