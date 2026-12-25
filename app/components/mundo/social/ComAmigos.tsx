// "Com seus amigos" (início do quarto): a última interação recebida em cena, com os dois bonecos, e uma lista só com os laços
// (o que é urgente primeiro, um botão por linha).
import { lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link, useFetcher, useRevalidator } from "react-router";
import { Flame, Mail } from "lucide-react";
import { useSistemas } from "~/components/layout/UserMenu";
import { Palco } from "~/components/mundo/Palco";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { useRelacao } from "~/components/social/use-relacao";
import type { ItemVestivel } from "~/lib/mundo/avatar";
import { interacaoPorId } from "~/lib/mundo/interacoes";
import { NIVEL_MAX_SEM_AMIZADE } from "~/lib/mundo/lacos";
import type { InteracaoRecebida, MeuLaco } from "~/server/mundo/interacoes.server";
import { buscarBoneco, Rosto, type BonecoDados } from "./apoio";

const Interacao3D = lazy(() => import("~/components/mundo/3d/Interacao3D"));

export const quando = (iso: string) => {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ontem" : `há ${d} dias`;
};

const mapa = (b: BonecoDados) => ({ look: b.look, itens: new Map<number, ItemVestivel>(b.vestiveis.map((v) => [v.id, v])) });
const BOTAO = "inline-flex h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap";
const MARCA = `${BOTAO} bg-gradient-brand hover:opacity-90`;
const NEUTRO = `${BOTAO} bg-sunken hover:text-link`;

/** Os dois rostos: aparece enquanto o 3D não chega e fica no lugar dele em aparelhos sem 3D. */
const Rostos = ({ r, eu }: { r: InteracaoRecebida; eu: { nome: string; retrato: string | null } }) => (
  <div className="grid h-full place-items-center">
    <div className="flex items-center -space-x-3">
      <Rosto url={r.de.retrato} nome={r.de.nome} tamanho="size-28" className="!ring-4 !ring-white" />
      <Rosto url={eu.retrato} nome={eu.nome} tamanho="size-28" className="!ring-4 !ring-white" />
    </div>
  </div>
);

export function UltimaInteracao({ r, eu, onRetribuir }: { r: InteracaoRecebida; eu: { nome: string; retrato: string | null; boneco: BonecoDados }; onRetribuir: () => void }) {
  const it = interacaoPorId(r.tipo)!;
  const ref = useRef<HTMLElement>(null);
  const [perto, setPerto] = useState(false);
  const [dele, setDele] = useState<BonecoDados | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setPerto(true), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!perto || !r.de.username) return;
    let vivo = true;
    void buscarBoneco(r.de.username).then((b) => vivo && setDele(b));
    return () => {
      vivo = false;
    };
  }, [perto, r.de.username]);
  const a = useMemo(() => (dele ? mapa(dele) : null), [dele]);
  const b = useMemo(() => mapa(eu.boneco), [eu.boneco]);
  return (
    <article ref={ref} className="palco-creme relative flex min-w-0 flex-col overflow-hidden rounded-[26px]">
      <div className="relative">
        {a ? (
          <Palco claro semGl={<Rostos r={r} eu={eu} />} className="h-[250px] !mx-0 !rounded-none !bg-none lg:h-[340px]">
            <Interacao3D esquerda={a} direita={b} anims={it.anims} distancia={it.distancia} chave={r.id} />
          </Palco>
        ) : (
          <div className="h-[250px] lg:h-[340px]"><Rostos r={r} eu={eu} /></div>
        )}
        <b aria-hidden className="pointer-events-none absolute top-[9%] right-[5%] z-10 rotate-[9deg] font-display text-3xl leading-none font-extrabold text-[#c2352b] [paint-order:stroke_fill] [-webkit-text-stroke:7px_#fff] lg:text-[2.8rem]">{it.onomatopeia}</b>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3.5 px-4 pt-3 pb-4 lg:px-5.5 lg:pb-5">
        <div className="min-w-0">
          <h3 className="font-display text-[1.05rem] leading-tight font-bold lg:text-xl">{r.de.nome} {it.verbo}</h3>
          <p className="mt-0.5 text-[0.82rem] text-[#6b5a50]">{quando(r.quando)}</p>
        </div>
        {r.de.username && <button type="button" onClick={onRetribuir} className={MARCA}>Retribuir</button>}
      </div>
    </article>
  );
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function LinhaLaco({ a, recebida, social, onInteragir }: { a: MeuLaco; recebida?: InteracaoRecebida; social: boolean; onInteragir: () => void }) {
  const v = useRelacao(a.username, a.relacao);
  const revalidar = useRevalidator();
  const antes = useRef(a.relacao);
  useEffect(() => {
    if (v.ocupado || v.relacao === antes.current) return;
    antes.current = v.relacao;
    void revalidar.revalidate(); // o nível do laço muda ao virar amigo
  }, [v.ocupado, v.relacao, revalidar]);
  const l = a.laco;
  const nome = a.nome.split(" ")[0];
  const urgente = l.estado === "risco" && l.faltaEu;
  const travado = social && !l.amigos && l.nivel >= NIVEL_MAX_SEM_AMIZADE && v.relacao !== "amigos" && v.relacao !== "seguindo";
  const it = recebida ? interacaoPorId(recebida.tipo) : undefined;
  const texto = urgente ? "Mande um oi hoje para não perder"
    : l.estado === "risco" ? `Esperando ${nome} responder hoje`
    : travado ? `Sigam um ao outro para ${l.proximo ? `virar ${l.proximo}` : "subir o laço"}`
    : l.estado === "viva" ? `${l.nome}, garantido por hoje`
    : l.faltaEu && it && recebida ? `${maiuscula(it.verbo)} ${quando(recebida.quando)}`
    : l.proximo ? `${l.nome}, ${l.falta === 1 ? "falta 1 ponto" : `faltam ${l.falta} pontos`} para ${l.proximo}` : l.nome;
  return (
    <li className="flex items-center gap-3 py-3">
      <Link to={`/u/${a.username}/quarto`} aria-label={`Quarto de ${a.nome}`} className="shrink-0">
        <Rosto url={a.retrato} nome={a.nome} tamanho="size-[46px] max-[359px]:size-10" className="!ring-0" />
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-2 leading-tight font-semibold">
          <span className="truncate">{a.nome}</span>
          {l.estado !== "nenhuma" && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[0.82rem] text-coin tabular-nums"><Flame className="size-4 fill-current" aria-hidden />{l.sequencia} {l.sequencia === 1 ? "dia" : "dias"}</span>
          )}
        </h3>
        <p className={`mt-0.5 text-[0.82rem] leading-snug text-balance ${urgente ? "font-semibold text-coin" : "text-ink-soft"}`}>{texto}</p>
      </div>
      {travado ? (
        <BotaoSeguir v={v} username={a.username} nome={a.nome} compacto />
      ) : (
        <button type="button" onClick={onInteragir} className={urgente ? MARCA : NEUTRO}>{l.faltaEu && recebida ? "Retribuir" : "Interagir"}</button>
      )}
    </li>
  );
}

function AvisoEmail() {
  const f = useFetcher();
  const [ligado, setLigado] = useState(false);
  const mudar = () => {
    f.submit({ intent: "email-social", aceito: ligado ? "0" : "1" }, { method: "post", action: "/configuracoes?aba=privacidade" });
    setLigado(!ligado);
  };
  return (
    <li className="flex items-center gap-3 py-3 text-ink-soft">
      <Mail className="size-5 shrink-0" aria-hidden />
      <p className="flex-1 text-[0.85rem] leading-snug">Avisar por e-mail quando uma sequência for acabar</p>
      <button type="button" role="switch" aria-checked={ligado} aria-label="Avisar por e-mail" onClick={mudar} className={`relative h-7 w-[46px] shrink-0 rounded-full transition-colors ${ligado ? "bg-[#1f9d57]" : "bg-sunken"}`}>
        <span className={`absolute top-1 left-1 size-5 rounded-full transition-transform ${ligado ? "translate-x-[18px] bg-white" : "bg-ink-soft"}`} />
      </button>
    </li>
  );
}

const PRIMEIROS = 5;

export function ListaLacos({ lacos, recebidas, convidarEmail, onInteragir }: { lacos: MeuLaco[]; recebidas: InteracaoRecebida[]; convidarEmail: boolean; onInteragir: (l: MeuLaco) => void }) {
  const social = useSistemas()("amigos").visivel;
  const [todos, setTodos] = useState(false);
  const ultima = new Map<string, InteracaoRecebida>();
  for (const r of recebidas) if (r.de.username && !ultima.has(r.de.username)) ultima.set(r.de.username, r);
  const peso = (l: MeuLaco) => (l.laco.estado === "risco" && l.laco.faltaEu ? 0 : l.laco.faltaEu && ultima.has(l.username) ? 1 : 2);
  const ordem = [...lacos].sort((a, b) => peso(a) - peso(b));
  const lista = todos ? ordem : ordem.slice(0, PRIMEIROS);
  return (
    <ul id="lacos" className="flex min-w-0 scroll-mt-24 flex-col divide-y divide-line">
      {lista.map((a) => (
        <LinhaLaco key={a.username} a={a} recebida={ultima.get(a.username)} social={social} onInteragir={() => onInteragir(a)} />
      ))}
      {convidarEmail && <AvisoEmail />}
      {ordem.length > PRIMEIROS && !todos && (
        <li className="pt-2">
          <button type="button" onClick={() => setTodos(true)} className="min-h-11 text-sm font-semibold text-link hover:underline">Ver mais {ordem.length - PRIMEIROS}</button>
        </li>
      )}
    </ul>
  );
}
