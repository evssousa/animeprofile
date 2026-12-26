// O bloco logo abaixo do destaque da home. Os dois saem no HTML (que é igual para todos) e o CSS mostra um: `SeuDia` para quem tem
// sessão (os dados vêm de /api/eu/dia, no navegador) e `Convite` para quem não tem.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight, Trophy } from "lucide-react";
import { CARTAO, Esqueleto } from "~/components/base";
import { falta, nf, plural } from "~/components/economia/checkin/util";
import { MiniPacote } from "~/components/pacotes/PelePacote";
import { Bau, BOTAO_OURO, Cena, Moeda } from "~/components/recompensas/Bau";
import { PACOTES, proximoTipo, type TipoPacote } from "~/lib/economia/pacotes";
import type { SeuDiaDados } from "~/routes/api.eu-dia";

export const BOTAO_BRANCO = "inline-flex min-h-12 items-center justify-center rounded-2xl bg-white px-5 font-display text-base font-bold whitespace-nowrap text-[#7d1f1b] transition hover:bg-[#ffe9e2]";

/** O dia de quem está logado (/api/eu/dia, no navegador): null enquanto busca, "nada" sem sessão ou com erro. */
export function useSeuDia(ligado = true) {
  const [dia, setDia] = useState<SeuDiaDados | null | "nada">(null);
  useEffect(() => {
    if (!ligado || !document.documentElement.dataset.logado) return;
    let vivo = true;
    fetch("/api/eu/dia", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => vivo && setDia(j?.dia ?? "nada"))
      .catch(() => vivo && setDia("nada"));
    return () => {
      vivo = false;
    };
  }, [ligado]);
  return dia;
}

export function SeuDia() {
  const dia = useSeuDia();
  if (dia === "nada" || (dia && !dia.checkin && !dia.missoes && !dia.pacote)) return null;
  const lado = !dia || Boolean(dia.missoes || dia.pacote);
  const doisLados = lado && (!dia || Boolean(dia.checkin));
  return (
    <section aria-label="Seu dia" className={`hidden grid-cols-1 gap-3 sm:gap-4 logado:grid ${doisLados ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : ""}`}>
      {dia ? dia.checkin && <BauDoDia c={dia.checkin} /> : <Esqueleto className="min-h-48 rounded-3xl" />}
      {lado && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-1">
          {dia ? (
            <>
              {dia.missoes && <LinhaMissoes m={dia.missoes} />}
              {dia.pacote && <LinhaPacote p={dia.pacote} />}
            </>
          ) : (
            <>
              <Esqueleto className="min-h-20 rounded-3xl" />
              <Esqueleto className="min-h-20 rounded-3xl" />
            </>
          )}
        </div>
      )}
    </section>
  );
}

function BauDoDia({ c }: { c: NonNullable<SeuDiaDados["checkin"]> }) {
  return (
    <Cena aberta={c.feito} aria-label="Check-in de hoje" className="cena--lado flex items-center gap-3.5 py-4.5 pr-4 pl-3 sm:gap-7 sm:px-7">
      <Bau aberto={c.feito} className="w-24 shrink-0 min-[360px]:w-31 sm:w-48" />
      <div className="min-w-0">
        {c.feito ? (
          <>
            <h2 className="font-display text-2xl leading-tight font-bold text-balance sm:text-3xl">Baú de hoje aberto!</h2>
            <p className="mt-1 mb-3 text-sm text-[#ffe3d3] sm:text-base">
              O próximo vem em <b className="whitespace-nowrap text-white">{falta(c.proxima, Date.now())}</b>, com <b className="whitespace-nowrap text-white">+{nf.format(c.amanha)} AP</b>.
            </p>
            <Link to="/check-in" className={BOTAO_BRANCO}>
              Ver a cartela
            </Link>
          </>
        ) : (
          <>
            <h2 className="flex items-center gap-1.5 font-display text-[1.75rem] leading-none font-extrabold tracking-tight tabular-nums min-[360px]:text-4xl sm:text-5xl">
              <span aria-hidden>+{nf.format(c.coins)}</span>
              <Moeda className="size-[0.8em]" />
              <span className="sr-only">Mais {nf.format(c.coins)} AP Coins no baú de hoje</span>
            </h2>
            <p className="mt-1.5 mb-3 text-sm text-[#ffdcd2] sm:text-base">
              {c.sequencia > 0 ? `Seu baú de hoje está esperando. ${nf.format(c.sequencia)} ${plural(c.sequencia, "dia seguido", "dias seguidos")}.` : "Seu baú de hoje está esperando."}
            </p>
            <Link to="/check-in" className={`${BOTAO_OURO} h-12 rounded-2xl px-5 text-[1.05rem]`}>
              Abrir o baú
            </Link>
          </>
        )}
      </div>
    </Cena>
  );
}

const Linha = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className={`${CARTAO} flex min-h-20 items-center gap-3.5 rounded-3xl px-4 py-3 transition-colors hover:border-brand/40`}>
    {children}
    <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
  </Link>
);

function LinhaMissoes({ m }: { m: NonNullable<SeuDiaDados["missoes"]> }) {
  return (
    <Linha to="/missoes">
      <span className="missao-fig size-12 shrink-0 place-items-center rounded-2xl [--cor:#7a4be0]" aria-hidden>
        <Trophy className="size-5.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg leading-tight font-bold">Missões de hoje</span>
        <span className="block text-sm text-ink-soft">
          {m.prontas > 0 ? (
            <b className="text-coin">{m.prontas === 1 ? "1 prêmio pronto para pegar" : `${m.prontas} prêmios prontos para pegar`}</b>
          ) : m.apRestante > 0 ? (
            <>
              Ainda dá para ganhar <b className="whitespace-nowrap text-coin">{nf.format(m.apRestante)} AP</b>
            </>
          ) : (
            `${m.feitas} de ${m.total} feitas`
          )}
        </span>
      </span>
    </Linha>
  );
}

function LinhaPacote({ p }: { p: NonNullable<SeuDiaDados["pacote"]> }) {
  const tipo = proximoTipo(p);
  const pronto = p.gratis || p.diario || p.ap >= p.alvo;
  return (
    <Linha to="/figurinhas">
      <span className="-my-1 shrink-0 -rotate-5 px-1">
        <MiniPacote tipo={tipo} largura={38} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg leading-tight font-bold">{p.gratis ? "Seu primeiro pacote é grátis" : p.diario ? "O pacote de hoje é grátis" : pronto ? "Já dá para abrir um pacote!" : `Faltam ${nf.format(p.alvo - p.ap)} AP para o ${PACOTES[tipo].nome}`}</span>
        {pronto ? (
          <span className="block text-sm text-ink-soft">{PACOTES[tipo].quantas} figurinhas esperando por você</span>
        ) : (
          <span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-sunken" style={{ "--c": `${Math.max(0, (p.ap / p.alvo) * 100)}%` } as CSSProperties} aria-hidden>
            <span className="block h-full w-(--c) rounded-full bg-linear-to-r from-[#ff8f2e] to-[#ffcf5c]" />
          </span>
        )}
      </span>
    </Linha>
  );
}

/** O pacotinho inclinado das faixas vermelhas, em três tamanhos de tela. */
export const PacoteDaFaixa = ({ tipo }: { tipo: TipoPacote }) => (
  <span className="shrink-0 -rotate-6">
    <span className="block min-[360px]:hidden">
      <MiniPacote tipo={tipo} largura={70} />
    </span>
    <span className="block max-[359px]:hidden sm:hidden">
      <MiniPacote tipo={tipo} largura={92} />
    </span>
    <span className="hidden sm:block">
      <MiniPacote tipo={tipo} largura={118} />
    </span>
  </span>
);

/** Para quem não tem sessão. Só promete o pacote grátis com cadastro e figurinhas abertos. */
export function Convite({ cadastro, figurinhas, titulo, texto }: { cadastro: boolean; figurinhas: boolean; /** Trocam o texto padrão enquanto o cadastro está aberto. */ titulo?: string; texto?: string }) {
  const pacote = cadastro && figurinhas;
  return (
    <Cena aria-label="Faça parte" className="cena--lado cena--convite flex items-center gap-4.5 px-5 py-6 sm:gap-10 sm:px-10 lg:px-14 logado:hidden!">
      {pacote && <PacoteDaFaixa tipo="gratis" />}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-x-10 gap-y-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-[1.45rem] leading-tight font-bold text-balance sm:text-3xl lg:text-4xl">{cadastro && titulo ? titulo : pacote ? "Seu primeiro pacote de figurinhas é grátis" : "Faça parte da comunidade"}</h2>
          <p className="mt-1.5 max-w-xl text-sm text-[#ffdcd2] sm:text-base">
            {cadastro && texto
              ? texto
              : pacote
              ? `Crie sua conta e abra ${PACOTES.gratis.quantas} figurinhas dos seus animes. Depois, ganhe AP Coins todo dia para abrir mais.`
              : cadastro
                ? "Crie sua conta grátis, comente nas matérias e ganhe AP Coins todo dia."
                : "Entre na sua conta para continuar sua sequência e juntar AP Coins."}
          </p>
        </div>
        <Link to={cadastro ? "/cadastro" : "/login"} className={BOTAO_BRANCO}>
          {cadastro ? "Criar conta grátis" : "Entrar"}
        </Link>
      </div>
    </Cena>
  );
}
