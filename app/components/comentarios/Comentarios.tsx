// Seção de comentários da matéria. Fatia 2: leitura (comentários do site antigo e, depois, os novos). O campo de comentar chega na fatia 4,
// atrás do sistema "Comentários" (desligado: a faixa abaixo explica que está fechado).
import { MessageCircle } from "lucide-react";
import { REGRAS_COMENTARIO } from "~/lib/comentarios-regras";
import { ItemComentario, type ComentarioComAgo } from "./ItemComentario";

export type ListaComAgo = { total: number; raizes: (ComentarioComAgo & { respostas: ComentarioComAgo[] })[] };

function Conversa({ c }: { c: ListaComAgo["raizes"][number] }) {
  return (
    <li id={`c-${c.id}`} className="scroll-mt-24">
      <ItemComentario c={c} />
      {c.respostas.length > 0 && (
        <ul className="mt-4 ml-3 flex flex-col gap-4 border-l-2 border-line pl-3 sm:ml-6 sm:pl-5">
          {c.respostas.map((r) => (
            <li key={r.id} id={`c-${r.id}`} className="scroll-mt-24">
              <ItemComentario c={r} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function Comentarios({ lista }: { lista: ListaComAgo }) {
  const { total, raizes } = lista;
  const visiveis = REGRAS_COMENTARIO.visiveis;
  return (
    <section id="comentarios" aria-labelledby="comentarios-titulo" className="mt-14 scroll-mt-24">
      <h2 id="comentarios-titulo" className="flex items-center gap-2 font-display text-2xl font-bold">
        <MessageCircle className="size-6 text-brand" aria-hidden />
        {total === 0 ? "Comentários" : total === 1 ? "1 comentário" : `${total} comentários`}
      </h2>
      <div className="mt-4 rounded-2xl border border-line bg-surface p-4 shadow-card">
        <p className="text-[0.92rem] text-ink-soft">Os comentários estão fechados por enquanto.{total > 0 && " Os comentários abaixo vieram do site anterior."}</p>
      </div>
      {total > 0 && (
        <>
          <ul className="mt-6 flex flex-col gap-6">{raizes.slice(0, visiveis).map((c) => <Conversa key={c.id} c={c} />)}</ul>
          {/* os demais ficam recolhidos (sem JavaScript funciona: é um <details>); a página não vira uma lista sem fim no celular */}
          {raizes.length > visiveis && (
            <details className="group mt-6">
              <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-surface px-4 text-[0.9rem] font-bold hover:bg-sunken group-open:hidden">
                Ver todos os {total} comentários
              </summary>
              <ul className="flex flex-col gap-6">{raizes.slice(visiveis).map((c) => <Conversa key={c.id} c={c} />)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
