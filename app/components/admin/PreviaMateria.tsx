// Prévia de uma matéria (ou de uma versão antiga), no painel e em /publicacoes: o texto desenhado como na página pública.
import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import type { DadosPrevia } from "~/server/admin/posts-previa.server";

export function PreviaMateria({ p, base = "/admin/posts" }: { p: DadosPrevia; base?: string }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warn/40 bg-warn-soft px-4 py-2.5 text-[0.88rem]">
        <p className="font-semibold">
          Prévia{p.daVersao ? " de uma versão antiga" : ""}: {p.status === "published" && !p.daVersao ? "esta matéria está no site" : "isto não está no site"}.
        </p>
        <Link to={`${base}/${p.id}`} className="inline-flex min-h-8 items-center gap-1.5 font-bold underline">
          <ArrowLeft className="size-4" aria-hidden /> Voltar ao editor
        </Link>
      </div>
      <article className="mx-auto mt-6 max-w-[760px]">
        <p className="text-[0.75rem] font-bold tracking-[0.14em] text-brand uppercase dark:text-glow">{p.tipo === "article" ? "Artigo" : "Notícia"}</p>
        <h1 className="mt-2 text-[2.1rem] leading-tight font-display font-bold tracking-[-0.02em]">{p.titulo || "Sem título"}</h1>
        {p.capa && <img src={p.capa} alt="" className="mt-5 aspect-video w-full rounded-2xl object-cover" />}
        {/* o HTML passa por sanitizePostHtml na gravação e de novo aqui */}
        <div className="prose-ap mt-6" dangerouslySetInnerHTML={{ __html: p.html }} />
      </article>
    </div>
  );
}
