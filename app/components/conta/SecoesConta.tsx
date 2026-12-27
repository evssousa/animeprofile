// Seções do Editar perfil, uma aberta por vez: no computador, menu ao lado; no celular, a própria lista abre no toque.
// As fechadas continuam montadas (escondidas), para o formulário mandar todos os campos.
import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { CARTAO } from "~/components/base";

export type ItemSecao = { id: string; titulo: string; /** O que já está preenchido, em poucas palavras. */ resumo: string; descricao?: string; icone: LucideIcon; perigo?: boolean; conteudo: ReactNode };

export function SecoesConta({ itens, rotulo, inicial, pedida, topo, rodape }: { itens: ItemSecao[]; rotulo: string; inicial?: string; /** Abre esta seção quando muda (campo com erro, próximo passo). */ pedida?: { id: string; vez: unknown } | null; topo?: ReactNode; rodape?: ReactNode }) {
  const [ativa, setAtiva] = useState(inicial ?? itens[0].id);
  const [fechada, setFechada] = useState(false); // só no celular
  const { hash, key } = useLocation();
  const abrir = (id: string, rolar: boolean) => {
    if (!itens.some((i) => i.id === id)) return;
    setAtiva(id);
    setFechada(false);
    if (rolar) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  };
  // Endereços como /configuracoes#top-animes abrem a seção certa.
  useEffect(() => {
    if (hash) abrir(hash.slice(1), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash, key]);
  useEffect(() => {
    if (pedida) abrir(pedida.id, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedida?.id, pedida?.vez]);
  const cor = (i: ItemSecao) => (i.perigo ? "text-brand dark:text-glow" : "");
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-7">
      <div className="lg:sticky lg:top-24">
        {topo}
        <nav aria-label={rotulo} className="max-lg:hidden">
          <ul className="grid grid-cols-1 gap-1">
            {itens.map((i) => {
              const on = i.id === ativa;
              return (
                <li key={i.id}>
                  <button type="button" onClick={() => abrir(i.id, false)} aria-current={on ? "true" : undefined} className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left ${on ? "bg-surface shadow-card" : "hover:bg-sunken"}`}>
                    <i.icone className={`size-5 shrink-0 ${on ? "text-link" : cor(i) || "text-ink-soft"}`} aria-hidden />
                    <span className="min-w-0">
                      <span className={`block font-semibold ${cor(i)}`}>{i.titulo}</span>
                      <span className="block truncate text-sm text-ink-soft">{i.resumo}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {rodape && <div className="mt-4 px-3 text-sm text-ink-soft">{rodape}</div>}
        </nav>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-2.5">
        {itens.map((i) => {
          const on = i.id === ativa;
          const aberta = on && !fechada;
          return (
            <section key={i.id} id={i.id} aria-label={i.titulo} className={`${CARTAO} min-w-0 scroll-mt-20 !rounded-3xl !border-transparent lg:scroll-mt-24 ${on ? "" : "lg:hidden"}`}>
              <h2 className="lg:hidden">
                <button type="button" aria-expanded={aberta} aria-controls={`${i.id}-corpo`} onClick={() => (aberta ? setFechada(true) : abrir(i.id, true))} className="flex w-full items-center gap-3.5 rounded-3xl px-4.5 py-4 text-left">
                  <i.icone className={`size-5 shrink-0 ${aberta ? "text-link" : cor(i) || "text-ink-soft"}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className={`block font-display text-[1.06rem] leading-tight font-bold ${cor(i)}`}>{i.titulo}</span>
                    {!aberta && <span className="mt-0.5 block truncate text-sm text-ink-soft">{i.resumo}</span>}
                  </span>
                  <ChevronRight className={`size-5 shrink-0 text-ink-soft transition-transform motion-reduce:transition-none ${aberta ? "rotate-90" : ""}`} aria-hidden />
                </button>
              </h2>
              <div id={`${i.id}-corpo`} className={`space-y-5 px-4.5 pb-5 lg:p-8 ${aberta ? "" : "max-lg:hidden"}`}>
                <div className={i.descricao ? "" : "max-lg:hidden"}>
                  <h2 className="font-display text-2xl leading-tight font-bold max-lg:hidden">{i.titulo}</h2>
                  {i.descricao && <p className="text-pretty text-ink-soft max-lg:-mt-1 max-lg:text-[0.95rem] lg:mt-1.5">{i.descricao}</p>}
                </div>
                {i.conteudo}
              </div>
            </section>
          );
        })}
        {rodape && <div className="mt-2 text-center text-sm text-ink-soft lg:hidden">{rodape}</div>}
      </div>
    </div>
  );
}
