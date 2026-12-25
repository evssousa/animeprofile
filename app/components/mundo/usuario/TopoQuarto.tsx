// Topo das telas públicas do Quarto Otaku: título de um lado e as quatro abas do outro. Decorar e Avatar só aparecem para quem tem
// sessão (pelo CSS, porque /quartos é igual para todos). Em Decorar e Avatar, no celular, sobra só a linha das abas: o quarto vem logo.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { DoorOpen, House, Paintbrush, Shirt, type LucideIcon } from "lucide-react";
import { Eyebrow } from "~/components/base";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { CONTEINER } from "~/lib/layout";

export type AbaQuarto = "inicio" | "decorar" | "avatar" | "visitar";

const ABAS: { id: AbaQuarto; to: string; nome: string; icone: LucideIcon; conta?: boolean }[] = [
  { id: "inicio", to: "/quarto", nome: "Início", icone: House },
  { id: "decorar", to: "/quarto/decorar", nome: "Decorar", icone: Paintbrush, conta: true },
  { id: "avatar", to: "/quarto/avatar", nome: "Avatar", icone: Shirt, conta: true },
  { id: "visitar", to: "/quartos", nome: "Visitar", icone: DoorOpen },
];

const TEXTO: Record<AbaQuarto, { h1: ReactNode; intro: string }> = {
  inicio: { h1: <>Seu canto, <span className="text-gradient-brand">sua vibe</span></>, intro: "Decore o quarto, vista o seu boneco e encontre a galera." },
  decorar: { h1: "Decorar", intro: "Escolha um móvel e toque no quarto para colocar." },
  avatar: { h1: "Avatar", intro: "É ele que aparece no seu quarto e nas visitas." },
  visitar: { h1: <>Quartos da <span className="text-gradient-brand">galera</span></>, intro: "Entre, curta e mande um oi pelo seu boneco." },
};

export function TopoQuarto({ aba }: { aba: AbaQuarto }) {
  const t = TEXTO[aba];
  const enxuto = aba === "decorar" || aba === "avatar";
  return (
    <header className={`relative ${CONTEINER} ${enxuto ? "pt-4 pb-4 lg:pt-10 lg:pb-7" : "pt-8 pb-6 sm:pt-10 lg:pb-8"}`}>
      <BrilhoTopo />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <div className={enxuto ? "max-lg:sr-only" : undefined}>
          <Eyebrow>Quarto Otaku</Eyebrow>
          <h1 className="mt-2 font-display text-3xl leading-tight font-bold text-balance md:text-4xl">{t.h1}</h1>
          <p className="mt-3 max-w-[62ch] text-[1.05rem] leading-relaxed text-ink-soft text-pretty sm:text-lg">{t.intro}</p>
        </div>
        <nav aria-label="Seções do Quarto Otaku" className="shrink-0">
          <ul className="flex gap-1.5 sm:gap-2">
            {ABAS.map(({ id, to, nome, icone: Icone, conta }) => (
              <li key={id} className={`logado:flex-auto sm:!flex-none ${conta ? "hidden logado:block" : ""}`}>
                <Link
                  to={to}
                  aria-current={aba === id ? "page" : undefined}
                  className={`flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[0.95rem] font-semibold whitespace-nowrap transition-colors max-sm:logado:px-1.5 max-[359px]:text-[0.85rem] sm:px-4 ${aba === id ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}
                >
                  <Icone className="size-4 max-sm:hidden" aria-hidden />
                  {nome}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
