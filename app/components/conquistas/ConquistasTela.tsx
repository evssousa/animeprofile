// Página /conquistas: o resumo com o próximo emblema de data, as que estão quase saindo, as trilhas e os emblemas. docs/plano-conquistas.md.
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link, useRevalidator } from "react-router";
import { Eyebrow } from "~/components/base";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { Cabecalho, LINK_SECAO } from "~/components/home/Cabecalho";
import { Janela, Medalha } from "~/components/perfil/Conquistas";
import { mini } from "~/lib/images";
import { PAGINA } from "~/lib/layout";
import { MAX_CONQUISTAS } from "~/lib/perfil/conquistas";
import { falta, type EmblemaVisto, type MedalhaVista } from "~/lib/perfil/trilhas";
import type { Rarity } from "~/lib/stickers";
import type { PaginaConquistas } from "~/server/perfil/pagina-conquistas.server";
import { Detalhe, type Aberto } from "./Detalhe";
import { MedalhaEstado, Selo } from "./MedalhaEstado";
import { Trilha } from "./Trilha";

const PLURAL: Record<Rarity, string> = { comum: "Comuns", raro: "Raras", epico: "Épicas", lendario: "Lendárias" };
const n = (v: number) => v.toLocaleString("pt-BR");
const BRANCO = "inline-flex min-h-11 items-center justify-center rounded-full bg-white px-4 text-sm sm:px-6 sm:text-[15px] font-semibold text-[#2a1115] hover:opacity-90";

function Destaque({ e, sessao, onAbrir }: { e: EmblemaVisto; sessao: boolean; onAbrir: () => void }) {
  const variosDias = e.data.includes(" a ");
  const cumpriu = e.valor >= e.meta;
  const selo = e.em === 0 ? (variosDias ? `Valendo até ${e.data.split(" a ")[1]}` : `Só hoje, ${e.data}`) : e.em === 1 ? `${variosDias ? "Começa" : "Só"} amanhã, ${variosDias ? e.data.split(" a ")[0] : e.data}` : `Próximo: ${e.data}`;
  return (
    <aside aria-labelledby="h-destaque" className="grid grid-cols-[116px_minmax(0,1fr)] items-center gap-3.5 rounded-[26px] bg-[radial-gradient(340px_260px_at_20%_30%,#7a2b22,#2a1115_75%)] py-4 pr-4 pl-2.5 text-white shadow-card sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-[22px] sm:py-5 sm:pr-6 sm:pl-4">
      {e.imagem ? <img src={mini(e.imagem, 640)} alt="" className="aspect-square w-full object-contain" /> : <span />}
      <div className="min-w-0">
        <span className="mb-2.5 inline-block rounded-full bg-[#ffb330] px-3 py-0.5 text-sm font-bold text-[#3a1d00]">{selo}</span>
        <h2 id="h-destaque" className="font-display text-[1.3rem] leading-tight font-bold text-balance sm:text-[1.6rem]">{e.nome}</h2>
        <p className="mt-2 text-sm text-[#f0d5d0] sm:text-[15px]">{cumpriu ? "Você conseguiu! O emblema chega em até 10 minutos." : `${e.como} Depois, só no ano que vem.`}</p>
        {sessao && e.em === 0 && !cumpriu && e.meta > 1 && <p className="mt-2 font-display font-bold tabular-nums">{n(e.valor)} de {n(e.meta)}, {falta(e)}</p>}
        {sessao && e.em === 0 && !cumpriu && e.acao ? <Link to={e.acao.to} className={`${BRANCO} mt-4`}>{e.acao.rotulo}</Link> : <button type="button" onClick={onAbrir} className={`${BRANCO} mt-4`}>Ver o emblema</button>}
      </div>
    </aside>
  );
}

function Perto({ m, sessao }: { m: MedalhaVista; sessao: boolean }) {
  return (
    <li className="grid grid-cols-[72px_minmax(0,1fr)] content-between items-center gap-x-[18px] rounded-[22px] border border-line bg-surface p-4 shadow-card sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:p-5 lg:grid-cols-[96px_minmax(0,1fr)]">
      <MedalhaEstado m={m} aberta className="w-full" />
      <div className="min-w-0">
        <h3 className="font-display text-xl leading-tight font-bold">{m.nome}</h3>
        <p className="mt-1 text-sm text-ink-soft">{m.como}</p>
        {sessao && m.valor > 0 && <p className="mt-2 font-display text-[17px] leading-tight font-bold tabular-nums">{n(m.valor)} de {n(m.meta)}, {falta(m)}</p>}
      </div>
      {m.acao && <Link to={m.acao.to} className="col-span-full mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-sunken px-[18px] text-center text-sm font-semibold hover:text-link sm:max-lg:col-span-1 sm:max-lg:mt-0">{m.acao.rotulo}</Link>}
    </li>
  );
}

const Sub = ({ children }: { children: string }) => <p className="-mt-2 mb-[18px] text-[15px] text-ink-soft sm:-mt-3">{children}</p>;

export function ConquistasTela({ sessao, p }: { sessao: boolean; p: PaginaConquistas }) {
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const [escolhendo, setEscolhendo] = useState(false);
  const { revalidate } = useRevalidator();
  const total = p.total.reduce((s, r) => s + r.todas, 0);
  const tem = p.total.reduce((s, r) => s + r.tem, 0);
  const pct = total ? Math.round((tem / total) * 100) : 0;
  return (
    <div className="relative">
      <Selo />
      <BrilhoTopo />
      <div className={`relative ${PAGINA}`}>
        <div className={`grid items-center gap-7 lg:gap-12 ${p.destaque ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)]" : ""}`}>
          <div className="min-w-0">
            <Eyebrow>Conquistas</Eyebrow>
            <h1 className="mt-1 font-display text-3xl font-bold text-balance md:text-4xl">Mostre até onde <span className="text-gradient-brand">você chegou.</span></h1>
            <p className="mt-2 max-w-2xl text-ink-soft">{sessao ? "Você ganha usando o site, e elas ficam no seu perfil, para todo mundo ver." : "Medalhas que você ganha usando o site. Elas ficam no seu perfil, para todo mundo ver."}</p>
            <p className="mt-6 flex items-baseline gap-2.5">
              <b className="font-display text-[3.25rem] leading-none font-bold tabular-nums">{sessao ? tem : total}</b>
              <span className="text-ink-soft">{sessao ? `de ${total} medalhas` : `medalhas${p.emblemas.length ? ` e ${p.emblemas.length} emblemas` : ""} para ganhar`}</span>
            </p>
            {sessao && <div role="img" aria-label={`${pct}% das medalhas`} className="mt-3.5 h-2.5 max-w-[560px] overflow-hidden rounded-full bg-[#e6e0e0] dark:bg-[#2c2a2b]"><div className="h-full rounded-full bg-gradient-brand" style={{ width: `${pct}%` }} /></div>}
            <ul className="mt-5 flex flex-wrap gap-x-[18px] gap-y-2.5 text-sm lg:grid lg:w-fit lg:grid-cols-2 lg:gap-x-10 text-ink-soft">
              {p.total.filter((r) => r.todas > 0).map((r) => (
                <li key={r.raridade} className="flex items-center gap-2">
                  <Medalha c={{ raridade: r.raridade, icone: "Trophy", imagem: null }} className="w-[34px]" />
                  <span>{PLURAL[r.raridade]} <b className="text-ink tabular-nums">{sessao ? `${r.tem}/${r.todas}` : r.todas}</b></span>
                </li>
              ))}
            </ul>
          </div>
          {p.destaque && <Destaque e={p.destaque} sessao={sessao} onAbrir={() => setAberto({ emblema: p.destaque! })} />}
        </div>

        {!sessao && (
          <section aria-labelledby="h-convite" className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-[22px] border border-brand/40 bg-surface px-6 py-5 shadow-card">
            <div className="min-w-0">
              <h2 id="h-convite" className="font-display text-[1.3rem] leading-tight font-bold">Crie a sua conta e comece a ganhar</h2>
              <p className="mt-1 text-ink-soft">A primeira medalha já vem com o cadastro. É grátis.</p>
            </div>
            <BotoesConta redirect="/conquistas" criar="Criar conta grátis" className="inline-flex min-h-11 items-center justify-center rounded-full bg-gradient-brand px-6 text-[15px] font-semibold hover:opacity-90" />
          </section>
        )}

        {p.perto.medalhas.length > 0 && (
          <section aria-labelledby="h-perto" className="mt-10 sm:mt-[52px]">
            <Cabecalho id="h-perto" titulo={p.perto.comeco ? "Comece por aqui" : "Quase lá"} />
            <Sub>{p.perto.comeco ? "Bons primeiros passos para ganhar medalhas." : "As três que estão mais perto de sair."}</Sub>
            <ul className="grid gap-4 lg:grid-cols-3">{p.perto.medalhas.map((m) => <Perto key={m.id} m={m} sessao={sessao} />)}</ul>
          </section>
        )}

        <section aria-labelledby="h-trilhas" className="mt-10 sm:mt-[52px]">
          <Cabecalho id="h-trilhas" titulo="Trilhas">
            {p.escolha.length > MAX_CONQUISTAS && <button type="button" onClick={() => setEscolhendo(true)} className={LINK_SECAO}>Escolher as {MAX_CONQUISTAS} do perfil <ChevronRight className="size-4" aria-hidden /></button>}
          </Cabecalho>
          <Sub>Cada medalha abre caminho para a seguinte. Toque numa para ver os detalhes.</Sub>
          <div className="grid grid-cols-12 gap-3 sm:gap-4">{p.trilhas.map((t) => <Trilha key={t.id} t={t} sessao={sessao} onAbrir={(medalha) => setAberto({ medalha })} />)}</div>
        </section>

        {p.emblemas.length > 0 && (
          <section aria-labelledby="h-datas" className="mt-10 sm:mt-[52px]">
            <Cabecalho id="h-datas" titulo="Emblemas de data" />
            <Sub>Cada um só sai na própria data. Perdeu? Ele volta no ano seguinte.</Sub>
            <ul className="grid grid-cols-3 gap-x-3 gap-y-[22px] sm:grid-cols-4 lg:grid-cols-6">
              {p.emblemas.map((e) => {
                const aceso = e.tem || (e.em !== null && e.em <= 1);
                return (
                  <li key={e.id} className="min-w-0">
                    <button type="button" onClick={() => setAberto({ emblema: e })} className="group w-full rounded-[18px] text-center">
                      {e.imagem && <img src={mini(e.imagem, 320)} alt="" loading="lazy" className={`mx-auto block aspect-square w-[min(100%,132px)] object-contain transition-transform group-hover:scale-105 motion-reduce:transform-none ${aceso ? "" : "opacity-45 grayscale"}`} />}
                      <span className={`mt-2 block text-[13px] leading-tight font-semibold text-balance [overflow-wrap:anywhere] sm:text-sm ${aceso ? "" : "text-ink-soft"}`}>{e.nome}</span>
                      <span className={`mt-0.5 block text-[13px] tabular-nums ${e.tem ? "font-semibold text-ok" : aceso ? "font-bold text-coin" : "text-ink-soft"}`}>{e.tem ? "Ganho" : e.em === 0 || e.em === 1 ? e.quando : e.data}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
      {aberto && <Detalhe aberto={aberto} sessao={sessao} onFechar={() => setAberto(null)} />}
      {escolhendo && <Janela todas={p.escolha} escolher titulo="" onSalvo={() => void revalidate()} onFechar={() => setEscolhendo(false)} />}
    </div>
  );
}
