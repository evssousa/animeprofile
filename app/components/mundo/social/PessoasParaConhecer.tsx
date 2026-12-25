// "Pessoas para conhecer" (aba Visitar): a página é igual para todos, então a lista chega pelo navegador, só para quem tem sessão.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { X } from "lucide-react";
import { Cabecalho } from "~/components/home/Cabecalho";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { useRelacao } from "~/components/social/use-relacao";
import { useDispensados } from "~/components/social/usar-dispensados";
import type { Relacao } from "~/lib/social/relacoes";

type Pessoa = { nome: string; username: string; retrato: string | null; relacao: Relacao; motivo?: string };

/** `sobra`: no computador só cabem quatro. */
function Cartao({ p, sobra, onDispensar }: { p: Pessoa; sobra: boolean; onDispensar: () => void }) {
  const v = useRelacao(p.username, p.relacao);
  return (
    <li className={`relative w-36 shrink-0 snap-start text-center lg:w-auto ${sobra ? "lg:hidden" : ""}`}>
      <Link to={`/u/${p.username}/quarto`} aria-label={`Quarto de ${p.nome}`} className="group block">
        <span className="palco-creme grid aspect-square place-items-end justify-center overflow-hidden rounded-[20px] lg:aspect-[16/12]">
          {p.retrato ? <img src={p.retrato} alt="" loading="lazy" className="h-[90%] w-auto object-contain transition-transform group-hover:scale-105 motion-reduce:transition-none" /> : <span className="m-auto font-display text-5xl font-bold text-[#c2352b]">{p.nome.charAt(0).toUpperCase()}</span>}
        </span>
        <span className="mt-2.5 block truncate font-semibold">{p.nome}</span>
      </Link>
      <button type="button" onClick={onDispensar} aria-label={`Agora não: esconder ${p.nome} por 30 dias`} title="Agora não" className="absolute top-1 right-1 grid size-9 place-items-center rounded-full text-[#6b5a50] hover:bg-black/5">
        <X className="size-4" aria-hidden />
      </button>
      <p className="mb-2 truncate text-xs text-ink-soft">{p.motivo ?? `@${p.username}`}</p>
      <BotaoSeguir v={v} username={p.username} nome={p.nome} compacto />
    </li>
  );
}

export function PessoasParaConhecer() {
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const { escondido, dispensar } = useDispensados();
  useEffect(() => {
    if (!document.documentElement.dataset.logado) return;
    let vivo = true;
    fetch("/api/eu/quarto?conhecer=1", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { pessoas?: Pessoa[] } | null) => vivo && setPessoas(j?.pessoas ?? []))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  useEffect(() => {
    if (pessoas.length && location.hash === "#conhecer") document.getElementById("conhecer")?.scrollIntoView();
  }, [pessoas]);
  const lista = pessoas.filter((p) => !escondido(p.username)).slice(0, 8);
  if (!lista.length) return null;
  return (
    <section id="conhecer" aria-labelledby="h-conhecer" className="scroll-mt-20">
      <Cabecalho id="h-conhecer" titulo="Pessoas para conhecer" />
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-3.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-0">
        {lista.map((p, i) => (
          <Cartao key={p.username} p={p} sobra={i >= 4} onDispensar={() => dispensar(p.username)} />
        ))}
      </ul>
    </section>
  );
}
