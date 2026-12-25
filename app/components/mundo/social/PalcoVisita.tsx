// O quarto de outra pessoa: o palco 3D (olhar e passear) e, ao lado, curtir e as interações. A interação acontece no próprio palco:
// os dois bonecos entram em cena e "Voltar ao quarto" traz o quarto de volta.
import { lazy, useMemo, useState } from "react";
import { Link } from "react-router";
import { Flame, Hand, Paintbrush } from "lucide-react";
import { useSistemas } from "~/components/layout/UserMenu";
import { BotaoCheia, BotaoPalco, Palco, Sobreposicao } from "~/components/mundo/Palco";
import type { ItemVestivel } from "~/lib/mundo/avatar";
import type { TipoInteracao } from "~/lib/mundo/interacoes";
import { superficiesDe } from "~/lib/mundo/lugar";
import type { DadosVisita } from "~/server/mundo/social.server";
import { useMeuQuarto } from "./apoio";
import { CenaInteracao } from "./CenaInteracao";
import { GradeInteracoes } from "./GradeInteracoes";
import { BotaoLink } from "./HubQuarto";
import { Conquistas, Vinculo } from "./JanelaInteracao";
import { BotaoCurtir } from "./PainelInteragir";
import { useInteracao } from "./usar-interacao";

const Quarto3D = lazy(() => import("~/components/mundo/3d/Quarto3D"));
const nada = () => {};

export function PalcoVisita({ v, logado }: { v: DadosVisita; logado: boolean }) {
  const [acenar, setAcenar] = useState(0);
  const [cena, setCena] = useState(false);
  const social = useSistemas()("amigos").visivel;
  const meu = useMeuQuarto(v.ehDono ? null : v.dono.username);
  const eu = meu.boneco ? { nome: meu.nome, username: meu.username ?? "", boneco: meu.boneco } : null;
  const x = useInteracao({ eu, outro: { nome: v.dono.nome, username: v.dono.username, boneco: v.boneco }, logado: logado && !v.ehDono, tipoInicial: "oi" });
  const walls = useMemo(() => superficiesDe(v.lugar.walls), [v.lugar.walls]);
  const itens = useMemo(() => new Map(v.itens.map((i) => [i.id, i])), [v.itens]);
  const vestiveis = useMemo(() => new Map<number, ItemVestivel>(v.boneco.vestiveis.map((i) => [i.id, i])), [v.boneco.vestiveis]);
  const nome = v.dono.nome.split(" ")[0];
  const interagir = (t: TipoInteracao) => {
    setCena(true);
    x.escolher(t);
  };
  return (
    <div className="flex grid-cols-1 flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_372px] lg:items-start">
      <Palco
        claro
        noite={v.lugar.estilo.luz === "noite" && !cena}
        className="h-[52dvh] min-h-[340px] lg:h-[calc(100dvh-220px)] lg:max-h-[720px] lg:min-h-[540px]"
        semGl={v.fotoUrl ? <div className="grid h-full place-items-center p-4"><img src={v.fotoUrl} alt={`Quarto de ${v.dono.nome}`} className="palco-foto max-h-full object-contain" /></div> : undefined}
        sobre={
          <>
            {cena && (
              <div className="palco-creme absolute inset-0 z-20">
                <CenaInteracao esq={x.meu} dir={x.dele} it={x.it} chave={x.chave} sozinho={!logado} />
                <div className="absolute inset-x-3 bottom-4 z-10 flex flex-col items-center gap-2.5 text-center">
                  <p role="status" aria-live="polite" className="text-[0.95rem] font-semibold lg:text-lg">{x.estado?.texto ?? (logado ? "" : "Entre na sua conta para mandar pelo seu boneco.")}</p>
                  <button type="button" onClick={() => setCena(false)} className="h-11 rounded-full bg-white/90 px-5 text-sm font-semibold shadow-[0_2px_10px_rgb(96_70_40/.16)] hover:bg-white">Voltar ao quarto</button>
                </div>
              </div>
            )}
            <Sobreposicao className="right-3 bottom-3 lg:right-4.5 lg:bottom-4.5">
              <BotaoPalco rotulo={`${nome} acena`} onClick={() => setAcenar((a) => a + 1)}><Hand className="size-4" /></BotaoPalco>
              <BotaoCheia />
            </Sobreposicao>
          </>
        }
      >
        <Quarto3D w={v.lugar.w} d={v.lugar.d} walls={walls} estilo={v.lugar.estilo} itens={itens} pecas={v.lugar.pecas} modo="passear" sel={null} mao={null} onColocar={nada} onMover={nada} onSelecionar={nada} look={v.boneco.look} vestiveis={vestiveis} acenar={acenar} seguir={false} />
      </Palco>
      <section aria-label={`Interagir com ${v.dono.nome}`} className="flex min-w-0 flex-col gap-5">
        {v.ehDono ? (
          <Link to="/quarto/decorar" className="inline-flex h-[50px] items-center justify-center gap-2 rounded-full bg-gradient-brand font-semibold hover:opacity-90"><Paintbrush className="size-[18px]" aria-hidden /> Decorar o meu quarto</Link>
        ) : (
          <div className="flex gap-2">
            <div className="min-w-0 flex-1"><BotaoCurtir dono={v.dono.username} curtidas={v.curtidas} curtiuInicial={v.curtiu} logado={logado} /></div>
            <BotaoLink url={`/u/${v.dono.username}/quarto`} titulo={`Quarto de ${v.dono.nome}`} className="grid h-[50px] shrink-0 place-items-center rounded-full bg-sunken hover:text-link" />
          </div>
        )}
        {v.ehDono ? (
          <p className="text-ink-soft">É assim que as visitas veem o seu quarto. Ele tem {v.pecas} {v.pecas === 1 ? "peça" : "peças"} e {v.curtidas} {v.curtidas === 1 ? "curtida" : "curtidas"}.</p>
        ) : (
          <div>
            <h2 className="font-display text-xl font-bold">Interagir com {nome}</h2>
            {logado ? (
              x.laco && (
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
                  {x.laco.sequencia > 0 && x.laco.estado !== "nenhuma" && <Flame className="size-4 shrink-0 fill-current text-coin" aria-hidden />}
                  {x.laco.nome}
                  {x.laco.estado !== "nenhuma" ? `, ${x.laco.sequencia} ${x.laco.sequencia === 1 ? "dia seguido" : "dias seguidos"}` : x.laco.proximo ? `, ${x.laco.falta === 1 ? "falta 1 ponto" : `faltam ${x.laco.falta} pontos`} para ${x.laco.proximo}` : ""}
                </p>
              )
            ) : (
              <p className="mt-0.5 text-sm text-ink-soft">Entre na sua conta para mandar pelo seu boneco.</p>
            )}
            <div className="mt-4 flex flex-col gap-3">
              <Conquistas subiu={x.subiu} marco={x.marco} />
              <GradeInteracoes ativa={cena ? x.tipo : null} travada={x.travada} trava={x.trava} enviadas={x.enviadas} onEscolher={interagir} />
              {logado && social && <Vinculo username={v.dono.username} nome={v.dono.nome} onMudou={x.recarregarLaco} />}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
