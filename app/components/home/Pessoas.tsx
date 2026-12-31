// "Pessoas para conhecer" na página inicial, só para quem entrou (docs/plano-pessoas.md). Igual ao "Seu dia": a página é a mesma para
// todos, a lista vem de /api/eu/pessoas no navegador (embaralhada a cada visita) e o bloco some quando não há ninguém.
// Duas setas, que dão a volta, e "Ver mais" (/pessoas). Nunca dizer quantas pessoas existem (dono, 2026-12-31).
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { BOTAO_SECUNDARIO, Esqueleto } from "~/components/base";
import { CartaoPessoa } from "~/components/social/CartaoPessoa";
import { useDispensados } from "~/components/social/usar-dispensados";
import { marcarVistos, novosPrimeiro } from "~/components/social/usar-vistos";
import type { PessoaDaChegada } from "~/server/social/chegada.server";
import { Cabecalho, LINK_SECAO } from "./Cabecalho";

/** 4 no celular (duas fileiras), 3 no tablet e 5 no computador (a tela esconde as que sobram). */
const NA_TELA = 5;
const GRADE = "grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4";
const lugar = (i: number) => (i === 4 ? "max-lg:hidden" : i === 3 ? "sm:max-lg:hidden" : "");

export function Pessoas() {
  const [pessoas, setPessoas] = useState<PessoaDaChegada[] | null>(null);
  const [inicio, setInicio] = useState(0);
  const { escondido, dispensar } = useDispensados();
  const secao = useRef<HTMLElement>(null);
  const grade = useRef<HTMLUListElement>(null);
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
  const visiveis = Array.from({ length: Math.min(NA_TELA, total) }, (_, i) => lista[(inicio + i) % total]!);
  const naTela = visiveis.map((p) => p.username).join(" ");
  useEffect(() => {
    if (naTela) marcarVistos(naTela.split(" "));
  }, [naTela]);
  if (pessoas && !total) return null;
  const passar = (lado: 1 | -1) => {
    // Anda o tanto de cartões que esta tela mostra.
    const cabem = [...(grade.current?.children ?? [])].filter((li) => (li as HTMLElement).offsetParent !== null).length || 1;
    setInicio((v) => (((v + lado * cabem) % total) + total) % total);
  };
  const seta = (lado: 1 | -1, rotulo: string, Icone: LucideIcon) => (
    <button type="button" onClick={() => passar(lado)} aria-label={rotulo} aria-controls="lista-pessoas" className="grid size-11 place-items-center rounded-full bg-sunken hover:text-link"><Icone className="size-5" aria-hidden /></button>
  );
  return (
    <section ref={secao} id="pessoas" tabIndex={-1} aria-labelledby="h-pessoas" className="hidden scroll-mt-24 outline-none logado:block">
      <Cabecalho id="h-pessoas" titulo="Pessoas para conhecer" longo>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/pessoas" className={`${LINK_SECAO} max-sm:hidden sm:mr-2`}>Ver mais</Link>
          <span className={`flex gap-2 ${total > 5 ? "" : total > 4 ? "lg:hidden" : total > 3 ? "max-sm:hidden lg:hidden" : "hidden"}`}>
            {seta(-1, "Pessoas anteriores", ChevronLeft)}
            {seta(1, "Próximas pessoas", ChevronRight)}
          </span>
        </div>
      </Cabecalho>
      <ul ref={grade} id="lista-pessoas" className={GRADE}>
        {pessoas
          ? visiveis.map((p, i) => <CartaoPessoa key={p.username} p={p} className={lugar(i)} onDispensar={() => (dispensar(p.username), secao.current?.focus({ preventScroll: true }))} />)
          : Array.from({ length: NA_TELA }, (_, i) => <li key={i} className={lugar(i)}><Esqueleto className="h-[236px] rounded-3xl" /></li>)}
      </ul>
      <Link to="/pessoas" className={`${BOTAO_SECUNDARIO} mt-4 w-full sm:hidden`}>Ver mais pessoas</Link>
    </section>
  );
}
