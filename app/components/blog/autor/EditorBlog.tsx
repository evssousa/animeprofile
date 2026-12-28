// Editor do blog (/blog/editor e a prévia do painel): capa, título, resumo, texto visual, checklist "Para publicar", categoria e tags.
// Salva rascunho a cada 20 s com mudança e no Ctrl+S, confere versão contra outra aba. O Tiptap só carrega aqui (lazy).
// docs/plano-blog-usuarios.md, seção 3.4.
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, CheckCircle2, Circle, Eye, ImagePlus, RefreshCw, X } from "lucide-react";
import { Aviso, Botao, Confirmar } from "~/components/admin/ui";
import { CATEGORIAS_BLOG, REGRAS, conferirPost, contarPalavras, normalizarTag, qualidade, slugDoTexto, tagsLimpas } from "~/lib/blog-regras";
import { blogUrl } from "~/lib/blog";
import type { PostEditavel } from "~/server/blog/autoria.server";
import { CONTEINER, PAGINA } from "~/lib/layout";

const EditorTexto = lazy(() => import("~/components/admin/EditorTexto").then((m) => ({ default: m.EditorTexto })));

type Estado = "salvo" | "salvando" | "sujo" | "erro";
type Resp = { ok: boolean; id?: string; version?: number; slug?: string; status?: "draft" | "published"; conflito?: boolean; erro?: string; pendencias?: { texto: string }[]; apagado?: boolean };

export type EditorBlogProps = {
  username: string | null;
  /** Endereço que recebe as ações (`/blog/acao`, com `?como=<id>` na prévia). */
  acao: string;
  /** Endereço do envio de imagens (na prévia leva `?como=<id>`). */
  imagemUrl: string;
  voltarHref: string;
  /** Endereço do editor sem `?id=`, para trocar a URL depois do primeiro salvamento. */
  editorHref: string;
  inicial: PostEditavel | null;
};

const campoCls = "w-full resize-none bg-transparent focus:outline-none";
const chip = (ativo: boolean) => `rounded-full px-3.5 py-2 text-[0.85rem] font-semibold transition-colors motion-reduce:transition-none ${ativo ? "border border-brand bg-brand text-white" : "border border-line bg-surface hover:bg-sunken"}`;

function useAutoAltura(valor: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [valor]);
  return ref;
}

export function EditorBlog({ username, acao, imagemUrl, voltarHref, editorHref, inicial }: EditorBlogProps) {
  const [id, setId] = useState<string | null>(inicial?.id ?? null);
  const [version, setVersion] = useState<number | null>(inicial?.version ?? null);
  const [status, setStatus] = useState<"draft" | "published">(inicial?.status ?? "draft");
  const [slug, setSlug] = useState(inicial?.slug ?? "");
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [resumo, setResumo] = useState(inicial?.resumo ?? "");
  const [html, setHtml] = useState(inicial?.html ?? "");
  const [categoria, setCategoria] = useState<string | null>(inicial?.categoria ?? null);
  const [tags, setTags] = useState<string[]>(inicial?.tags ?? []);
  const [capaUrl, setCapaUrl] = useState<string | null>(inicial?.capaUrl ?? null);
  const [estado, setEstado] = useState<Estado>("salvo");
  const [salvoEm, setSalvoEm] = useState<number | null>(inicial ? Date.now() : null);
  const [aviso, setAviso] = useState<{ tom: "erro" | "info" | "ok"; texto: string } | null>(null);
  const [enviandoCapa, setEnviandoCapa] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const [novaTag, setNovaTag] = useState("");
  const [previa, setPrevia] = useState(false);
  const [confirmar, setConfirmar] = useState<"rascunho" | "apagar" | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const refDados = useRef({ id, version, titulo, resumo, html, categoria, tags, capaUrl });
  refDados.current = { id, version, titulo, resumo, html, categoria, tags, capaUrl };
  const salvandoRef = useRef(false);
  const dialogoPrevia = useRef<HTMLDialogElement>(null);
  const tituloRef = useAutoAltura(titulo);
  const resumoRef = useAutoAltura(resumo);
  const arquivoCapa = useRef<HTMLInputElement>(null);
  const publicado = status === "published";

  const pendencias = useMemo(() => conferirPost({ titulo, resumo, html, categoria, tags, capaUrl }), [titulo, resumo, html, categoria, tags, capaUrl]);
  const bloqueios = pendencias.filter((p) => p.bloqueia);
  const completo = bloqueios.length === 0;
  useEffect(() => {
    if (completo) setAviso((a) => (a?.tom === "info" ? null : a)); // o "Falta para publicar" some quando nada mais falta
  }, [completo]);
  const palavras = useMemo(() => contarPalavras(html), [html]);
  const nota = useMemo(() => qualidade(html, resumo, capaUrl), [html, resumo, capaUrl]);

  const enviar = useCallback(
    async (intent: string, extra: Record<string, string> = {}): Promise<Resp> => {
      const f = new FormData();
      f.set("intent", intent);
      for (const [k, v] of Object.entries(extra)) f.set(k, v);
      try {
        const r = await fetch(acao, { method: "POST", body: f, credentials: "same-origin", headers: { Accept: "application/json" } });
        return (await r.json()) as Resp;
      } catch {
        return { ok: false, erro: "Sem conexão. Tente de novo." };
      }
    },
    [acao],
  );

  const salvar = useCallback(async (): Promise<boolean> => {
    if (salvandoRef.current) return false;
    const d = refDados.current;
    salvandoRef.current = true;
    setEstado("salvando");
    const r = await enviar("salvar", { version: d.version == null ? "" : String(d.version), dados: JSON.stringify({ id: d.id, titulo: d.titulo, resumo: d.resumo, html: d.html, categoria: d.categoria, tags: d.tags, capaUrl: d.capaUrl }) });
    salvandoRef.current = false;
    if (r.ok && r.id) {
      const atual = refDados.current;
      const mudou = (["titulo", "resumo", "html", "categoria", "tags", "capaUrl"] as const).some((k) => atual[k] !== d[k]);
      // Na hora, sem esperar a tela redesenhar: publicar e voltar para rascunho leem daqui logo depois de salvar.
      refDados.current = { ...atual, id: r.id, version: r.version ?? null };
      setId(r.id);
      setVersion(r.version ?? null);
      setSlug(r.slug ?? "");
      setStatus(r.status ?? "draft");
      setEstado(mudou ? "sujo" : "salvo"); // o que foi digitado enquanto salvava ainda não foi
      setSalvoEm(Date.now());
      setAviso(null);
      if (!d.id) window.history.replaceState(null, "", `${editorHref}?id=${r.id}`);
      return true;
    }
    setEstado("erro");
    setAviso({ tom: "erro", texto: r.conflito ? "Este post foi alterado em outra aba ou aparelho. Recarregue a página para continuar de onde ficou lá." : (r.erro ?? "Não foi possível salvar.") + (r.pendencias?.length ? ` ${r.pendencias.map((p) => p.texto).join(" ")}` : "") });
    return false;
  }, [enviar, editorHref]);

  // Marca como "sujo" quando algo muda depois da primeira renderização.
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    setEstado((e) => (e === "salvando" ? e : "sujo"));
  }, [titulo, resumo, html, categoria, tags, capaUrl]);

  // Salva sozinho 20 s depois da última mudança (só se já tem algo escrito).
  useEffect(() => {
    if (estado !== "sujo") return;
    if (!titulo.trim() && !html.replace(/<[^>]+>/g, "").trim()) return;
    const t = window.setTimeout(() => void salvar(), 20_000);
    return () => window.clearTimeout(t);
  }, [estado, titulo, resumo, html, categoria, tags, capaUrl, salvar]);

  // "salvo há 2 min" atualiza a cada 30 s.
  useEffect(() => {
    const t = window.setInterval(() => setAgora(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  // Aviso ao sair com alterações e Ctrl+S.
  useEffect(() => {
    const sair = (e: BeforeUnloadEvent) => {
      if (estado === "sujo" || estado === "erro") e.preventDefault();
    };
    const atalho = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void salvar();
      }
    };
    window.addEventListener("beforeunload", sair);
    window.addEventListener("keydown", atalho);
    return () => {
      window.removeEventListener("beforeunload", sair);
      window.removeEventListener("keydown", atalho);
    };
  }, [estado, salvar]);

  useEffect(() => {
    const d = dialogoPrevia.current;
    if (!d) return;
    if (previa && !d.open) d.showModal();
    if (!previa && d.open) d.close();
  }, [previa]);

  async function enviarImagem(f: File): Promise<string | null> {
    const form = new FormData();
    form.set("arquivo", f);
    try {
      const r = await fetch(imagemUrl, { method: "POST", body: form, credentials: "same-origin" });
      const j = (await r.json()) as { url?: string; erro?: string };
      if (!r.ok || !j.url) {
        setAviso({ tom: "erro", texto: j.erro ?? "Não consegui enviar a imagem." });
        return null;
      }
      return j.url;
    } catch {
      setAviso({ tom: "erro", texto: "Sem conexão para enviar a imagem." });
      return null;
    }
  }

  async function trocarCapa(f: File | undefined) {
    if (!f) return;
    setEnviandoCapa(true);
    const url = await enviarImagem(f);
    setEnviandoCapa(false);
    if (url) setCapaUrl(url);
  }

  async function publicar() {
    if (bloqueios.length) {
      setAviso({ tom: "info", texto: `Falta para publicar: ${bloqueios.map((b) => b.texto).join(" ")}` });
      document.getElementById("para-publicar")?.scrollIntoView({ block: "center" });
      return;
    }
    if (!(await salvar())) return;
    const d = refDados.current;
    if (!d.id || d.version == null) return;
    setEstado("salvando");
    const r = await enviar("publicar", { id: d.id, version: String(d.version) });
    if (r.ok && r.slug && username) {
      window.location.assign(blogUrl(username, r.slug));
      return;
    }
    setEstado("erro");
    setAviso({ tom: "erro", texto: r.conflito ? "Este post foi alterado em outra aba. Recarregue a página." : `${r.erro ?? "Não foi possível publicar."}${r.pendencias?.length ? ` ${r.pendencias.map((p) => p.texto).join(" ")}` : ""}` });
  }

  async function voltarParaRascunho() {
    setConfirmar(null);
    if (!id || version == null) return;
    if (!(await salvar())) return;
    const d = refDados.current;
    const r = await enviar("rascunho", { id: d.id!, version: String(d.version) });
    if (r.ok) {
      setStatus("draft");
      setVersion(r.version ?? null);
      setAviso({ tom: "ok", texto: "O post voltou a ser rascunho e saiu do site." });
    } else setAviso({ tom: "erro", texto: r.conflito ? "Este post foi alterado em outra aba. Recarregue a página." : (r.erro ?? "Não foi possível.") });
  }

  async function apagarPost() {
    setConfirmar(null);
    if (!id) return;
    const r = await enviar("apagar", { id });
    if (r.ok) {
      setEstado("salvo");
      window.location.assign(voltarHref);
    } else setAviso({ tom: "erro", texto: r.erro ?? "Não foi possível apagar." });
  }

  function adicionarTag(bruta: string) {
    const nome = normalizarTag(bruta);
    if (!nome) return;
    setTags((t) => (tagsLimpas([...t, nome]).length > REGRAS.tagsMax ? t : tagsLimpas([...t, nome])));
    setNovaTag("");
  }

  const textoEstado =
    estado === "salvando" ? "Salvando…" : estado === "erro" ? "Não foi possível salvar." : estado === "sujo" ? (publicado ? "Publicado, com alterações não salvas" : "Rascunho, com alterações não salvas") : salvoEm ? `${publicado ? "Publicado" : "Rascunho"}, salvo ${Math.max(0, Math.round((agora - salvoEm) / 60000)) < 1 ? "agora" : `há ${Math.round((agora - salvoEm) / 60000)} min`}` : "Rascunho novo";
  const faltaTexto = bloqueios[0]?.texto;
  const dica = nota >= 70 ? "Boa nota. Nada a acrescentar." : !/<h[23][\s>]/i.test(html) ? "Um intertítulo (H2) deixa o texto mais fácil de ler: +15." : !capaUrl ? "Uma capa deixa o post mais chamativo: +15." : !resumo.trim() ? "Escreva um resumo: +10." : palavras < 400 ? "Textos com 400 palavras ou mais pontuam mais." : "Mais um link para outra página do site ajuda: +10.";

  const itens: { ok: boolean; texto: string; opcional?: boolean }[] = [
    { ok: titulo.trim().length >= REGRAS.tituloMin && titulo.trim().length <= REGRAS.tituloMax, texto: `Título de ${REGRAS.tituloMin} a ${REGRAS.tituloMax} caracteres` },
    { ok: palavras >= REGRAS.palavrasMin, texto: `Texto com ${REGRAS.palavrasMin} palavras ou mais (tem ${palavras})` },
    { ok: Boolean(categoria), texto: "Uma categoria escolhida" },
    { ok: tags.length <= REGRAS.tagsMax, texto: `No máximo ${REGRAS.tagsMax} tags` },
    { ok: Boolean(resumo.trim()), texto: "Resumo (recomendado)", opcional: true },
    { ok: Boolean(capaUrl), texto: "Capa (recomendada)", opcional: true },
  ];

  const barra = (
    <div className="sticky top-[var(--altura-topo)] z-20 border-b border-line bg-surface">
      <div className={`${CONTEINER} flex h-14 items-center gap-3`}>
        <Link to={voltarHref} className="inline-flex items-center gap-1.5 text-[0.9rem] font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Meu blog
        </Link>
        <div className="ml-auto hidden sm:block" />
        <div className="ml-auto flex items-center gap-2 sm:ml-0">
          <Botao variante="secundario" onClick={() => setPrevia(true)} disabled={!titulo.trim() && !html.trim()} aria-label="Pré-visualizar">
            <Eye className="size-4 sm:hidden" aria-hidden />
            <span className="hidden sm:inline">Pré-visualizar</span>
          </Botao>
          {publicado ? (
            <Botao variante="primario" onClick={() => void salvar()} disabled={estado === "salvando"} title={faltaTexto ? `Falta: ${faltaTexto}` : undefined}>
              <span className="sm:hidden">Salvar</span>
              <span className="hidden sm:inline">Salvar alterações</span>
            </Botao>
          ) : (
            <Botao variante="primario" onClick={() => void publicar()} disabled={estado === "salvando"} title={faltaTexto ? `Falta: ${faltaTexto}` : undefined}>
              Publicar
            </Botao>
          )}
        </div>
      </div>
      <p aria-live="polite" className={`${CONTEINER} pb-2 text-[0.8rem] sm:text-[0.82rem] ${estado === "erro" ? "font-semibold text-brand dark:text-glow" : "text-ink-soft"}`}>
        {estado === "salvando" && <span className="mr-1.5 inline-block size-2 rounded-full bg-info align-middle motion-safe:animate-pulse" aria-hidden />}
        {textoEstado}
        {estado === "erro" && (
          <button type="button" onClick={() => void salvar()} className="ml-2 inline-flex min-h-11 items-center underline sm:min-h-0">
            Tentar de novo
          </button>
        )}
      </p>
    </div>
  );

  return (
    <div>
      {barra}
      <div className={`${PAGINA} grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_320px]`}>
        <div className="mx-auto w-full min-w-0 max-w-[720px]">
          {aviso && (
            <div className="mb-5">
              <Aviso tom={aviso.tom === "erro" ? "erro" : aviso.tom}>{aviso.texto}</Aviso>
            </div>
          )}

          {/* capa */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={(e) => {
              e.preventDefault();
              setArrastando(false);
              void trocarCapa(e.dataTransfer.files?.[0]);
            }}
            className="relative"
          >
            {capaUrl ? (
              <div className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-line bg-sunken">
                <img src={capaUrl} alt="Capa do post" className="size-full object-cover" />
                {enviandoCapa && <div className="absolute inset-0 bg-ink/40" aria-hidden />}
                <div className="absolute top-3 right-3 flex gap-2">
                  <button type="button" onClick={() => arquivoCapa.current?.click()} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/90 px-3 text-[0.82rem] font-bold text-[#17171b]">
                    <RefreshCw className="size-3.5" aria-hidden /> Trocar
                  </button>
                  <button type="button" onClick={() => setCapaUrl(null)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/90 px-3 text-[0.82rem] font-bold text-[#17171b]">
                    <X className="size-3.5" aria-hidden /> Tirar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => arquivoCapa.current?.click()}
                className={`flex aspect-[16/9] w-full flex-col items-center justify-center gap-1.5 rounded-3xl border-2 border-dashed bg-sunken text-center transition-colors hover:border-ink-soft motion-reduce:transition-none ${arrastando ? "border-brand" : "border-line"}`}
              >
                <ImagePlus className="size-8 text-ink-soft" aria-hidden />
                <span className="text-[0.95rem] font-bold">{enviandoCapa ? "Enviando…" : "Adicionar capa"}</span>
                <span className="text-[0.8rem] text-ink-soft">JPG, PNG ou WebP até 5 MB, melhor com 1280 px de largura</span>
              </button>
            )}
            <input
              ref={arquivoCapa}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => {
                void trocarCapa(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          {/* título e resumo */}
          <div className="relative mt-6">
            <label className="sr-only" htmlFor="blog-titulo">
              Título do post
            </label>
            <textarea
              id="blog-titulo"
              data-grande
              ref={tituloRef}
              rows={1}
              value={titulo}
              maxLength={REGRAS.tituloMax + 40}
              onChange={(e) => setTitulo(e.target.value.replace(/\n/g, " "))}
              placeholder="Título do post"
              className={`${campoCls} text-[1.75rem] leading-[1.1] font-extrabold tracking-[-0.035em] placeholder:text-ink-soft/60 sm:text-[2.25rem]`}
            />
            {titulo.length >= 100 && <span className={`absolute top-0 right-0 text-[0.75rem] tabular-nums ${titulo.length > REGRAS.tituloMax ? "text-brand dark:text-glow" : "text-ink-soft"}`}>{titulo.length}/{REGRAS.tituloMax}</span>}
          </div>
          <div className="mt-3 mb-6 border-b border-line pb-5">
            <label className="sr-only" htmlFor="blog-resumo">
              Resumo
            </label>
            <textarea
              id="blog-resumo"
              data-grande
              ref={resumoRef}
              rows={2}
              value={resumo}
              maxLength={REGRAS.resumoMax + 50}
              onChange={(e) => setResumo(e.target.value)}
              placeholder="Uma ou duas frases sobre o post (aparece na lista e no Google)"
              className={`${campoCls} text-[1.05rem] leading-relaxed text-ink-soft placeholder:text-ink-soft/60`}
            />
          </div>

          <Suspense fallback={<div className="h-[480px] animate-pulse rounded-xl border border-line bg-surface motion-reduce:animate-none" aria-busy="true" />}>
            <EditorTexto modo="usuario" value={html} onChange={setHtml} onEnviarImagem={enviarImagem} placeholder="Escreva o seu post aqui…" />
          </Suspense>
          <p className="mt-2 text-[0.8rem] text-ink-soft tabular-nums">{palavras} palavras</p>
        </div>

        {/* lateral */}
        <aside aria-label="Opções do post" className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[132px] lg:self-start">
          <section id="para-publicar" className="scroll-mt-40 rounded-2xl border border-line bg-surface p-5 shadow-card">
            <h2 className="text-[0.95rem] font-extrabold">Para publicar</h2>
            <ul className="mt-3 flex flex-col gap-2 text-[0.88rem]">
              {itens.map((i) => (
                <li key={i.texto} className="flex items-start gap-2">
                  {i.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden /> : <Circle className={`mt-0.5 size-4 shrink-0 ${i.opcional ? "text-warn" : "text-ink-soft"}`} aria-hidden />}
                  <span className={i.ok ? "" : "text-ink-soft"}>{i.texto}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <div className="flex items-baseline justify-between text-[0.82rem]">
                <span className="font-bold">Qualidade</span>
                <span className="tabular-nums text-ink-soft">{nota}/100</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuenow={nota} aria-valuemin={0} aria-valuemax={100} aria-label="Nota de qualidade">
                <div className={`h-full rounded-full ${nota >= 70 ? "bg-ok" : nota >= 40 ? "bg-warn" : "bg-ink-soft"}`} style={{ width: `${nota}%` }} />
              </div>
              <p className="mt-2 text-[0.8rem] text-ink-soft">{dica}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <h2 className="text-[0.95rem] font-extrabold" id="blog-categoria-titulo">
              Categoria
            </h2>
            <div role="radiogroup" aria-labelledby="blog-categoria-titulo" className="mt-3 flex flex-wrap gap-2">
              {CATEGORIAS_BLOG.map((c) => (
                <button key={c.slug} type="button" role="radio" aria-checked={categoria === c.slug} onClick={() => setCategoria(c.slug)} className={chip(categoria === c.slug)}>
                  {c.nome}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[0.95rem] font-extrabold">Tags</h2>
              <span className={`text-[0.75rem] tabular-nums ${tags.length >= REGRAS.tagsMax ? "font-bold text-warn" : "text-ink-soft"}`}>
                {tags.length}/{REGRAS.tagsMax}
              </span>
            </div>
            <label className="sr-only" htmlFor="blog-tag">
              Adicionar tag
            </label>
            <input
              id="blog-tag"
              value={novaTag}
              maxLength={REGRAS.tagMax + 5}
              disabled={tags.length >= REGRAS.tagsMax}
              onChange={(e) => {
                const v = e.target.value;
                if (v.includes(",")) {
                  for (const p of v.split(",")) adicionarTag(p);
                } else setNovaTag(v);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  adicionarTag(novaTag);
                } else if (e.key === "Backspace" && !novaTag && tags.length) setTags((t) => t.slice(0, -1));
              }}
              placeholder="Adicionar tag e Enter"
              className="mt-3 h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-base focus:border-ink-soft focus:outline-none sm:text-[0.9rem]"
            />
            {tags.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tags do post">
                {tags.map((t) => (
                  <li key={slugDoTexto(t)} className="inline-flex items-center gap-1 rounded-full border border-line bg-sunken px-3 py-1.5 text-[0.82rem] font-semibold">
                    #{t}
                    <button type="button" aria-label={`Tirar a tag ${t}`} onClick={() => setTags((x) => x.filter((y) => y !== t))} className="grid size-5 place-items-center rounded-full hover:bg-line">
                      <X className="size-3" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {id && (
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <h2 className="text-[0.95rem] font-extrabold">{publicado ? "Endereço" : "Rascunho"}</h2>
              {publicado && username && (
                <p className="mt-2 text-[0.85rem] [overflow-wrap:anywhere]">
                  <Link to={blogUrl(username, slug)} className="text-link underline">
                    {blogUrl(username, slug)}
                  </Link>
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[0.85rem] font-semibold">
                {publicado && (
                  <button type="button" onClick={() => setConfirmar("rascunho")} className="text-ink-soft hover:text-ink">
                    Voltar para rascunho
                  </button>
                )}
                <button type="button" onClick={() => setConfirmar("apagar")} className="text-brand dark:text-glow">
                  Apagar post
                </button>
              </div>
            </section>
          )}
        </aside>
      </div>

      <Confirmar
        aberto={confirmar === "rascunho"}
        titulo="Voltar para rascunho?"
        texto="O post sai do site e o endereço dele deixa de abrir até você publicar de novo."
        botao="Voltar para rascunho"
        tom="primario"
        onConfirmar={() => void voltarParaRascunho()}
        onCancelar={() => setConfirmar(null)}
      />
      <Confirmar
        aberto={confirmar === "apagar"}
        titulo="Apagar este post?"
        texto="O post, as reações e os comentários dele são apagados para sempre. Se ele já virou artigo do site, o artigo continua."
        botao="Apagar post"
        onConfirmar={() => void apagarPost()}
        onCancelar={() => setConfirmar(null)}
      />

      <dialog ref={dialogoPrevia} onClose={() => setPrevia(false)} aria-label="Pré-visualização do post" className="m-0 h-dvh max-h-none w-screen max-w-none bg-paper p-0 text-ink backdrop:bg-black/60">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-4 py-3 sm:px-8">
          <p className="text-[0.9rem] font-bold">Pré-visualização (assim o post aparece no site)</p>
          <Botao variante="secundario" onClick={() => setPrevia(false)}>
            Fechar
          </Botao>
        </div>
        <article className="mx-auto max-w-[760px] px-4 py-10 sm:px-8">
          {capaUrl && <img src={capaUrl} alt="" className="mb-8 aspect-[16/9] w-full rounded-3xl object-cover" />}
          <h1 className="text-[2rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-balance sm:text-[2.6rem]">{titulo || "Sem título"}</h1>
          {resumo && <p className="mt-4 text-lg leading-relaxed text-ink-soft">{resumo}</p>}
          <div className="prose-ap mt-8 max-w-none" dangerouslySetInnerHTML={{ __html: html }} />
          {tags.length > 0 && (
            <div className="mt-10 flex flex-wrap gap-2">
              {tags.map((t) => (
                <span key={t} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[0.85rem] font-semibold text-ink-soft">
                  #{t}
                </span>
              ))}
            </div>
          )}
        </article>
      </dialog>
    </div>
  );
}
