// O Quarto Otaku no perfil: o cartão da Visão geral (foto, curtidas e as quatro interações rápidas) e a aba Quarto (foto grande, curtir,
// todas as interações e mais quartos). A interação acontece no próprio palco. Página cacheável: quem vê é lido no navegador.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Box, Heart, Paintbrush, Shirt } from "lucide-react";
import { Vazio } from "~/components/base";
import { Cabecalho } from "~/components/home/Cabecalho";
import { Palco } from "~/components/mundo/Palco";
import { interacaoPorId, type TipoInteracao } from "~/lib/mundo/interacoes";
import type { InteracaoRecebida } from "~/server/mundo/interacoes.server";
import type { CartaoQuarto as Cartao, QuartoNoPerfil } from "~/server/mundo/social.server";
import { Rosto, useMeuQuarto } from "./apoio";
import { BotaoCurtir } from "./BotaoCurtir";
import { GradeQuartos } from "./CartaoQuarto";
import { CenaInteracao } from "./CenaInteracao";
import { quando } from "./ComAmigos";
import { GradeInteracoes } from "./GradeInteracoes";
import { PALCO_CLARO, PALCO_MARCA } from "./HubQuarto";
import { Conquistas, TextoLaco } from "./JanelaInteracao";
import { useInteracao } from "./usar-interacao";

type Props = { q: QuartoNoPerfil; nome: string; username: string; dono: boolean };

/** Quem vê, a interação e se a cena está aberta. */
function useCena({ q, nome, username, dono }: Props) {
  const eu = useMeuQuarto(dono ? null : username);
  const [cena, setCena] = useState(false);
  const semConta = eu.carregado && !eu.logado;
  const x = useInteracao({
    eu: eu.boneco ? { nome: eu.nome, username: eu.username ?? "", boneco: eu.boneco } : null,
    outro: { nome, username, boneco: q.boneco }, logado: !dono && eu.logado, tipoInicial: "oi",
  });
  const interagir = (t: TipoInteracao) => {
    if (!eu.carregado) return;
    setCena(true);
    x.escolher(t);
  };
  return { eu, x, cena, semConta, interagir, fechar: () => setCena(false) };
}

/** Por cima da foto, enquanto os bonecos se encontram. */
function CenaNoPalco({ c, username }: { c: ReturnType<typeof useCena>; username: string }) {
  if (!c.cena) return null;
  return (
    <div className="palco-creme absolute inset-0 z-10 flex flex-col">
      <div className="relative min-h-0 flex-1">
        <Palco claro className="!absolute !inset-0 !mx-0 !h-full !rounded-none !bg-none">
          <CenaInteracao esq={c.x.meu} dir={c.x.dele} it={c.x.it} chave={c.x.chave} sozinho={c.semConta} />
        </Palco>
      </div>
      <div className="flex flex-col items-center gap-2.5 px-3 pb-4 text-center">
        <p role="status" aria-live="polite" className="min-h-6 font-semibold">
          {c.semConta ? <><Link to={`/login?redirect=${encodeURIComponent(`/u/${username}`)}`} className="underline">Entre na sua conta</Link> para mandar pelo seu boneco.</> : c.x.estado?.texto}
        </p>
        <button type="button" onClick={c.fechar} className={PALCO_CLARO}>Voltar ao quarto</button>
      </div>
    </div>
  );
}

function Foto({ q, nome, dono, max }: { q: QuartoNoPerfil; nome: string; dono: boolean; max: string }) {
  if (q.foto) return <img src={q.foto} alt={`Quarto de ${nome}`} loading="lazy" width={1200} height={900} className={`palco-foto mx-auto h-auto w-full ${max} scale-[1.32] object-contain`} />;
  return (
    <div className="grid min-h-60 place-items-center content-center gap-3 text-center text-[#6b5a50]">
      {q.corpo ? <img src={q.corpo} alt="" className="palco-foto h-40 w-auto object-contain" /> : <Rosto url={q.retrato} nome={nome} tamanho="size-24" />}
      <p className="text-sm">{q.visitavel ? "Quarto ainda sem foto" : dono ? "Só você vê o seu quarto" : "Quarto fechado para visitas"}</p>
    </div>
  );
}

const BotoesDono = () => (
  <div className="flex flex-wrap gap-2">
    <Link to="/quarto/decorar" className={PALCO_MARCA}><Paintbrush className="size-[18px]" aria-hidden />Decorar</Link>
    <Link to="/quarto/avatar" className={PALCO_CLARO}><Shirt className="size-[18px]" aria-hidden />Vestir<span className="-ml-1 max-[359px]:sr-only"> o boneco</span></Link>
  </div>
);

/** Cartão da Visão geral. */
export function CartaoQuartoNoPerfil({ aoAbrir, ...p }: Props & { /** Tocar na foto (abre a aba Quarto). */ aoAbrir: () => void }) {
  const { q, nome, username, dono } = p;
  const c = useCena(p);
  return (
    <section aria-labelledby="h-quarto-perfil" className="palco-creme relative -mx-4 flex min-w-0 flex-col overflow-clip sm:mx-0 sm:rounded-[28px]">
      <div className="relative flex flex-1 flex-col justify-center px-4.5 pt-4.5 pb-3">
        <button type="button" onClick={aoAbrir} aria-label={`Abrir o quarto de ${nome}`} className="block w-full"><Foto q={q} nome={nome} dono={dono} max="max-w-[430px]" /></button>
        <CenaNoPalco c={c} username={username} />
      </div>
      <div className="relative z-[1] px-4.5 pt-1 pb-5 lg:px-6">
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <h2 id="h-quarto-perfil" className="min-w-0 truncate font-display text-[1.3rem] font-bold lg:text-2xl">Quarto de {nome.split(" ")[0]}</h2>
          {q.visitavel && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6b5a50] tabular-nums"><Heart className="size-4 fill-[#e5484d] text-[#e5484d]" aria-hidden />{q.curtidas}<span className="sr-only"> curtidas</span></span>}
        </div>
        {dono ? <BotoesDono /> : <GradeInteracoes rapido ativa={c.cena ? c.x.tipo : null} travada={c.x.travada} enviadas={c.x.enviadas} onEscolher={c.interagir} />}
      </div>
    </section>
  );
}

function QuemPassou() {
  const [lista, setLista] = useState<InteracaoRecebida[] | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch("/api/eu/quarto?recebidas=1", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => vivo && setLista(j.recebidas ?? []))
      .catch(() => vivo && setLista([]));
    return () => {
      vivo = false;
    };
  }, []);
  if (!lista) return null;
  return (
    <div>
      <h2 className="font-display text-xl font-bold">Quem passou por aqui</h2>
      {lista.length === 0 ? (
        <p className="mt-1 text-ink-soft">Ninguém ainda. Mande um oi para alguém e receba uma visita de volta.</p>
      ) : (
        <ul className="mt-1.5 divide-y divide-line">
          {lista.map((r) => {
            const linha = (
              <>
                <Rosto url={r.de.retrato} nome={r.de.nome} tamanho="size-11" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{r.de.nome}</span>
                  <span className="block text-sm text-ink-soft">{interacaoPorId(r.tipo)!.verbo.replace(/^./, (l) => l.toUpperCase())}, {quando(r.quando)}</span>
                </span>
              </>
            );
            return <li key={r.id}>{r.de.username ? <Link to={`/u/${r.de.username}`} className="flex items-center gap-3 py-2.5">{linha}</Link> : <div className="flex items-center gap-3 py-2.5">{linha}</div>}</li>;
          })}
        </ul>
      )}
    </div>
  );
}

/** Aba Quarto do perfil. */
export function AbaQuarto({ mais, ...p }: Props & { mais: Cartao[] }) {
  const { q, nome, username, dono } = p;
  const c = useCena(p);
  const primeiro = nome.split(" ")[0];
  return (
    <div className="flex flex-col gap-10 lg:gap-14">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_372px] lg:items-start lg:gap-7">
        <section aria-label={`Quarto de ${nome}`} className="palco-creme relative -mx-4 overflow-clip px-4 pt-6 pb-5 sm:mx-0 sm:rounded-[28px] lg:pt-10 lg:pb-7">
          <Foto q={q} nome={nome} dono={dono} max="max-w-[640px]" />
          {(q.visitavel || dono) && (
            <div className="relative mt-3 flex justify-center">
              <Link to={`/u/${username}/quarto`} className={PALCO_CLARO}><Box className="size-[18px]" aria-hidden />Entrar no quarto</Link>
            </div>
          )}
          <CenaNoPalco c={c} username={username} />
        </section>
        <div className="flex min-w-0 flex-col gap-6">
          {dono ? (
            <>
              <div>
                <h2 className="font-display text-xl font-bold">Quarto de {primeiro}</h2>
                {q.visitavel && <p className="mt-0.5 mb-4 text-ink-soft">{q.pecas} {q.pecas === 1 ? "peça" : "peças"}, {q.curtidas} {q.curtidas === 1 ? "curtida" : "curtidas"}</p>}
                <div className={`[&_a:last-child]:!bg-sunken [&_a:last-child]:!text-ink ${q.visitavel ? "" : "mt-4"}`}><BotoesDono /></div>
              </div>
              <QuemPassou />
            </>
          ) : (
            <>
              {q.visitavel && c.eu.carregado && <BotaoCurtir key={String(c.eu.curtiu)} dono={username} curtidas={q.curtidas} curtiuInicial={c.eu.curtiu} logado={c.eu.logado} />}
              <div>
                <h2 className="font-display text-xl font-bold">Interagir com {primeiro}</h2>
                {c.semConta ? <p className="mt-0.5 text-sm text-ink-soft">Entre na sua conta para mandar pelo seu boneco.</p> : c.x.laco && <TextoLaco laco={c.x.laco} />}
                <div className="mt-4 flex flex-col gap-3">
                  <Conquistas subiu={c.x.subiu} marco={c.x.marco} />
                  <GradeInteracoes ativa={c.cena ? c.x.tipo : null} travada={c.x.travada} trava={c.x.trava} enviadas={c.x.enviadas} onEscolher={c.interagir} />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <section aria-labelledby="h-mais-quartos">
        <Cabecalho id="h-mais-quartos" titulo="Mais quartos" to="/quartos" link="Ver todos" />
        {mais.length === 0 ? <Vazio>Os quartos da comunidade aparecem aqui assim que tiverem foto e 5 peças.</Vazio> : <GradeQuartos quartos={mais} />}
      </section>
    </div>
  );
}
