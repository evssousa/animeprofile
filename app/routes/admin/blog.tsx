// Moderação do blog dos usuários (/admin/blog): números, abas (Publicados · Podem virar artigo · Já são artigo · Escondidos · Rascunhos), busca,
// ordem e as ações da equipe (tornar artigo, destacar, esconder, reexibir, voltar para rascunho, apagar), todas no log. docs/plano-blog-usuarios.md, 3.8.
import { useState } from "react";
import { Form, Link, redirect, useFetcher, useSearchParams } from "react-router";
import { Award, ExternalLink, Eye, Heart, MessageCircle, Search, Star } from "lucide-react";
import type { Route } from "./+types/blog";
import { Abas, Aviso, Botao, Cabecalho, Confirmar, Numero, Selo, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { blogUrl } from "~/lib/blog";
import { ROTULO_DENUNCIA } from "~/lib/blog-regras";
import { requireAdmin } from "~/server/auth/viewer.server";
import { resolverDenuncias } from "~/server/blog/leitor.server";
import { apagarComoEquipe, destacar, esconder, listarBlogAdmin, numerosBlogAdmin, promoverAArtigo, reexibir, voltarRascunho, type AbaAdmin, type OrdemAdmin, type PostAdmin } from "~/server/admin/blog-admin.server";

export const meta = () => adminMeta("Blog dos usuários");

const ABAS: AbaAdmin[] = ["publicados", "podem", "artigo", "escondidos", "rascunhos", "denunciados"];
const ORDENS: Record<OrdemAdmin, string> = { recentes: "Mais recentes", qualidade: "Maior qualidade", leituras: "Mais lidos" };

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const sp = new URL(request.url).searchParams;
  const aba = (ABAS as string[]).includes(sp.get("aba") ?? "") ? (sp.get("aba") as AbaAdmin) : "publicados";
  const ordem = (["recentes", "qualidade", "leituras"] as string[]).includes(sp.get("ordem") ?? "") ? (sp.get("ordem") as OrdemAdmin) : "recentes";
  const q = (sp.get("q") ?? "").slice(0, 60);
  const [numeros, posts] = await Promise.all([numerosBlogAdmin(), listarBlogAdmin({ aba, ordem, q })]);
  return { numeros, posts, aba, ordem, q };
}

type Resp = { ok: boolean; msg: string };

export async function action({ request }: Route.ActionArgs): Promise<Resp | Response> {
  const viewer = await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  const id = String(f.get("id") ?? "");
  const motivo = String(f.get("motivo") ?? "");
  const por = viewer.id;
  let r;
  switch (intent) {
    case "esconder":
      r = await esconder(id, motivo, por);
      break;
    case "reexibir":
      r = await reexibir(id, por);
      break;
    case "rascunho":
      r = await voltarRascunho(id, motivo, por);
      break;
    case "apagar":
      r = await apagarComoEquipe(id, motivo, por);
      break;
    case "destacar":
      r = await destacar(id, f.get("ligar") === "1", por);
      break;
    case "resolver":
    case "descartar": {
      const n = await resolverDenuncias(id, intent === "resolver" ? "resolvida" : "descartada", por);
      return n ? { ok: true, msg: "Feito." } : { ok: false, msg: "Nenhuma denúncia aberta neste post." };
    }
    case "artigo":
      r = await promoverAArtigo(id, por);
      if (r.ok && r.artigoId) return redirect(`/admin/posts/${r.artigoId}`);
      break;
    default:
      return { ok: false, msg: "Ação desconhecida." };
  }
  console.log(`[blog] moderação ${intent} ${id.slice(0, 8)} por ${por.slice(0, 8)}: ${r.ok ? "ok" : r.erro}`);
  return r.ok ? { ok: true, msg: "Feito." } : { ok: false, msg: r.erro };
}

const n = (v: number) => v.toLocaleString("pt-BR");

function Linha({ p, onAcao }: { p: PostAdmin; onAcao: (tipo: "esconder" | "rascunho" | "apagar", p: PostAdmin) => void }) {
  const f = useFetcher<Resp>();
  const ocupado = f.state !== "idle";
  const enviar = (intent: string, extra: Record<string, string> = {}) => f.submit({ intent, id: p.id, ...extra }, { method: "post" });
  const cor = p.qualidade >= 70 ? "text-ok" : p.qualidade >= 40 ? "text-warn" : "text-ink-soft";
  return (
    <li className="rounded-2xl border border-line bg-surface shadow-card p-3 sm:p-4">
      <div className="flex gap-4">
        {p.capaUrl ? <img src={p.capaUrl} alt="" loading="lazy" className="h-16 w-24 shrink-0 rounded-lg object-cover" /> : <span className="grid h-16 w-24 shrink-0 place-items-center rounded-lg bg-sunken text-xl font-display font-bold text-ink-soft/60" aria-hidden>{p.titulo.trim()[0]?.toUpperCase() ?? "B"}</span>}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 text-[1rem] leading-snug font-display font-bold [overflow-wrap:anywhere]">{p.titulo}</h3>
            {p.status === "draft" && <Selo>Rascunho</Selo>}
            {p.hiddenAt && <Selo tom="aviso">Escondido</Selo>}
            {p.promovidoPara && <Selo tom="ok">Artigo</Selo>}
            {p.featuredAt && <Selo tom="info">Destaque</Selo>}
            {p.denuncias.length > 0 && <Selo tom="erro">{p.denuncias.length} {p.denuncias.length === 1 ? "denúncia" : "denúncias"}</Selo>}
          </div>
          <p className="mt-1 text-[0.82rem] text-ink-soft">
            <Link to={`/admin/users/${p.autor.id}`} className="font-semibold hover:underline">{p.autor.nome}</Link> (@{p.autor.slug}) · {p.publishedAt ? new Date(p.publishedAt).toLocaleDateString("pt-BR") : "não publicado"}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8rem] text-ink-soft">
            <span className="inline-flex items-center gap-1"><Eye className="size-3.5" aria-hidden /> {n(p.leituras)}</span>
            <span className="inline-flex items-center gap-1"><Heart className="size-3.5" aria-hidden /> {n(p.curtidas)}</span>
            <span className="inline-flex items-center gap-1"><MessageCircle className="size-3.5" aria-hidden /> {n(p.comentarios)}</span>
            <span className={`font-semibold ${cor}`}>Qualidade {p.qualidade}</span>
          </p>
          {p.hiddenReason && <p className="mt-2 text-[0.82rem] text-warn">Motivo: {p.hiddenReason}</p>}
          {p.denuncias.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1 rounded-lg bg-brand-soft p-3 text-[0.82rem]" aria-label="Denúncias abertas">
              {p.denuncias.map((x, i) => (
                <li key={i}>
                  <b>{ROTULO_DENUNCIA[x.motivo as keyof typeof ROTULO_DENUNCIA] ?? x.motivo}</b>
                  {x.nota ? `: ${x.nota}` : ""} <span className="text-ink-soft">· {new Date(x.quando).toLocaleDateString("pt-BR")}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {p.status === "published" && !p.hiddenAt && (
          <Botao variante="fantasma" href={blogUrl(p.autor.slug, p.slug)} icone={ExternalLink}>Ver</Botao>
        )}
        {p.status === "published" && !p.hiddenAt && !p.promovidoPara && (
          <Botao icone={Award} ocupado={ocupado} onClick={() => enviar("artigo")}>Tornar artigo</Botao>
        )}
        {p.status === "published" && !p.hiddenAt && (
          <Botao variante="fantasma" icone={Star} ocupado={ocupado} onClick={() => enviar("destacar", { ligar: p.featuredAt ? "0" : "1" })}>{p.featuredAt ? "Tirar destaque" : "Destacar"}</Botao>
        )}
        {p.denuncias.length > 0 && (
          <>
            <Botao variante="fantasma" ocupado={ocupado} onClick={() => enviar("resolver")}>Resolver denúncias</Botao>
            <Botao variante="fantasma" ocupado={ocupado} onClick={() => enviar("descartar")}>Descartar</Botao>
          </>
        )}
        {p.hiddenAt ? <Botao variante="fantasma" ocupado={ocupado} onClick={() => enviar("reexibir")}>Reexibir</Botao> : <Botao variante="fantasma" disabled={ocupado} onClick={() => onAcao("esconder", p)}>Esconder</Botao>}
        {p.status === "published" && <Botao variante="fantasma" disabled={ocupado} onClick={() => onAcao("rascunho", p)}>Voltar para rascunho</Botao>}
        <Botao variante="perigo" disabled={ocupado} onClick={() => onAcao("apagar", p)}>Apagar</Botao>
      </div>
      {f.data && !f.data.ok && <div className="mt-3"><Aviso tom="erro">{f.data.msg}</Aviso></div>}
    </li>
  );
}

export default function AdminBlog({ loaderData: d }: Route.ComponentProps) {
  const [sp] = useSearchParams();
  const [alvo, setAlvo] = useState<{ tipo: "esconder" | "rascunho" | "apagar"; p: PostAdmin } | null>(null);
  const [motivo, setMotivo] = useState("");
  const f = useFetcher<Resp>();
  const href = (aba: string) => {
    const x = new URLSearchParams(sp);
    x.set("aba", aba);
    return `/admin/blog?${x.toString()}`;
  };
  const obrigatorio = alvo?.tipo !== "rascunho";
  const TEXTOS = {
    esconder: { titulo: "Esconder este post?", botao: "Esconder", texto: "O post sai do site. O autor vê o motivo no Meu blog." },
    rascunho: { titulo: "Voltar para rascunho?", botao: "Voltar para rascunho", texto: "O post sai do site e o autor pode editar e publicar de novo. O motivo é opcional." },
    apagar: { titulo: "Apagar este post?", botao: "Apagar post", texto: "O post, as reações e os comentários dele são apagados para sempre. O motivo fica no histórico da equipe." },
  } as const;
  return (
    <div className="flex flex-col gap-6">
      <Cabecalho titulo="Blog dos usuários" desc="Posts que a comunidade escreve. Os melhores viram artigo; os problemáticos são moderados aqui." />
      <section aria-label="Números" className="grid grid-cols-2 gap-3 lg:grid-cols-5 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
        <Numero rotulo="Publicados" valor={n(d.numeros.publicados)} />
        <Numero rotulo="Autores" valor={n(d.numeros.autores)} />
        <Numero rotulo="Leituras" valor={n(d.numeros.leituras)} />
        <Numero rotulo="Viraram artigo" valor={n(d.numeros.artigos)} />
        <Numero rotulo="Denúncias abertas" valor={n(d.numeros.denunciados)} />
      </section>
      <Abas
        ativo={d.aba}
        itens={[
          { id: "publicados", rotulo: "Publicados", href: href("publicados"), n: d.numeros.publicados },
          { id: "podem", rotulo: "Podem virar artigo", href: href("podem"), n: d.numeros.podem },
          { id: "artigo", rotulo: "Já são artigo", href: href("artigo"), n: d.numeros.artigos },
          { id: "escondidos", rotulo: "Escondidos", href: href("escondidos"), n: d.numeros.escondidos },
          { id: "denunciados", rotulo: "Denunciados", href: href("denunciados"), n: d.numeros.denunciados },
          { id: "rascunhos", rotulo: "Rascunhos", href: href("rascunhos"), n: d.numeros.rascunhos },
        ]}
      />
      <Form method="get" role="search" className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="aba" value={d.aba} />
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Buscar por título ou @</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input type="search" name="q" defaultValue={d.q} placeholder="Título ou @autor" className="h-11 w-full rounded-[10px] border border-line bg-surface pr-4 pl-10 focus:border-ink-soft focus:outline-none" />
        </label>
        <label>
          <span className="sr-only">Ordem</span>
          <select name="ordem" defaultValue={d.ordem} className="h-11 rounded-[10px] border border-line bg-surface px-3">
            {(Object.keys(ORDENS) as OrdemAdmin[]).map((o) => (
              <option key={o} value={o}>{ORDENS[o]}</option>
            ))}
          </select>
        </label>
        <Botao type="submit">Filtrar</Botao>
      </Form>
      {d.aba === "podem" && <Aviso tom="info">Aqui ficam os posts publicados com nota de qualidade 60 ou mais que ainda não viraram artigo. "Tornar artigo" cria um rascunho em Posts para você revisar e publicar.</Aviso>}
      {f.data && !f.data.ok && <Aviso tom="erro">{f.data.msg}</Aviso>}
      {d.posts.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface shadow-card">
          <Vazio titulo="Nada aqui" texto={d.q ? `Nenhum post para “${d.q}” nesta aba.` : "Ainda não há posts nesta aba."} />
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {d.posts.map((p) => (
            <Linha key={p.id} p={p} onAcao={(tipo, post) => { setMotivo(""); setAlvo({ tipo, p: post }); }} />
          ))}
        </ul>
      )}
      <Confirmar
        aberto={Boolean(alvo)}
        titulo={alvo ? TEXTOS[alvo.tipo].titulo : ""}
        botao={alvo ? TEXTOS[alvo.tipo].botao : ""}
        tom={alvo?.tipo === "rascunho" ? "primario" : "perigo"}
        texto={
          <div className="flex flex-col gap-3">
            <p>{alvo ? TEXTOS[alvo.tipo].texto : ""}</p>
            <label className="block">
              <span className="text-[0.8rem] font-bold text-ink">Motivo{obrigatorio ? "" : " (opcional)"}</span>
              <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} className="mt-1 h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-base text-ink focus:border-ink-soft focus:outline-none sm:text-[0.9rem]" />
            </label>
          </div>
        }
        onConfirmar={() => {
          if (!alvo) return;
          if (obrigatorio && !motivo.trim()) return;
          f.submit({ intent: alvo.tipo, id: alvo.p.id, motivo }, { method: "post" });
          setAlvo(null);
        }}
        onCancelar={() => setAlvo(null)}
      />
    </div>
  );
}
