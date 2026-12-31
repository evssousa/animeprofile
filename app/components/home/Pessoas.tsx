// "Pessoas para conhecer" na página inicial, só para quem entrou (docs/plano-pessoas.md). Igual ao "Seu dia": a página é a mesma para
// todos, a lista vem de /api/eu/pessoas no navegador (embaralhada a cada visita) e o bloco some quando não há ninguém.
// Duas setas, que dão a volta, e "Ver mais" (/pessoas). Nunca dizer quantas pessoas existem (dono, 2026-12-31).
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { flushSync } from "react-dom";
import { Link } from "react-router";
import { BOTAO_SECUNDARIO, Esqueleto } from "~/components/base";
import { CartaoPessoa } from "~/components/social/CartaoPessoa";
import { useDispensados } from "~/components/social/usar-dispensados";
import { marcarVistos, novosPrimeiro } from "~/components/social/usar-vistos";
import type { PessoaDaChegada } from "~/server/social/chegada.server";
import { Cabecalho, LINK_SECAO } from "./Cabecalho";

/** Uma fileira só, que desliza com as setas ou com o dedo: 2 por vez no celular, 3 no tablet e 5 no computador. */
const FAIXA = "-mx-4 grid snap-x snap-mandatory scroll-px-4 auto-cols-[calc((100%-0.875rem)/2)] grid-flow-col gap-3.5 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:auto-cols-[calc((100%-1.75rem)/3)] sm:px-0 lg:auto-cols-[calc((100%-3.5rem)/5)] [&::-webkit-scrollbar]:hidden";

export function Pessoas() {
  const [pessoas, setPessoas] = useState<PessoaDaChegada[] | null>(null);
  const [giro, setGiro] = useState(0);
  const { escondido, dispensar } = useDispensados();
  const secao = useRef<HTMLElement>(null);
  const faixa = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!document.documentElement.dataset.logado) return;
    let vivo = true;
    fetch("/api/eu/pessoas", { credentials: "same-origin" })
      .then((r) => (r.ok ? (r.json() as Promise<{ pessoas: PessoaDaChegada[] }>) : Promise.reject(new Error(String(r.status)))))
      .then((j) => vivo && setPessoas(novosPrimeiro(j.pessoas)))
      .catch(() => vivo && setPessoas([]));
    return () => {
      vivo = false;
    };
  }, []);
  const lista = (pessoas ?? []).filter((p) => !escondido(p.username));
  const total = lista.length;
  const ordem = lista.map((_, i) => lista[(i + giro) % total]!);
  const nomes = ordem.map((p) => p.username).join(" ");
  // Só conta como visto o cartão que passou mesmo pela tela.
  useEffect(() => {
    if (!nomes || !faixa.current) return;
    const quem = new Map([...faixa.current.children].map((li, i) => [li, nomes.split(" ")[i]!]));
    const olho = new IntersectionObserver((vs) => {
      const vistos = vs.filter((v) => v.isIntersecting).map((v) => quem.get(v.target)!);
      if (vistos.length) marcarVistos(vistos);
    }, { threshold: 0.6 });
    quem.forEach((_, li) => olho.observe(li));
    return () => olho.disconnect();
  }, [nomes]);
  if (pessoas && !total) return null;
  const passar = (lado: 1 | -1) => {
    const el = faixa.current;
    const [a, b] = [el?.children[0] as HTMLElement | undefined, el?.children[1] as HTMLElement | undefined];
    if (!el || !a || !b) return;
    const passo = b.offsetLeft - a.offsetLeft;
    const cabem = Math.max(1, Math.round(el.clientWidth / passo));
    const antes = el.scrollLeft;
    const aqui = Math.floor(antes / passo + 0.05);
    // Perto da ponta, os cartões que já passaram vão para o outro lado: a fileira dá a volta sem rebobinar.
    const mudar = lado === 1 ? (aqui + 2 * cabem > total ? aqui : 0) : aqui < cabem ? aqui - cabem : 0;
    if (mudar) {
      flushSync(() => setGiro((g) => (((g + mudar) % total) + total) % total));
      el.scrollTo({ left: antes - mudar * passo, behavior: "instant" });
    }
    const destino = (lado === 1 ? Math.ceil(antes / passo - 0.05) : aqui) - mudar + lado * cabem;
    el.scrollTo({ left: destino * passo, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  const seta = (lado: 1 | -1, rotulo: string, Icone: LucideIcon) => (
    <button type="button" onClick={() => passar(lado)} aria-label={rotulo} aria-controls="lista-pessoas" className="grid size-11 place-items-center rounded-full bg-sunken hover:text-link"><Icone className="size-5" aria-hidden /></button>
  );
  return (
    <section ref={secao} id="pessoas" tabIndex={-1} aria-labelledby="h-pessoas" className="hidden scroll-mt-24 outline-none logado:block">
      <Cabecalho id="h-pessoas" titulo="Pessoas para conhecer" longo>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/pessoas" className={`${LINK_SECAO} max-sm:hidden sm:mr-2`}>Ver mais</Link>
          <span className={`flex gap-2 ${total > 5 ? "" : total > 3 ? "lg:hidden" : total > 2 ? "sm:hidden" : "hidden"}`}>
            {seta(-1, "Pessoas anteriores", ChevronLeft)}
            {seta(1, "Próximas pessoas", ChevronRight)}
          </span>
        </div>
      </Cabecalho>
      <ul ref={faixa} id="lista-pessoas" className={FAIXA}>
        {pessoas
          ? ordem.map((p) => <CartaoPessoa key={p.username} p={p} className="snap-start" onDispensar={() => (dispensar(p.username), secao.current?.focus({ preventScroll: true }))} />)
          : Array.from({ length: 5 }, (_, i) => <li key={i}><Esqueleto className="h-[236px] rounded-3xl" /></li>)}
      </ul>
      <Link to="/pessoas" className={`${BOTAO_SECUNDARIO} mt-4 w-full sm:hidden`}>Ver mais pessoas</Link>
    </section>
  );
}
