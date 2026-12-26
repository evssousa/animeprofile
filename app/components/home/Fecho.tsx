// Fim da home: o que dá para fazer no site, com peças de verdade (quarto, bonecos, capas da temporada, baú), e as dúvidas de quem chega.
// Cada bloco só aparece com o sistema dele aberto.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronDown, ChevronRight } from "lucide-react";
import { BOTAO_MARCA, CARTAO } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import { Bau, Cena } from "~/components/recompensas/Bau";
import { BOTAO_BRANCO } from "./SeuDia";

const Texto = ({ titulo, children, claro = false }: { titulo: string; children: ReactNode; claro?: boolean }) => (
  <>
    <h3 className="font-display text-[1.35rem] leading-tight font-bold text-balance sm:text-2xl">{titulo}</h3>
    <p className={`mt-1.5 text-[15px] leading-relaxed text-pretty sm:text-base ${claro ? "text-[#ffdcd2]" : "text-ink-soft"}`}>{children}</p>
  </>
);
const Ir = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="mt-2 inline-flex min-h-11 items-center gap-0.5 font-semibold text-link after:absolute after:inset-0 hover:underline">
    {children} <ChevronRight className="size-4.5" aria-hidden />
  </Link>
);
const boneco = (n: string) => `/mundo/exemplo/b-${n}.webp`;

export function OQueFazer({ capas, ranking }: { /** Capas da temporada, do banco. */ capas: string[]; /** O pódio do mês, quando há 3 contas. */ ranking?: ReactNode }) {
  const sis = useSistemas();
  const quarto = sis("quarto").visivel, moedas = sis("checkin").visivel || sis("missoes").visivel, amigos = sis("amigos").visivel || sis("perfil").visivel;
  const tres = capas.slice(0, 3);
  return (
    <section aria-labelledby="o-que-fazer">
      <h2 id="o-que-fazer" className="font-display text-[1.45rem] leading-tight font-bold min-[360px]:text-[1.6rem] sm:text-3xl">
        O que dá para fazer aqui
      </h2>
      <p className="mt-1.5 mb-4 max-w-2xl text-[15px] leading-relaxed text-ink-soft sm:mb-6 sm:text-lg">
        O Anime Profile junta notícias, calendário de episódios e um canto só seu para colecionar, decorar e encontrar outros fãs.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        {quarto && (
          <article className="relative flex flex-col overflow-clip rounded-3xl bg-[#f4e6d8] p-5 sm:p-7 lg:col-span-7 lg:row-span-2 dark:bg-[#2b2027]">
            <Texto titulo="Monte seu quarto em 3D">Escolha móveis, piso, parede e até o clima da janela. Vista seu boneco e deixe a porta aberta: seus amigos entram, brincam com ele e você retribui a visita.</Texto>
            <Ir to="/quarto">Montar meu quarto</Ir>
            <img src="/mundo/exemplo/q-ana.webp" alt="" width={945} height={827} loading="lazy" className="mx-auto mt-auto w-full max-w-125 pt-3" />
          </article>
        )}
        <article className={`${CARTAO} relative flex items-center gap-4 overflow-clip rounded-3xl p-5 sm:gap-6 sm:p-7 ${quarto ? "lg:col-span-5" : "lg:col-span-6"}`}>
          <div className="min-w-0 flex-1">
            <Texto titulo="Não perca o episódio">Veja o que sai hoje, em que horário e onde assistir. Siga um anime e avisamos quando o próximo chegar.</Texto>
            <Ir to="/animes/calendario">Ver calendário</Ir>
          </div>
          {tres.length === 3 && (
            <div className="relative h-36 w-26 shrink-0 max-[359px]:w-21 sm:h-44 sm:w-36" aria-hidden>
              {tres.map((c, i) => (
                <img key={c} src={c} alt="" loading="lazy" decoding="async" className={`absolute aspect-[2/3] w-17 rounded-xl max-[359px]:w-14 object-cover shadow-[0_8px_20px_rgb(0_0_0/0.35)] sm:w-23 ${["top-0 left-0 -rotate-8", "top-[12%] left-[17%] -rotate-1", "top-[24%] right-0 rotate-7"][i]}`} />
              ))}
            </div>
          )}
        </article>
        {moedas && (
          <Cena aria-label="AP Coins" className={`cena--lado flex items-center gap-3 p-5 sm:gap-5 sm:p-7 ${quarto ? "lg:col-span-5" : "lg:col-span-6"}`}>
            <Bau className="w-24 shrink-0 sm:w-34" />
            <div className="min-w-0">
              <Texto titulo="Ganhe moedas todo dia" claro>
                O check-in e as missões rendem AP Coins, que viram figurinhas, móveis e molduras.
              </Texto>
              <Link to={sis("missoes").visivel ? "/missoes" : "/check-in"} className={`${BOTAO_BRANCO} mt-3.5 min-h-11!`}>
                Ver missões
              </Link>
            </div>
          </Cena>
        )}
        {amigos && (
          <article className={`relative flex flex-col gap-x-8 overflow-clip rounded-3xl bg-[#dfe9f8] px-5 pt-5 sm:px-7 sm:pt-7 dark:bg-[#1a2333] ${ranking ? "lg:col-span-7" : "lg:col-span-12 lg:flex-row lg:items-center lg:pt-0"}`}>
            <div className={ranking ? "" : "lg:w-2/5 lg:shrink-0 lg:py-7"}>
              <Texto titulo="Encontre quem gosta do mesmo que você">Seu perfil mostra seu Top 5, seus favoritos e seus álbuns. Comente nas matérias, siga outras pessoas e suba no ranking do mês.</Texto>
              {sis("ranking").visivel && <Ir to="/ranking">Ver quem está no ranking</Ir>}
            </div>
            <div className="mt-3 flex flex-1 items-end justify-center self-stretch sm:gap-2" aria-hidden>
              {["lia", "beto", "ana", "caio", "duda"].map((n, i) => (
                <img key={n} src={boneco(n)} alt="" loading="lazy" decoding="async" className={`-mb-6 h-34 w-auto min-w-0 object-contain object-bottom sm:h-44 ${i > 3 ? "max-[430px]:hidden" : ""}`} />
              ))}
            </div>
          </article>
        )}
        {ranking && <div className="grid lg:col-span-5">{ranking}</div>}
      </div>
    </section>
  );
}

const DUVIDAS: { p: string; r: ReactNode }[] = [
  { p: "É de graça?", r: "Sim. Ler, colecionar figurinhas e montar o quarto não custa nada. O site se mantém com anúncios e parcerias, sempre identificados." },
  { p: "Preciso de conta?", r: "Para ler notícias, ver o calendário e assistir aos vídeos, não. A conta serve para colecionar, comentar, seguir animes e ter seu quarto." },
  { p: "O que são AP Coins?", r: "São as moedas do site. Você ganha no check-in, nas missões e ao subir de nível, e troca por pacotes de figurinhas, móveis e itens de perfil. Elas não valem dinheiro." },
  { p: "De onde vêm as notícias?", r: <>De fontes do Japão e do mundo, citadas em cada matéria. Como apuramos e corrigimos está nos <Link to="/legal/padroes-editoriais" className="font-semibold text-link underline underline-offset-3">padrões editoriais</Link>.</> },
  { p: "Funciona no celular?", r: <>Funciona direto no navegador. Se quiser, <Link to="/como-instalar" className="font-semibold text-link underline underline-offset-3">instale na tela inicial</Link> e ele abre como um aplicativo.</> },
];

export function Duvidas() {
  const cadastro = useSistemas()("cadastro").visivel;
  return (
    <section aria-labelledby="duvidas" className="grid grid-cols-1 gap-x-14 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
      <div>
        <h2 id="duvidas" className="font-display text-[1.45rem] leading-tight font-bold text-balance min-[360px]:text-[1.6rem] sm:text-3xl">
          Chegou agora?
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft sm:text-lg">As respostas rápidas para começar.</p>
        <div className="mt-4 hidden flex-wrap items-center gap-x-5 gap-y-2 lg:flex">
          {cadastro && (
            <Link to="/cadastro" className={`${BOTAO_MARCA} logado:hidden`}>
              Criar conta grátis
            </Link>
          )}
          <Link to="/sobre" className="inline-flex min-h-11 items-center font-semibold text-link hover:underline">
            Conheça o Anime Profile
          </Link>
        </div>
      </div>
      <div className="divide-y divide-line border-y border-line">
        {DUVIDAS.map((d, i) => (
          <details key={d.p} open={i === 0} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
              {d.p}
              <ChevronDown className="size-5 shrink-0 text-ink-soft transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
            </summary>
            <p className="max-w-2xl pb-4.5 text-[15px] leading-relaxed text-ink-soft sm:text-base">{d.r}</p>
          </details>
        ))}
      </div>
      <Link to="/sobre" className="inline-flex min-h-11 items-center font-semibold text-link hover:underline lg:hidden">
        Conheça o Anime Profile
      </Link>
    </section>
  );
}
