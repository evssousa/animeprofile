// Kit visual do painel /admin (docs/plano-telas-painel.md, "Base visual"): o mesmo jeito do painel de Visitas em todas as telas.
// Mesmas peças do site (~/components/base): cartão com borda e sombra, gradiente da marca só no que é ação ou ativo, números com tabular-nums. Entram aqui só os componentes
// que as telas feitas já usam; os demais entram junto com a primeira tela que precisar deles.
import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { AlertTriangle, Loader2, MoreHorizontal, SlidersHorizontal, X, type LucideIcon } from "lucide-react";
import { Barra, CARTAO } from "~/components/base";

/** Cartão de destaque da tela (borda e brilho vermelhos): o resumo ou o controle principal. No máximo um por tela. */
export const CARTAO_DESTAQUE = "rounded-2xl border-2 border-brand/40 bg-gradient-to-br from-brand/15 via-surface to-surface shadow-glow";
/** Cor de um filtro em pílula, ligado ou não (com contorno próprio). Tamanho e respiro ficam com quem usa. */
export const corFiltro = (ativo: boolean) => (ativo ? "border border-brand bg-brand-soft text-brand dark:text-glow" : "border border-line bg-surface text-ink-soft hover:bg-sunken hover:text-ink");
/** O mesmo para opções dentro de uma faixa que já tem contorno (como as abas). */
export const corOpcao = (ativo: boolean) => (ativo ? "bg-gradient-brand" : "text-ink-soft hover:text-ink");

export function Cabecalho({ titulo, desc, acoes }: { titulo: string; desc?: ReactNode; acoes?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[1.75rem] leading-tight font-bold tracking-tight">{titulo}</h1>
        {desc && <p className="mt-1 max-w-3xl text-[0.9rem] text-ink-soft">{desc}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2 sm:justify-end lg:shrink-0">{acoes}</div>}
    </div>
  );
}

export function Cartao({ titulo, icone: Icone, dica, acao, className = "", children }: { titulo?: string; icone?: LucideIcon; dica?: ReactNode; acao?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`${CARTAO} p-4 sm:p-6 ${className}`}>
      {(titulo || acao) && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-40">
            {titulo && (
              <h2 className="flex items-center gap-2 font-display text-[1.1rem] font-bold">
                {Icone && <Icone className="size-5 shrink-0 text-brand dark:text-glow" aria-hidden />}
                {titulo}
              </h2>
            )}
            {dica && <p className="mt-0.5 text-[0.75rem] text-ink-soft">{dica}</p>}
          </div>
          {acao}
        </header>
      )}
      {children}
    </section>
  );
}

type Tom = "ok" | "aviso" | "info" | "erro" | "neutro";
const TONS: Record<Tom, string> = {
  ok: "bg-ok-soft text-ok",
  aviso: "bg-warn-soft text-warn",
  info: "bg-info-soft text-info",
  erro: "bg-brand-soft text-brand dark:text-glow",
  neutro: "bg-sunken text-ink-soft",
};

export function Selo({ tom = "neutro", children }: { tom?: Tom; children: ReactNode }) {
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[0.7rem] whitespace-nowrap max-sm:h-auto max-sm:min-h-6 max-sm:max-w-full max-sm:shrink max-sm:py-0.5 max-sm:whitespace-normal font-bold tracking-[0.06em] uppercase ${TONS[tom]}`}>{children}</span>;
}

/** Cartão de número. `escuro` (nome antigo; hoje é o cartão de destaque, com borda e brilho vermelhos) = o número que mais importa da tela (no máximo um por tela). */
export function Numero({ rotulo, valor, sub, escuro, href, children }: { rotulo: string; valor: ReactNode; sub?: ReactNode; escuro?: boolean; href?: string; children?: ReactNode }) {
  const corpo = (
    <>
      <p className={`text-[0.7rem] font-bold tracking-[0.08em] uppercase hyphens-auto max-sm:tracking-normal ${escuro ? "text-brand dark:text-glow" : "text-ink-soft"}`}>{rotulo}</p>
      <p className={`mt-1 font-display font-bold tracking-tight tabular-nums ${escuro ? "w-fit max-w-full text-[2.75rem] leading-none text-gradient-brand" : "text-[2rem] leading-tight max-[389px]:text-[1.6rem]"}`}>{valor}</p>
      {sub && <p className={`mt-1 text-[0.8rem] text-ink-soft`}>{sub}</p>}
      {children}
    </>
  );
  const base = `block h-full p-4 max-sm:px-3 ${escuro ? CARTAO_DESTAQUE : CARTAO}`;
  return href ? (
    <Link to={href} className={`${base} transition-colors hover:border-brand/40 motion-reduce:transition-none`}>
      {corpo}
    </Link>
  ) : (
    <div className={base}>{corpo}</div>
  );
}

export function Vazio({ icone: Icone, titulo, texto, acao }: { icone?: LucideIcon; titulo: string; texto?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      {Icone && <Icone className="size-7 text-ink-soft/50" aria-hidden />}
      <p className="mt-2 font-display text-[1rem] font-bold">{titulo}</p>
      {texto && <p className="mt-0.5 max-w-sm text-[0.8rem] text-ink-soft">{texto}</p>}
      {acao && <div className="mt-3">{acao}</div>}
    </div>
  );
}

const BOTOES = {
  primario: "bg-gradient-brand shadow-glow hover:opacity-90",
  secundario: "border border-line bg-surface text-ink hover:bg-sunken",
  perigo: "border border-brand/40 text-brand hover:bg-brand-soft dark:text-glow",
  fantasma: "text-ink-soft hover:bg-sunken hover:text-ink",
} as const;

/** Botão (ou link, se vier `href`). `ocupado` troca o ícone por um círculo girando e trava o clique. */
export function Botao({ variante = "secundario", icone: Icone, ocupado, href, className = "", children, ...resto }: { variante?: keyof typeof BOTOES; icone?: LucideIcon; ocupado?: boolean; href?: string; className?: string; children?: ReactNode } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className">) {
  const classes = `inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-[0.9rem] font-bold whitespace-nowrap transition disabled:opacity-50 sm:h-10 motion-reduce:transition-none ${BOTOES[variante]} ${className}`;
  const icone = ocupado ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : Icone ? <Icone className="size-4" aria-hidden /> : null;
  if (href)
    return (
      <Link to={href} className={classes}>
        {icone}
        {children}
      </Link>
    );
  return (
    <button {...resto} type={resto.type ?? "button"} disabled={ocupado || resto.disabled} aria-busy={ocupado || undefined} className={classes}>
      {icone}
      {children}
    </button>
  );
}

/** Aviso do painel. `aviso` = âmbar (precisa de atenção); `erro` e `ok` como no resto do site. */
export function Aviso({ tom = "aviso", children }: { tom?: "aviso" | "erro" | "ok" | "info"; children: ReactNode }) {
  const cls = { aviso: "border-warn/40 bg-warn-soft", erro: "border-brand/40 bg-brand-soft", ok: "border-ok/40 bg-ok-soft", info: "border-info/40 bg-info-soft" }[tom];
  const cor = { aviso: "text-warn", erro: "text-brand dark:text-glow", ok: "text-ok", info: "text-info" }[tom];
  return (
    <div role={tom === "erro" ? "alert" : "status"} className={`flex items-start gap-3 rounded-xl border p-3 text-[0.9rem] ${cls}`}>
      <AlertTriangle className={`mt-0.5 size-4 shrink-0 ${cor}`} aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Confirmação em diálogo nativo (no lugar do window.confirm). `Esc` e clique no fundo cancelam; o foco começa em "Cancelar". */
export function Confirmar({ aberto, titulo, texto, botao, tom = "perigo", onConfirmar, onCancelar }: { aberto: boolean; titulo: string; texto: ReactNode; botao: string; tom?: "perigo" | "primario"; onConfirmar: () => void; onCancelar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancelar();
      }}
      onClick={(e) => e.target === ref.current && onCancelar()}
      aria-labelledby="confirmar-titulo"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-5 text-ink shadow-[0_20px_50px_-20px_rgba(0,0,0,.35)] backdrop:bg-black/60"
    >
      <h2 id="confirmar-titulo" className="font-display text-[1.15rem] font-bold">
        {titulo}
      </h2>
      <div className="mt-2 text-[0.9rem] text-ink-soft">{texto}</div>
      <div className="mt-5 flex justify-end gap-2">
        <Botao autoFocus variante="secundario" onClick={onCancelar}>
          Cancelar
        </Botao>
        <Botao variante={tom} onClick={onConfirmar}>
          {botao}
        </Botao>
      </div>
    </dialog>
  );
}

/** Janela de edição em `<dialog>` nativo: `Esc` e clique no fundo fecham; no celular ocupa a tela toda, com o rodapé fixo. */
export function Janela({ aberta, titulo, onFechar, rodape, children }: { aberta: boolean; titulo: string; onFechar: () => void; rodape?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
  }, [aberta]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onFechar();
      }}
      onClick={(e) => e.target === ref.current && onFechar()}
      aria-label={titulo}
      className="m-auto h-dvh max-h-none w-screen max-w-none flex-col overflow-hidden bg-surface p-0 text-ink backdrop:bg-black/60 open:flex sm:h-auto sm:max-h-[90dvh] sm:w-[min(56rem,calc(100vw-2rem))] sm:rounded-2xl sm:border sm:border-line"
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="min-w-0 truncate font-display text-[1.15rem] font-bold">{titulo}</h2>
        <button type="button" onClick={onFechar} aria-label="Fechar" className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-sunken">
          <X className="size-5" aria-hidden />
        </button>
      </header>
      <div className="relative min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      {rodape && <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">{rodape}</footer>}
    </dialog>
  );
}

/** Barra de progresso com o rótulo da fase e "1.240 de 2.235 · 55%". */
export function Progresso({ feitos, total, rotulo }: { feitos: number; total: number; rotulo: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((feitos / total) * 100)) : 0;
  const fmt = new Intl.NumberFormat("pt-BR");
  return (
    <div>
      <div className="mb-1 flex justify-between gap-3 text-[0.8rem]">
        <span className="min-w-0 truncate">{rotulo}</span>
        <span className="shrink-0 text-ink-soft tabular-nums">
          {fmt.format(feitos)} de {fmt.format(total)} · {pct}%
        </span>
      </div>
      <Barra valor={pct} rotulo={rotulo} />
    </div>
  );
}

/** Tabela que nunca rola para o lado: no computador é `table`; abaixo de 640 px vira lista de cartões com "rótulo: valor". */
export function Tabela({ colunas, linhas, vazio }: { colunas: { rotulo: string; alinhar?: "dir" }[]; linhas: ReactNode[][]; vazio?: ReactNode }) {
  if (!linhas.length) return <>{vazio ?? null}</>;
  const cel = (v: ReactNode) => (v === 0 || v === "0" ? <span className="text-ink-soft">0</span> : v);
  return (
    <>
      <table className="hidden w-full text-[0.9rem] sm:table">
        <thead>
          <tr className="bg-sunken">
            {colunas.map((c) => (
              <th key={c.rotulo} scope="col" className={`px-3 py-2.5 first:rounded-l-xl last:rounded-r-xl text-[0.7rem] font-bold tracking-[0.08em] text-ink-soft uppercase ${c.alinhar === "dir" ? "text-right" : "text-left"}`}>
                {c.rotulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr key={i} className="h-11 border-b border-line last:border-b-0">
              {l.map((v, j) => (
                <td key={j} className={`px-3 py-1.5 [overflow-wrap:anywhere] ${colunas[j]?.alinhar === "dir" ? "text-right tabular-nums" : ""}`}>
                  {cel(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="space-y-2 sm:hidden">
        {linhas.map((l, i) => (
          <li key={i} className="rounded-xl border border-line p-3">
            <p className="font-semibold [overflow-wrap:anywhere]">{l[0]}</p>
            <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[0.8rem]">
              {l.slice(1).map((v, j) => (
                <div key={j} className="flex justify-between gap-2">
                  <dt className="text-ink-soft">{colunas[j + 1]?.rotulo}</dt>
                  <dd className="text-right tabular-nums [overflow-wrap:anywhere]">{cel(v)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Abas em pílula (links), como as do site. `n` é o contador ao lado do rótulo. */
export function Abas({ itens, ativo }: { itens: { id: string; rotulo: string; href: string; n?: number }[]; ativo: string }) {
  const nav = useRef<HTMLElement>(null);
  // no celular a aba ativa sempre aparece (a faixa rola de lado)
  useEffect(() => {
    nav.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [ativo]);
  return (
    <nav ref={nav} aria-label="Abas" className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {itens.map((i) => (
        <Link
          key={i.id}
          to={i.href}
          aria-current={i.id === ativo ? "page" : undefined}
          className={`inline-flex h-10 shrink-0 items-center rounded-full px-4 text-[0.9rem] font-semibold whitespace-nowrap ${i.id === ativo ? "bg-gradient-brand" : "text-ink-soft hover:text-ink"}`}
        >
          {i.rotulo}
          {i.n !== undefined && <span className="ml-1.5 text-[0.75rem] font-normal tabular-nums opacity-70">{new Intl.NumberFormat("pt-BR").format(i.n)}</span>}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Barra de ações presa embaixo (editores do painel). A partir de `sm` mostra tudo em linha; no celular fica o `principal`
 * e os outros botões (`children`) vão para o menu "Mais". O menu só esconde por CSS, então formulários continuam enviando.
 * `noSite`: fora do painel; a barra acompanha o conteúdo (sticky), sem cobrir o rodapé, e no celular fica acima da barra de baixo do site.
 * No painel, a página reserva o espaço com `pb-24`; a rota precisa estar em `ROTAS_SEM_BARRA` (admin-nav.ts) para não ter duas barras.
 */
export function BarraAcoes({ estado, principal, largura = "max-w-[1200px]", noSite = false, children }: { estado?: ReactNode; principal: ReactNode; largura?: string; noSite?: boolean; children?: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const barra = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => !barra.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);
  const temMais = Children.toArray(children).length > 0;
  return (
    <div ref={barra} className={noSite ? "sticky bottom-0 z-20 mt-6 rounded-t-2xl border border-line bg-surface/95 backdrop-blur max-lg:bottom-[calc(4rem+env(safe-area-inset-bottom))]" : "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:left-[72px] xl:left-64 xl:mini:left-[72px]"}>
      <div className={`mx-auto flex items-center gap-2 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 ${largura}`}>
        <div className="mr-auto flex min-w-0 items-center gap-2 overflow-hidden text-[0.82rem] whitespace-nowrap text-ink-soft" aria-live="polite">
          {estado}
        </div>
        {temMais && (
          <div
            onClick={() => setAberto(false)}
            className={`max-sm:absolute max-sm:right-4 max-sm:bottom-[calc(100%+8px)] max-sm:w-64 max-sm:flex-col max-sm:items-stretch max-sm:gap-1.5 max-sm:rounded-xl max-sm:border max-sm:border-line max-sm:bg-surface max-sm:p-2 max-sm:shadow-lg max-sm:[&_button]:w-full sm:flex sm:flex-wrap sm:items-center sm:justify-end sm:gap-2 ${aberto ? "max-sm:flex" : "max-sm:hidden"}`}
          >
            {children}
          </div>
        )}
        {temMais && (
          <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} aria-label="Mais ações" className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface sm:hidden">
            <MoreHorizontal className="size-5" aria-hidden />
          </button>
        )}
        <div className="shrink-0">{principal}</div>
      </div>
    </div>
  );
}

/**
 * Filtros de lista, dentro do `<Form>`. A partir de `sm` os seletores ficam em linha; no celular ficam atrás do botão
 * "Filtros (N)" e os que estão em uso viram etiquetas com "×" (links para o endereço sem aquele filtro). Esconde só por CSS.
 */
export function FiltrosCelular({ busca, ativos, children }: { busca: ReactNode; ativos: { rotulo: string; href: string }[]; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      {busca}
      <Botao icone={SlidersHorizontal} onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="sm:hidden">
        Filtros{ativos.length > 0 && ` (${ativos.length})`}
      </Botao>
      <div className={`sm:contents max-sm:w-full max-sm:flex-col max-sm:gap-2 max-sm:[&_select]:h-11 max-sm:[&_select]:max-w-none ${aberto ? "max-sm:flex" : "max-sm:hidden"}`}>{children}</div>
      {ativos.length > 0 && !aberto && (
        <div className="flex w-full flex-wrap gap-2 sm:hidden">
          {ativos.map((a) => (
            <Link key={a.rotulo} to={a.href} aria-label={`Tirar o filtro ${a.rotulo}`} className="inline-flex h-9 items-center gap-1 rounded-full bg-brand-soft px-3 text-[0.8rem] font-semibold text-brand dark:text-glow">
              {a.rotulo} <X className="size-3.5" aria-hidden />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export { Interruptor } from "~/components/Interruptor";
