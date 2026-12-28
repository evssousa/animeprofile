// Peças das páginas institucionais (Sobre, Contato, Anuncie, Como instalar e políticas).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { ChevronDown } from "lucide-react";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { Eyebrow } from "~/components/base";
import { CONTEINER } from "~/lib/layout";

/** Abertura em duas colunas: rótulo, título, descrição e botões de um lado; a cena da página do outro (embaixo, no celular). */
export function Abertura({ label, title, destaque, intro, acoes, children }: { label: string; title: string; destaque?: string; intro: string; acoes?: ReactNode; children: ReactNode }) {
  return (
    <header className={`relative ${CONTEINER} pt-8 pb-10 sm:pt-10 sm:pb-14`}>
      <BrilhoTopo />
      <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <div>
          <Eyebrow>{label}</Eyebrow>
          <h1 className="mt-2 font-display text-[2.1rem] leading-[1.08] font-bold text-balance sm:text-5xl">
            {title} {destaque && <span className="text-gradient-brand">{destaque}</span>}
          </h1>
          <p className="mt-4 max-w-[56ch] text-[1.05rem] leading-relaxed text-pretty text-ink-soft sm:text-lg">{intro}</p>
          {acoes && <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">{acoes}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}

/** Título de seção com uma linha de apoio opcional. */
export function Titulo({ id, children, texto }: { id: string; children: ReactNode; texto?: string }) {
  return (
    <div>
      <h2 id={id} className="font-display text-[1.6rem] leading-tight font-bold text-balance sm:text-3xl">
        {children}
      </h2>
      {texto && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-pretty text-ink-soft sm:text-lg">{texto}</p>}
    </div>
  );
}

/** Perguntas que abrem no toque. O endereço com #id abre a certa (há links de outras páginas para elas). */
export function Sanfona({ itens }: { itens: { id: string; titulo: string; conteudo: ReactNode; aberta?: boolean }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { hash, key } = useLocation();
  useEffect(() => {
    const el = hash ? ref.current?.querySelector<HTMLDetailsElement>(`details[id="${CSS.escape(decodeURIComponent(hash.slice(1)))}"]`) : null;
    if (!el) return;
    el.open = true;
    requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }, [hash, key]);
  return (
    <div ref={ref} className="divide-y divide-line border-y border-line">
      {itens.map((i) => (
        <details key={i.id} id={i.id} open={i.aberta} className="group scroll-mt-24">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
            {i.titulo}
            <ChevronDown className="size-5 shrink-0 text-ink-soft transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
          </summary>
          <div className="max-w-2xl space-y-3 pb-5 text-[15px] leading-relaxed text-ink-soft sm:text-base [&_a]:font-semibold [&_a]:text-link [&_a]:underline [&_a]:underline-offset-3 [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">{i.conteudo}</div>
        </details>
      ))}
    </div>
  );
}

/** Copiar um texto curto, com a confirmação escrita no botão. */
export function BotaoCopiar({ texto, rotulo, className }: { texto: string; rotulo: string; className: string }) {
  const [ok, setOk] = useState(false);
  const copiar = () =>
    navigator.clipboard?.writeText(texto).then(
      () => {
        setOk(true);
        setTimeout(() => setOk(false), 2000);
      },
      () => {},
    );
  return (
    <button type="button" onClick={copiar} className={className}>
      <span aria-live="polite">{ok ? "Copiado" : rotulo}</span>
    </button>
  );
}
