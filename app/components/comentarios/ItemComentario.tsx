// Um comentário (versão estática, igual para todos: o HTML da matéria é público e fica em cache). As ações de quem está logado
// (curtir, responder, editar, apagar) entram na fatia 4, desenhadas no navegador.
import { Link } from "react-router";
import { Heart } from "lucide-react";
import { Avatar } from "~/components/sidebar";
import { formatDate } from "~/lib/format";
import type { ComentarioItem } from "~/server/comentarios/leitura.server";

export type ComentarioComAgo = ComentarioItem & { ago: string };

function Placeholder({ estado }: { estado: ComentarioItem["estado"] }) {
  return (
    <div className="flex items-center gap-3">
      <span className="size-10 shrink-0 rounded-full bg-sunken" aria-hidden />
      <p className="text-[0.9rem] text-ink-soft italic">{estado === "oculto" ? "Comentário removido pela moderação" : "Comentário apagado"}</p>
    </div>
  );
}

export function ItemComentario({ c }: { c: ComentarioComAgo }) {
  if (c.estado !== "ok" || !c.autor) return <Placeholder estado={c.estado} />;
  const a = c.autor;
  const avatar = <Avatar src={a.avatar} name={a.nome} size="size-10" />;
  return (
    <div className="flex gap-3">
      {a.link ? (
        <Link to={a.link} className="shrink-0" aria-label={`Perfil de ${a.nome}`}>
          {avatar}
        </Link>
      ) : (
        <span className="shrink-0">{avatar}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[0.9rem]">
          {a.link ? (
            <Link to={a.link} className="font-bold hover:underline">
              {a.nome}
            </Link>
          ) : (
            <span className="font-bold">{a.nome}</span>
          )}{" "}
          {a.username && <span className="text-ink-soft">@{a.username}</span>}
          {a.nivel !== null && <span className="ml-1 rounded-full bg-sunken px-1.5 py-0.5 text-[0.7rem] font-bold text-ink-soft">Nv. {a.nivel}</span>}
          <span className="text-ink-soft"> · </span>
          <time className="text-ink-soft" dateTime={c.criadoEm} title={formatDate(c.criadoEm)}>
            {c.ago}
          </time>
          {c.editado && <span className="text-ink-soft"> · editado</span>}
        </p>
        <p className="mt-1 text-[0.95rem] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{c.texto}</p>
        {c.curtidas > 0 && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-ink-soft tabular-nums">
            <Heart className="size-4" aria-hidden /> {c.curtidas}
            <span className="sr-only">{c.curtidas === 1 ? "curtida" : "curtidas"}</span>
          </p>
        )}
      </div>
    </div>
  );
}
