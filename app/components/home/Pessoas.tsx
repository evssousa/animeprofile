// "Pessoas para conhecer" na página inicial, só para quem entrou (docs/plano-pessoas.md). Igual ao "Seu dia": a página é a mesma para
// todos, a lista vem de /api/eu/pessoas no navegador e o bloco some quando não há ninguém.
import { useEffect, useRef, useState } from "react";
import { Esqueleto } from "~/components/base";
import { CartaoPessoa } from "~/components/social/CartaoPessoa";
import { useDispensados } from "~/components/social/usar-dispensados";
import type { PessoaDaChegada } from "~/server/social/chegada.server";
import { Cabecalho } from "./Cabecalho";

type Listas = { combinam: PessoaDaChegada[]; novos: PessoaDaChegada[] };
type Aba = keyof Listas;
const ABAS: { chave: Aba; nome: string }[] = [{ chave: "combinam", nome: "Para você" }, { chave: "novos", nome: "Acabaram de chegar" }];
/** No computador cabem cinco; no celular a fila rola. */
const NA_FILA = 10;
const NA_GRADE = 5;
const FILA = "-mx-4 flex snap-x scroll-px-4 gap-3.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0";
const LUGAR = "w-42 shrink-0 snap-start lg:w-auto";

export function Pessoas() {
  const [listas, setListas] = useState<Listas | null | "nada">(null);
  const [escolhida, setEscolhida] = useState<Aba>("combinam");
  const { escondido, dispensar } = useDispensados();
  const secao = useRef<HTMLElement>(null);
  const fila = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!document.documentElement.dataset.logado) return;
    let vivo = true;
    fetch("/api/eu/pessoas", { credentials: "same-origin" })
      .then((r) => (r.ok ? (r.json() as Promise<Listas>) : Promise.reject(new Error(String(r.status)))))
      .then((j) => vivo && setListas(j))
      .catch(() => vivo && setListas("nada"));
    return () => {
      vivo = false;
    };
  }, []);
  if (listas === "nada") return null;
  const de = (a: Aba) => (listas?.[a] ?? []).filter((p) => !escondido(p.username));
  const abas = ABAS.filter((a) => de(a.chave).length > 0);
  if (listas && !abas.length) return null;
  const aba = abas.some((a) => a.chave === escolhida) ? escolhida : (abas[0]?.chave ?? "combinam");
  return (
    <section ref={secao} tabIndex={-1} aria-labelledby="h-pessoas" className="hidden outline-none logado:block">
      <Cabecalho id="h-pessoas" titulo="Pessoas para conhecer" longo to="/pessoas" link="Ver mais" />
      {abas.length > 1 && (
        <div role="group" aria-label="Quem mostrar" className="mb-4 flex flex-wrap gap-1.5">
          {abas.map((a) => (
            <button key={a.chave} type="button" aria-pressed={a.chave === aba} onClick={() => (setEscolhida(a.chave), fila.current?.scrollTo({ left: 0 }))} className={`min-h-11 rounded-full px-4 text-[0.95rem] font-semibold ${a.chave === aba ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}>
              {a.nome}
            </button>
          ))}
        </div>
      )}
      <ul ref={fila} className={FILA}>
        {listas
          ? de(aba).slice(0, NA_FILA).map((p, i) => (
              <CartaoPessoa key={p.username} p={p} className={`${LUGAR} ${i >= NA_GRADE ? "lg:hidden" : ""}`} onDispensar={() => (dispensar(p.username), secao.current?.focus({ preventScroll: true }))} />
            ))
          : Array.from({ length: NA_GRADE }, (_, i) => <li key={i} className={LUGAR}><Esqueleto className="h-[236px] rounded-3xl" /></li>)}
      </ul>
    </section>
  );
}
