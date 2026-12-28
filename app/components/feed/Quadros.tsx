// Os quadros em volta das publicações: a pergunta do dia, as conquistas e a lateral.
import { useState } from "react";
import { Link } from "react-router";
import { EyeOff, Flag, Heart, PartyPopper } from "lucide-react";
import { CARTAO } from "~/components/base";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { useRelacao } from "~/components/social/use-relacao";
import { Avatar } from "~/components/sidebar";
import { REGRAS_FEED, type AnimeNoPapo, type PerguntaDoDia } from "~/lib/feed";
import { mini } from "~/lib/images";
import type { EuNoFeed } from "~/server/feed/feed.server";
import { FaltaNaConta } from "./CaixaPublicar";
import type { Comemorar, PessoaSugerida } from "./usar-feed";

const POSICAO = ["-translate-x-[108%] -translate-y-[44%] -rotate-13", "z-2 -translate-x-1/2 -translate-y-[54%] scale-112", "translate-x-[8%] -translate-y-[44%] rotate-13"];

export function Pergunta({ p, eu, logado, onResponder }: { p: PerguntaDoDia; eu: EuNoFeed | null; logado: boolean; onResponder: (texto: string, spoiler: boolean) => Promise<string | null> }) {
  const [texto, setTexto] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  const quem = p.respostas === 0 ? "Ninguém respondeu ainda. Comece o papo!" : `${p.respostas} ${p.respostas === 1 ? "pessoa já respondeu" : "pessoas já responderam"}`;
  return (
    <section aria-labelledby="pergunta" className="relative grid grid-cols-1 gap-x-5 overflow-hidden rounded-[28px] bg-[#3b1012] bg-[radial-gradient(circle_at_82%_45%,#d5483c_0,#7d1f1c_42%,#3b1012_78%)] px-5 pt-5.5 pb-5 text-white sm:px-7.5 sm:py-7 md:min-h-72 md:grid-cols-[minmax(0,1fr)_260px] md:grid-rows-[1fr_auto]">
      <div className="md:self-end">
        <p className="text-xs font-bold tracking-[0.14em] text-[#ffd0c8] uppercase">Pergunta de hoje</p>
        <h2 id="pergunta" className="mt-2.5 font-display text-[1.6rem] leading-tight font-bold text-balance sm:text-[2rem]">{p.texto}</h2>
      </div>
      {p.artes.length === 3 && (
        <div aria-hidden className="relative h-44 md:col-start-2 md:row-span-2 md:row-start-1 md:h-auto">
          {p.artes.map((a, i) => <img key={a} src={mini(a, 320)} alt="" className={`absolute top-1/2 left-1/2 aspect-[3/4] w-24 rounded-[14px] border-2 border-white/20 object-cover shadow-[0_10px_24px_rgb(0_0_0/.45)] md:w-30 ${POSICAO[i]}`} />)}
        </div>
      )}
      <div className="md:col-start-1 md:mt-4.5">
        {!logado ? (
          <Link to="/login?redirect=/feed" className="flex max-w-96 items-center rounded-full bg-white p-1.5 pl-5 text-[#5f5354]">
            Eu acho que… <span className="ml-auto inline-flex min-h-11 items-center rounded-full bg-[#c2352b] px-5 text-sm font-semibold text-white">Responder</span>
          </Link>
        ) : !eu ? (
          <div aria-hidden className="h-14 max-w-96 animate-pulse rounded-full bg-white/20 motion-reduce:animate-none" />
        ) : !eu.pode.ok ? (
          <FaltaNaConta motivo={eu.pode.motivo} claro />
        ) : eu.respondeuHoje ? (
          <p className="flex min-h-14 items-center font-semibold">Você já respondeu. Amanhã tem outra pergunta.</p>
        ) : (
          <form
            className="max-w-md"
            onSubmit={async (e) => {
              e.preventDefault();
              if (texto.trim().length < 2) return setErro("Escreva sua resposta.");
              setIndo(true);
              const r = await onResponder(texto, spoiler);
              setIndo(false);
              setErro(r);
              if (!r) setTexto("");
            }}
          >
            <div className="flex items-center rounded-full bg-white p-1.5 pl-5 text-[#1a1314]">
              <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={REGRAS_FEED.max} aria-label="Sua resposta" placeholder="Eu acho que…" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#5f5354]" />
              <button type="submit" disabled={indo} className="ml-2 min-h-11 shrink-0 rounded-full bg-[#c2352b] px-5 text-sm font-semibold text-white disabled:opacity-60">{indo ? "Enviando…" : "Responder"}</button>
            </div>
            {texto && (
              <label className="mt-1 flex min-h-11 w-fit cursor-pointer items-center gap-2 pl-5 text-sm font-semibold">
                <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} className="size-4 accent-white" /> Minha resposta tem spoiler
              </label>
            )}
            {erro && <p role="alert" className="mt-2 text-sm font-semibold">{erro}</p>}
          </form>
        )}
        <Link to="/feed?ver=pergunta" preventScrollReset className="mt-3 flex min-h-11 w-fit items-center gap-2.5 text-sm text-[#ffe3de] hover:underline">
          {p.rostos.length > 0 && <span className="flex -space-x-2.5">{p.rostos.map((r, i) => <span key={i} className="rounded-full ring-2 ring-[#7d1f1c]"><Avatar src={r.avatar} name={r.nome} size="size-7.5" /></span>)}</span>}
          {quem}
        </Link>
      </div>
    </section>
  );
}

export function ParaComemorar({ c, logado, onParabens }: { c: Comemorar; logado: boolean; onParabens: (chave: string) => Promise<string | null> }) {
  const [erro, setErro] = useState<string | null>(null);
  if (!c.itens.length) return null;
  const BOTAO = "mt-auto inline-flex min-h-10 items-center rounded-full border px-4 text-[0.84rem] font-bold whitespace-nowrap";
  return (
    <section aria-labelledby="comemorar" className={`${CARTAO} !rounded-3xl p-4 sm:p-5`}>
      <h2 id="comemorar" className="flex items-center gap-2 font-display text-xl font-bold"><PartyPopper className="size-5 text-link" aria-hidden /> Para comemorar</h2>
      <ul className="-mx-4 mt-3.5 flex gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
        {c.itens.map((m) => {
          const feito = c.dados.includes(m.chave), minha = c.minha === m.chave;
          return (
            <li key={m.chave} className={`flex shrink-0 flex-col items-center gap-2.5 rounded-2xl bg-sunken p-3.5 text-center ${c.itens.length === 1 ? "w-full sm:w-auto" : "w-[10.5rem] sm:w-auto"}`}>
              <Avatar src={m.autor.avatar} name={m.autor.nome} size="size-14" />
              <p className="text-sm leading-snug [overflow-wrap:anywhere]">
                <Link to={m.autor.link ?? "/feed"} className="font-bold hover:underline">{m.autor.nome}</Link> {m.texto}{" "}
                {m.url ? <Link to={m.url} className="font-semibold underline-offset-2 hover:underline">{m.destaque}</Link> : <span className="font-semibold">{m.destaque}</span>}
              </p>
              {minha ? (
                <span className={`${BOTAO} border-transparent text-ink-soft`}>{m.parabens ? `${m.parabens} parabéns` : "É você!"}</span>
              ) : logado ? (
                <button type="button" disabled={feito} onClick={async () => setErro(await onParabens(m.chave))} className={`${BOTAO} ${feito ? "border-brand bg-brand-soft text-link" : "border-line bg-surface hover:text-link"}`}>{feito ? "Parabéns enviado" : "Dar parabéns"}</button>
              ) : (
                <Link to="/login?redirect=/feed" className={`${BOTAO} border-line bg-surface hover:text-link`}>Dar parabéns</Link>
              )}
            </li>
          );
        })}
      </ul>
      {erro && <p role="alert" className="mt-3 text-sm text-link">{erro}</p>}
    </section>
  );
}

function Sugerida({ p }: { p: PessoaSugerida }) {
  const v = useRelacao(p.username, "nenhuma");
  return (
    <li className="flex items-center gap-3 py-1.5">
      <Link to={`/u/${p.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar src={p.retrato} name={p.nome} size="size-10" />
        <span className="min-w-0"><b className="block truncate text-[0.92rem]">{p.nome}</b><span className="line-clamp-2 text-[0.82rem] text-ink-soft">{p.motivo}</span></span>
      </Link>
      <BotaoSeguir v={v} username={p.username} nome={p.nome} linha />
    </li>
  );
}

const CAIXA = `${CARTAO} !rounded-3xl p-4.5`;
const COMBINADOS = [
  { i: EyeOff, t: "Vai contar o final? Marque como spoiler." },
  { i: Heart, t: "Discorde da ideia, respeite a pessoa." },
  { i: Flag, t: "Viu algo errado? Denuncie nos três pontinhos." },
];
export function LateralFeed({ animes, sugestoes }: { animes: AnimeNoPapo[]; sugestoes: PessoaSugerida[] }) {
  return (
    <aside aria-label="Mais do Feed" className="sticky top-24 hidden gap-4.5 lg:grid">
      {animes.length > 0 && (
        <section className={CAIXA}>
          <h2 className="font-display text-lg font-bold">Animes no papo</h2>
          <ul className="mt-2">
            {animes.map((a) => (
              <li key={a.id}>
                <Link to={`/feed?anime=${a.id}`} className="group flex items-center gap-3 py-1.5">
                  {a.capa ? <img src={a.capa} alt="" loading="lazy" className="h-14.5 w-10.5 shrink-0 rounded-lg object-cover" /> : <span className="h-14.5 w-10.5 shrink-0 rounded-lg bg-sunken" />}
                  <span className="min-w-0"><b className="line-clamp-2 text-[0.92rem] leading-tight group-hover:underline">{a.titulo}</b><span className="text-[0.82rem] text-ink-soft">{a.n} {a.n === 1 ? "publicação" : "publicações"} na semana</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {sugestoes.length > 0 && (
        <section className={CAIXA}>
          <h2 className="font-display text-lg font-bold">Quem seguir</h2>
          <ul className="mt-2">{sugestoes.map((p) => <Sugerida key={p.username} p={p} />)}</ul>
        </section>
      )}
      <section className={CAIXA}>
        <h2 className="font-display text-lg font-bold">Combinados</h2>
        <ul className="mt-3 grid grid-cols-1 gap-2.5 text-sm text-ink-soft">{COMBINADOS.map(({ i: I, t }) => <li key={t} className="flex gap-2.5"><I className="mt-0.5 size-4 shrink-0 text-link" aria-hidden /> {t}</li>)}</ul>
      </section>
    </aside>
  );
}
