// A cena do check-in: o baú do dia fechado (com o prêmio e o botão) ou aberto (o que entrou e quando vem o próximo).
// Estados: sem sessão, primeira vez, sequência guardada, disponível, em risco, resgatado agora e já resgatado (docs/plano-checkin-v2.md).
import type { ReactNode } from "react";
import { Link, type useFetcher } from "react-router";
import { ArrowRight, Flame, Loader2 } from "lucide-react";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useSistemas } from "~/components/layout/UserMenu";
import { Bau, BOTAO_OURO, Cena, Moeda } from "~/components/recompensas/Bau";
import type { EstadoCheckin, PreviaCheckin, ResultadoCheckin } from "~/server/economia/checkin.server";
import { NOME_BAU, falta, nf, plural } from "./util";
import { useContagem } from "./useContagem";

export type Resposta = { ok?: true; intent?: "resgatar" | "comprar-save"; resultado?: ResultadoCheckin; estado?: EstadoCheckin; erro?: string };
type Fetcher = ReturnType<typeof useFetcher<Resposta>>;

const BOTAO_CENA = "h-14 w-full max-w-90 rounded-[18px] px-4 text-[1.1rem]";
const BOTAO_CLARO = "inline-flex min-h-12 w-full max-w-90 items-center justify-center gap-2 rounded-[18px] bg-white px-4 py-2 font-display text-base font-semibold text-[#3b1016] transition hover:bg-[#ffe9e2] disabled:opacity-60";
const dias = (n: number) => `${nf.format(n)} ${plural(n, "dia", "dias")}`;

export function HeroHoje({ estado, previa, agora, fetcher, pedido, resultado, erro }: { estado: EstadoCheckin | null; previa: PreviaCheckin | null; agora: number; fetcher: Fetcher; pedido: string; resultado?: ResultadoCheckin; erro?: string }) {
  const feito = Boolean(estado && (resultado || estado.jaFeito));
  const ciclo = estado && estado.sequencia > 30 ? Math.floor(estado.sequencia / 30) + 1 : 1;
  return (
    <Cena aberta={feito} aria-label="Check-in de hoje" className="cena--checkin">
      <div className="flex min-h-9 items-center justify-between gap-2 px-4 pt-4 text-[13px] font-semibold whitespace-nowrap min-[360px]:text-sm sm:px-6 lg:col-span-2 lg:pt-5">
        {estado && estado.sequencia > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 py-1.5 pr-3.5 pl-2.5 tabular-nums">
            <Flame className="size-5 fill-[#ff9d3c] text-[#ff9d3c]" aria-hidden /> {dias(estado.sequencia)} {plural(estado.sequencia, "seguido", "seguidos")}
          </span>
        ) : (
          <span>Check-in diário</span>
        )}
        <span className="text-right tabular-nums">{!estado || estado.inicio === "nova" ? "30 dias de prêmios" : `Dia ${estado.diaCiclo} de 30${ciclo > 1 ? ` · ciclo ${ciclo}` : ""}`}</span>
      </div>
      <Bau key={feito ? "aberto" : "fechado"} aberto={feito} className="mx-auto w-[min(72vw,20.500rem)] lg:mb-4 lg:w-92" />
      <div className="px-5 pb-6 text-center lg:max-w-120 lg:pr-14 lg:pb-9 lg:pl-2">
        {!estado ? <SemSessao previa={previa} /> : feito ? <Feito estado={estado} r={resultado} agora={agora} /> : <Disponivel estado={estado} fetcher={fetcher} pedido={pedido} erro={erro} />}
      </div>
    </Cena>
  );
}

function Valor({ coins, contar = false, opaco = false }: { coins: number; contar?: boolean; opaco?: boolean }) {
  const n = useContagem(coins, contar);
  return (
    <p className={`flex items-center justify-center gap-2.5 font-display text-[3.4rem] leading-none font-extrabold tracking-tight tabular-nums [text-shadow:0_3px_0_rgb(0_0_0/0.3)] min-[360px]:text-6xl lg:text-7xl ${opaco ? "opacity-60" : ""}`}>
      <span aria-hidden>+{nf.format(n)}</span>
      <Moeda className="size-[0.74em] drop-shadow-[0_3px_0_rgb(0_0_0/0.3)]" />
      <span className="sr-only">Mais {nf.format(coins)} AP Coins</span>
    </p>
  );
}

const Legenda = ({ children }: { children: ReactNode }) => <p className="mt-1.5 mb-4 font-medium text-[#ffdcd2] text-pretty">{children}</p>;
const Rodape = ({ children }: { children: ReactNode }) => <p className="mt-4 text-sm text-[#f7d5ca] [&_b]:text-white">{children}</p>;
const Caixa = ({ children, alerta = false }: { children: ReactNode; alerta?: boolean }) => (
  <p role={alerta ? "alert" : undefined} className="mx-auto mb-4 max-w-90 rounded-2xl bg-black/40 px-3.5 py-2.5 text-sm font-medium text-[#ffe7b8]">
    {children}
  </p>
);

function Disponivel({ estado, fetcher, pedido, erro }: { estado: EstadoCheckin; fetcher: Fetcher; pedido: string; erro?: string }) {
  const { premio, marco, saves, inicio, faltou, amanha } = estado;
  const enviando = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "resgatar";
  const comprando = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "comprar-save";
  const cobertura = faltou > 0 && !saves.perderia;
  const saldoSave = estado.moedaSave === "ap" ? estado.apCoins : estado.rubis;
  const podeComprar = saves.perderia && saves.salvavel !== null && saldoSave >= estado.custoSave;
  const botao = inicio === "nova" ? "Abrir meu primeiro baú" : cobertura ? `Abrir e usar ${saves.usariam} ${plural(saves.usariam, "save", "saves")}` : saves.perderia ? "Abrir e recomeçar" : "Abrir o baú de hoje";
  const bonus = marco.coinsAno > 0 ? `365 dias seguidos: mais ${nf.format(marco.coinsAno)} AP e um emblema.` : marco.coins30 > 0 ? `Cartela completa: mais ${nf.format(marco.coins30)} AP de bônus.` : marco.save ? "Hoje também vem 1 save." : null;
  return (
    <>
      <Valor coins={premio.coins} opaco={enviando} />
      <Legenda>
        {nf.format(premio.xp)} XP e um baú surpresa com mais prêmios
        {premio.plano && premio.mult > 1 && ` · Premium ${premio.mult}×`}
      </Legenda>
      {inicio === "guardada" && <Caixa>Guardamos sua sequência de {dias(estado.sequencia)} do site antigo. Continue do dia {estado.diaCiclo}.</Caixa>}
      {bonus && <Caixa>{bonus}</Caixa>}
      {cobertura && (
        <Caixa>
          Você faltou {dias(faltou)}. {saves.usariam} {plural(saves.usariam, "save cobre", "saves cobrem")} e a sequência continua.
        </Caixa>
      )}
      {saves.perderia && (
        <Caixa>
          Você faltou {dias(faltou)} e tem {saves.tem} {plural(saves.tem, "save", "saves")}. Ao abrir, a sequência recomeça do dia 1.
        </Caixa>
      )}
      {erro && <Caixa alerta>{erro}</Caixa>}
      {podeComprar && (
        <fetcher.Form method="post" className="mb-3">
          <input type="hidden" name="intent" value="comprar-save" />
          <input type="hidden" name="pedido" value={pedido} />
          <button type="submit" disabled={comprando} className={BOTAO_CLARO}>
            Comprar save · {nf.format(estado.custoSave)} {estado.moedaSave === "ap" ? "AP" : plural(estado.custoSave, "Rubi", "Rubis")}
            {saves.salvavel && saves.salvavel > 1 ? ` (faltam ${saves.salvavel})` : ""}
          </button>
        </fetcher.Form>
      )}
      <fetcher.Form method="post">
        <input type="hidden" name="intent" value="resgatar" />
        <button type="submit" disabled={enviando} aria-busy={enviando || undefined} className={`${BOTAO_OURO} ${BOTAO_CENA}`}>
          {enviando && <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />}
          {enviando ? "Abrindo…" : botao}
        </button>
      </fetcher.Form>
      <Rodape>
        Volte amanhã e ganhe <b>+{nf.format(amanha.coins)} AP</b>
      </Rodape>
    </>
  );
}

function Feito({ estado, r, agora }: { estado: EstadoCheckin; r?: ResultadoCheckin; agora: number }) {
  const missoes = useSistemas()("missoes").visivel;
  const { amanha, marco } = estado;
  const dia = r?.coins ?? estado.premio.coins;
  const bau = r?.bau ?? estado.hojeBau;
  const bonus = r?.marcoCoins ?? marco.coins30 + marco.coinsAno;
  const doBau = bau && [bau.coins > 0 && `${nf.format(bau.coins)} AP`, bau.xp > 0 && `${nf.format(bau.xp)} XP`].filter(Boolean).join(" e ");
  const extras: string[] = [];
  if (r?.emblema) extras.push("Você ganhou um emblema novo.");
  if (r && r.saveGanho > 0) extras.push("Você ganhou 1 save de sequência.");
  if (r && r.savesUsados > 0) extras.push(`${r.savesUsados} ${plural(r.savesUsados, "save usado", "saves usados")}: sua sequência continua.`);
  if (r?.perdeu) extras.push("A sequência recomeçou do dia 1.");
  if (r && r.nivel.depois > r.nivel.antes) extras.push(`Você chegou ao nível ${r.nivel.depois}! O prêmio está nas notificações.`);
  return (
    <>
      <div role={r ? "status" : undefined}>
        <Valor coins={dia + (bau?.coins ?? 0) + bonus} contar={Boolean(r)} />
        <Legenda>
          {nf.format(dia)} AP e {nf.format(r?.xp ?? estado.premio.xp)} XP do dia {r?.diaCiclo ?? estado.diaCiclo}
          {bau && doBau && ` · baú ${NOME_BAU[bau.nivel]}: +${doBau}`}
          {bonus > 0 && ` · bônus: +${nf.format(bonus)} AP`}
        </Legenda>
        {extras.length > 0 && <Caixa>{extras.join(" ")}</Caixa>}
      </div>
      {missoes && (
        <Link to="/missoes" className={BOTAO_CLARO}>
          Ganhar mais nas missões <ArrowRight className="size-5" aria-hidden />
        </Link>
      )}
      <Rodape>
        Próximo baú em <b>{falta(estado.proxima, agora)}</b>, com <b>+{nf.format(amanha.coins)} AP</b>
      </Rodape>
    </>
  );
}

function SemSessao({ previa }: { previa: PreviaCheckin | null }) {
  const loginAberto = useSistemas()("perfil").visivel;
  const d1 = previa?.ciclo[0]?.coins ?? 60;
  const d30 = previa?.ciclo[29]?.coins ?? 350;
  return (
    <>
      <h2 className="font-display text-3xl leading-tight font-extrabold text-balance">Um baú por dia, todo dia</h2>
      <Legenda>
        Ganhe {nf.format(d1)} AP no primeiro dia e até {nf.format(d30)} no dia 30. Troque por pacotes de figurinhas.
      </Legenda>
      {loginAberto ? (
        <div className="flex justify-center [&_a]:text-white">
          <BotoesConta redirect="/check-in" className={`${BOTAO_OURO} h-13 rounded-[18px] px-8 text-lg text-[#3a1d00]!`} />
        </div>
      ) : (
        <p className="text-sm font-semibold">As contas abrem em breve.</p>
      )}
    </>
  );
}
