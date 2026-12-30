// Editor do "Sobre mim": caixa de texto com barra de ferramentas de Markdown e aba de prévia (HTML montado no servidor, o mesmo do perfil público).
import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { Bold, Eye, Heading2, Italic, Link as LinkIcon, List, ListOrdered, Loader2, Minus, PenLine, Quote, Strikethrough, type LucideIcon } from "lucide-react";
import { aplicar, type Acao } from "~/lib/perfil/markdown-barra";

const FERRAMENTAS: ({ acao: Acao; rotulo: string; icone: LucideIcon } | "|")[] = [
  { acao: "negrito", rotulo: "Negrito (Ctrl+B)", icone: Bold },
  { acao: "italico", rotulo: "Itálico (Ctrl+I)", icone: Italic },
  { acao: "tachado", rotulo: "Tachado", icone: Strikethrough },
  "|",
  { acao: "titulo", rotulo: "Título", icone: Heading2 },
  { acao: "citacao", rotulo: "Citação", icone: Quote },
  { acao: "lista", rotulo: "Lista", icone: List },
  { acao: "numerada", rotulo: "Lista numerada", icone: ListOrdered },
  "|",
  { acao: "link", rotulo: "Link (Ctrl+K)", icone: LinkIcon },
  { acao: "divisor", rotulo: "Linha divisória", icone: Minus },
];

export function EditorMarkdown({ valor, onChange, max, erro }: { valor: string; onChange: (v: string) => void; max: number; erro?: string }) {
  const [modo, setModo] = useState<"escrever" | "previa">("escrever");
  const area = useRef<HTMLTextAreaElement>(null);
  const prox = useRef<{ inicio: number; fim: number } | null>(null);
  const previa = useFetcher<{ html?: string; erro?: string }>();
  const pedido = useRef<string | null>(null);

  // Devolve o foco e a seleção depois que o React escreveu o texto novo.
  useEffect(() => {
    if (prox.current && area.current) {
      const { inicio, fim } = prox.current;
      prox.current = null;
      area.current.focus();
      area.current.setSelectionRange(inicio, fim);
    }
  }, [valor]);

  function pedirPrevia() {
    if (pedido.current === valor) return;
    pedido.current = valor;
    const d = new FormData();
    d.set("texto", valor);
    previa.submit(d, { method: "post", action: "/configuracoes/previa" });
  }
  function abrir(m: "escrever" | "previa") {
    setModo(m);
    if (m === "previa") pedirPrevia();
  }
  function usar(acao: Acao) {
    const el = area.current;
    if (!el) return;
    const r = aplicar({ texto: valor, inicio: el.selectionStart, fim: el.selectionEnd }, acao);
    if (r.texto.length > max) return;
    prox.current = { inicio: r.inicio, fim: r.fim };
    onChange(r.texto);
  }
  function tecla(e: React.KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    const acao: Acao | null = k === "b" ? "negrito" : k === "i" ? "italico" : k === "k" ? "link" : null;
    if (acao) {
      e.preventDefault();
      usar(acao);
    }
  }
  const perto = valor.length >= max * 0.9;
  const seletor = (m: "escrever" | "previa", Icone: LucideIcon, texto: string) => (
    <button type="button" aria-pressed={modo === m} onClick={() => abrir(m)} className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ${modo === m ? "bg-brand text-brand-ink" : "text-ink-soft hover:text-ink"}`}>
      <Icone className="size-3.5" aria-hidden /> {texto}
    </button>
  );
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="sr-only" id="sobre-rotulo">Sobre mim</span>
        <div role="group" aria-label="Modo do editor" className="ml-auto inline-flex rounded-lg border border-line p-0.5">
          {seletor("escrever", PenLine, "Escrever")}
          {seletor("previa", Eye, "Prévia")}
        </div>
      </div>
      <input type="hidden" name="sobre" value={valor} />
      <div className="rounded-xl border border-line bg-surface focus-within:ring-2 focus-within:ring-link/40" aria-invalid={erro ? true : undefined}>
        {modo === "escrever" ? (
          <>
            <div role="toolbar" aria-label="Formatação" className="flex items-center gap-0.5 overflow-x-auto border-b border-line px-1.5 py-1 [scrollbar-width:none]">
              {FERRAMENTAS.map((f, i) =>
                f === "|" ? (
                  <span key={i} aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />
                ) : (
                  <button key={f.acao} type="button" title={f.rotulo} aria-label={f.rotulo} onClick={() => usar(f.acao)} className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-sunken hover:text-ink focus-visible:outline-2">
                    <f.icone className="size-[18px]" aria-hidden />
                  </button>
                ),
              )}
            </div>
            <textarea
              ref={area}
              value={valor}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={tecla}
              rows={10}
              maxLength={max}
              aria-labelledby="sobre-rotulo"
              placeholder="Conte sobre você, seus animes favoritos, o que curte…"
              className="block min-h-[14rem] w-full resize-y bg-transparent px-3.5 py-3 font-mono text-[0.9rem] leading-relaxed focus:outline-none"
            />
          </>
        ) : (
          <div className="min-h-[14rem] px-4 py-3 text-[0.95rem]" aria-live="polite">
            {previa.state !== "idle" ? (
              <p className="flex items-center gap-2 text-ink-soft"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Montando a prévia…</p>
            ) : previa.data?.erro ? (
              <p className="text-brand dark:text-glow">Não deu para montar a prévia. <button type="button" className="font-semibold underline" onClick={() => { pedido.current = null; pedirPrevia(); }}>Tentar de novo</button></p>
            ) : previa.data?.html ? (
              <div className="prose-ap prose-perfil [overflow-wrap:anywhere]" dangerouslySetInnerHTML={{ __html: previa.data.html }} />
            ) : (
              <p className="text-ink-soft">Nada escrito ainda.</p>
            )}
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-line px-3.5 py-2 text-xs text-ink-soft">
          <span><span className="max-sm:hidden">Aceita Markdown · Ctrl+B negrito · Ctrl+I itálico · Ctrl+K link</span><span className="sm:hidden">Aceita Markdown</span></span>
          <span className={`tabular-nums ${valor.length >= max ? "font-semibold text-brand dark:text-glow" : perto ? "font-semibold text-warn" : ""}`}>{valor.length}/{max}</span>
        </div>
      </div>
      {erro && <p className="mt-1.5 text-[0.9rem] font-medium text-brand dark:text-glow">{erro}</p>}
    </div>
  );
}
