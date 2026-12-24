// Hub do Quarto Otaku (/quarto, docs/plano-quarto-otaku-social.md): o meu quarto em destaque, números, interações recebidas
// (ver e retribuir), laços (nível e sequência), visibilidade e quartos em alta. Sem conta: o convite e a vitrine.
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useEffect, useRef, useState } from "react";
import { Link, useFetcher, useRevalidator } from "react-router";
import { useSistemas } from "~/components/layout/UserMenu";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { ChipRelacao } from "~/components/social/ChipRelacao";
import { useRelacao } from "~/components/social/use-relacao";
import { NIVEL_MAX_SEM_AMIZADE } from "~/lib/mundo/lacos";
import { ArrowRight, Copy, Eye, Flame, Globe, Heart, HeartHandshake, Lock, Mail, Paintbrush, RefreshCw, Shirt, Sofa, Sparkles } from "lucide-react";
import { BOTAO_MARCA, CARTAO, Eyebrow, Vazio } from "~/components/base";
import { CEU } from "~/components/mundo/Palco";
import { interacaoPorId, type TipoInteracao } from "~/lib/mundo/interacoes";
import type { CartaoQuarto as Cartao, ResumoSocial } from "~/server/mundo/social.server";
import type { InteracaoRecebida, MeuLaco } from "~/server/mundo/interacoes.server";
import { ChamaSequencia, dicaLaco, SeloLaco } from "./Laco";
import { iconeInteracao, Rosto, type BonecoDados } from "./apoio";
import { CartaoQuarto } from "./CartaoQuarto";
import { JanelaInteracao } from "./JanelaInteracao";
import { SeuDiaNoQuarto } from "./RodadaAmigos";
import { CartaoPessoa, type PessoaDoCartao } from "~/components/social/CartaoPessoa";
import { useDispensados } from "~/components/social/usar-dispensados";
import type { Rodada } from "~/server/mundo/rodada.server";
import { VitrineSemana } from "./VitrineSemana";
import type { VitrineDoHub } from "~/server/mundo/loja-quarto.server";

export type DadosHub = {
  eu: { nome: string; username: string | null; retrato: string | null; boneco: BonecoDados; bonecoPadrao: boolean };
  foto: string | null;
  social: ResumoSocial | null;
  recebidas: InteracaoRecebida[];
  /** Meus laços (os em risco primeiro). */
  amigos: MeuLaco[];
  emAlta: Cartao[];
  /** Já tem amigo e ainda não ligou os avisos por e-mail. */
  convidarEmail?: boolean;
  /** Rodada dos amigos (null/ausente = sistema de amigos fechado). */
  rodada?: Rodada | null;
  /** Vitrine da semana (null/ausente = nada marcado como "só na vitrine"). */
  vitrine?: VitrineDoHub | null;
  /** Pessoas para conhecer (vazio/ausente = sistema de amigos fechado ou sem sugestão). */
  conhecer?: PessoaDoCartao[];
};

const quando = (iso: string) => {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ontem" : `há ${d} dias`;
};

function Numero({ valor, rotulo, icone: Icone, tom }: { valor: number | string; rotulo: string; icone: typeof Heart; tom: string }) {
  return (
    <div className="rounded-2xl border border-line bg-sunken/50 p-3">
      <span className={`grid size-8 place-items-center rounded-lg ${tom}`} aria-hidden>
        <Icone className="size-4" />
      </span>
      <p className="mt-2 font-display text-2xl leading-none font-bold tabular-nums">{valor}</p>
      <p className="mt-1 text-[0.72rem] leading-tight text-ink-soft">{rotulo}</p>
    </div>
  );
}

function MeuQuartoDestaque({ d }: { d: DadosHub }) {
  const [copiado, setCopiado] = useState(false);
  const link = d.eu.username ? `/u/${d.eu.username}/quarto` : null;
  const novas = d.recebidas.filter((r) => r.nova).length;
  return (
    <section aria-label="Meu quarto" className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="relative overflow-hidden rounded-3xl border border-line shadow-card" style={{ background: CEU }}>
        <div className={d.foto ? "aspect-[16/10]" : "min-h-72 sm:aspect-[16/10] sm:min-h-0"}>
          {d.foto ? (
            <img src={d.foto} alt="Foto do meu quarto" className="size-full object-contain" />
          ) : (
            <div className="grid size-full min-h-72 place-items-center p-6 pb-24 sm:min-h-0 sm:pb-20 text-center text-white/80">
              <div>
                <Sofa className="mx-auto size-10 text-[#ffd166]" aria-hidden />
                <p className="mt-2 font-display text-lg font-bold">Seu quarto ainda não tem foto</p>
                <p className="mt-1 text-[0.85rem] text-white/65">{(d.social?.pecas ?? 0) > 0 ? "Abra Decorar: a foto sai sozinha em alguns segundos e aparece aqui, no seu perfil e na vitrine." : "Decore e salve: a foto aparece aqui, no seu perfil e na vitrine."}</p>
              </div>
            </div>
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 to-transparent p-4 pt-12 text-white">
          <div className="flex min-w-0 items-center gap-2.5">
            <Rosto url={d.eu.retrato} nome={d.eu.nome} tamanho="size-11" />
            <div className="min-w-0">
              <p className="truncate font-display font-bold">Quarto de {d.eu.nome}</p>
              <p className="text-[0.75rem] text-white/75">
                {d.social?.pecas ?? 0} peças · {d.social?.visibility === "privado" ? "só você vê" : "aberto a visitas"}
              </p>
            </div>
          </div>
          <Link to="/quarto/decorar" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[0.82rem] font-bold text-[#1c1414] shadow-lg hover:bg-white/90">
            <Paintbrush className="size-4" aria-hidden /> Decorar
          </Link>
        </div>
      </div>

      <div className={`${CARTAO} flex flex-col p-5`}>
        <Eyebrow>Hoje no seu quarto</Eyebrow>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Numero valor={d.social?.curtidas ?? 0} rotulo="curtidas no quarto" icone={Heart} tom="bg-brand-soft text-brand dark:text-glow" />
          <Numero valor={d.social?.semana ?? 0} rotulo="curtidas na semana" icone={Sparkles} tom="bg-coin-soft text-coin" />
          <Numero valor={novas} rotulo={novas === 1 ? "interação nova" : "interações novas"} icone={HeartHandshake} tom="bg-info-soft text-info" />
          {(() => {
            const risco = d.amigos.filter((a) => a.laco.estado === "risco").length;
            return risco ? (
              <Numero valor={risco} rotulo={risco === 1 ? "sequência acaba hoje" : "sequências acabam hoje"} icone={Flame} tom="bg-warn-soft text-warn" />
            ) : (
              <Numero valor={d.amigos.length} rotulo={d.amigos.length === 1 ? "laço" : "laços"} icone={HeartHandshake} tom="bg-ok-soft text-ok" />
            );
          })()}
        </div>
        {d.eu.bonecoPadrao && (
          <p className="mt-3 rounded-xl bg-coin-soft px-3 py-2 text-[0.8rem] text-ink">
            Seu boneco ainda é o padrão.{" "}
            <Link to="/quarto/avatar" className="font-bold underline">
              Monte o seu avatar
            </Link>{" "}
            para aparecer do seu jeito nas interações.
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <Link to="/quarto/avatar" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-[0.82rem] font-semibold hover:bg-sunken">
            <Shirt className="size-4" aria-hidden /> Vestir avatar
          </Link>
          {link && (
            <Link to={link} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-[0.82rem] font-semibold hover:bg-sunken">
              <Eye className="size-4" aria-hidden /> Ver como visitante
            </Link>
          )}
          {link && (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(`${location.origin}${link}`).then(() => {
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 1800);
                });
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-[0.82rem] font-semibold hover:bg-sunken"
            >
              <Copy className="size-4" aria-hidden /> {copiado ? "Link copiado!" : "Copiar link"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function Recebidas({ d, onVer }: { d: DadosHub; onVer: (r: InteracaoRecebida) => void }) {
  return (
    <section id="interacoes" aria-labelledby="h-interacoes" className={`${CARTAO} scroll-mt-20 p-5`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="h-interacoes" className="font-display text-lg font-bold">
          Interações recebidas
        </h2>
        <span className="text-[0.75rem] text-ink-soft">últimas {d.recebidas.length || ""}</span>
      </div>
      {d.recebidas.length === 0 ? (
        <div className="mt-3">
          <Vazio>Ninguém interagiu com você ainda. Visite quartos e mande um oi: quem recebe costuma retribuir!</Vazio>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {d.recebidas.map((r) => {
            const it = interacaoPorId(r.tipo)!;
            const Icone = iconeInteracao(it.icone);
            return (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <div className="relative">
                  <Rosto url={r.de.retrato} nome={r.de.nome} />
                  <span className={`absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full ring-2 ring-surface ${it.cor}`} aria-hidden>
                    <Icone className="size-3" />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.88rem] leading-snug">
                    {r.de.username ? (
                      <Link to={`/u/${r.de.username}`} className="font-bold hover:underline">
                        {r.de.nome}
                      </Link>
                    ) : (
                      <b>{r.de.nome}</b>
                    )}{" "}
                    {it.verbo}
                  </p>
                  <p className="text-[0.72rem] text-ink-soft">
                    {r.nova && <span className="mr-1.5 inline-block size-2 rounded-full bg-brand align-middle" aria-label="nova" />}
                    {quando(r.quando)}
                  </p>
                </div>
                {r.de.username && (
                  <button type="button" onClick={() => onVer(r)} className="inline-flex h-9 shrink-0 items-center rounded-full bg-gradient-brand px-3.5 text-[0.78rem] font-bold text-white shadow-glow hover:opacity-90">
                    Ver e retribuir
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Visibilidade({ v }: { v: "publico" | "privado" }) {
  const f = useFetcher<{ ok: boolean }>();
  const atual = (f.formData?.get("visibilidade") as "publico" | "privado" | null) ?? v;
  const opcao = (id: "publico" | "privado", rotulo: string, Icone: typeof Globe) => (
    <button
      type="button"
      aria-pressed={atual === id}
      onClick={() => f.submit({ intent: "visibilidade", visibilidade: id }, { method: "post" })}
      className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-[0.82rem] font-semibold transition ${atual === id ? "bg-gradient-brand text-white shadow-glow" : "text-ink-soft hover:bg-sunken"}`}
    >
      <Icone className="size-4" aria-hidden /> {rotulo}
    </button>
  );
  return (
    <section aria-labelledby="h-vis" className={`${CARTAO} p-5`}>
      <h2 id="h-vis" className="font-display font-bold">
        Quem pode visitar
      </h2>
      <div className="mt-3 flex gap-1 rounded-2xl border border-line p-1">
        {opcao("publico", "Todos", Globe)}
        {opcao("privado", "Só eu", Lock)}
      </div>
      <p className="mt-2 text-[0.75rem] text-ink-soft">
        {atual === "publico" ? "Seu quarto aparece no perfil e na vitrine, e qualquer pessoa pode interagir com você." : "Ninguém além de você vê o quarto. As interações pelo perfil continuam abertas."}
      </p>
    </section>
  );
}

/** Uma linha de "Seus laços": quando falta a amizade, o botão de seguir aparece ali mesmo. */
function LinhaLaco({ a, social, onInteragir }: { a: MeuLaco; social: boolean; onInteragir: (l: MeuLaco) => void }) {
  const v = useRelacao(a.username, a.relacao);
  const revalidar = useRevalidator();
  const antes = useRef(a.relacao);
  useEffect(() => {
    if (v.ocupado || v.relacao === antes.current) return;
    antes.current = v.relacao;
    void revalidar.revalidate(); // o nível do laço muda ao virar amigo
  }, [v.ocupado, v.relacao, revalidar]);
  const travado = social && !a.laco.amigos && a.laco.nivel >= NIVEL_MAX_SEM_AMIZADE;
  return (
    <li className="flex flex-col gap-1.5 py-2.5">
      <div className="flex items-center gap-2.5">
        <Link to={`/u/${a.username}/quarto`} className="shrink-0" aria-label={`Quarto de ${a.nome}`}>
          <Rosto url={a.retrato} nome={a.nome} tamanho="size-10" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.88rem] font-bold">{a.nome}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <SeloLaco laco={a.laco} claro />
            <ChamaSequencia laco={a.laco} claro />
            {social && <ChipRelacao relacao={v.relacao} />}
          </div>
        </div>
        <button type="button" onClick={() => onInteragir(a)} className={`inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[0.75rem] font-bold ${a.laco.estado === "risco" && a.laco.faltaEu ? "bg-gradient-brand text-white shadow-glow" : "border border-line hover:bg-sunken"}`}>
          Interagir
        </button>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-gradient-brand" style={{ width: `${Math.round(a.laco.fracao * 100)}%` }} />
      </div>
      <div className="flex items-center gap-2">
        {travado && <Lock className="size-3 shrink-0 text-ink-soft" aria-hidden />}
        <p className={`min-w-0 flex-1 text-[0.72rem] ${a.laco.estado === "risco" ? "font-semibold text-warn" : "text-ink-soft"}`}>{dicaLaco(a.laco, a.nome)}</p>
        {travado && v.relacao !== "amigos" && <BotaoSeguir v={v} username={a.username} nome={a.nome} compacto />}
      </div>
    </li>
  );
}

function Lacos({ lacos, onInteragir }: { lacos: MeuLaco[]; onInteragir: (l: MeuLaco) => void }) {
  const social = useSistemas()("amigos").visivel;
  const amigos = lacos.filter((l) => l.relacao === "amigos");
  const outros = lacos.filter((l) => l.relacao !== "amigos");
  const [escolhida, setAba] = useState<"amigos" | "outros" | null>(null);
  const aba = escolhida ?? (amigos.length ? "amigos" : "outros");
  const lista = !social ? lacos : aba === "amigos" ? amigos : outros;
  return (
    <section id="lacos" aria-labelledby="h-lacos" className={`${CARTAO} scroll-mt-20 p-5`}>
      <h2 id="h-lacos" className="font-display font-bold">
        Seus laços
      </h2>
      <p className="text-[0.75rem] text-ink-soft">Interagir fortalece o laço: sobe de nível, libera interações e dá AP aos dois. Interajam os dois no mesmo dia para a sequência crescer.</p>
      {social && lacos.length > 0 && (
        <div role="tablist" aria-label="Seus laços" className="mt-3 flex gap-1 rounded-full border border-line p-1">
          {([["amigos", "Amigos", amigos.length], ["outros", "Outros", outros.length]] as const).map(([chave, rotulo, n]) => (
            <button key={chave} type="button" role="tab" aria-selected={aba === chave} onClick={() => setAba(chave)} className={`min-h-8 flex-1 rounded-full text-[0.78rem] font-semibold ${aba === chave ? "bg-gradient-brand text-white shadow-glow" : "text-ink-soft hover:text-ink"}`}>
              {rotulo} ({n})
            </button>
          ))}
        </div>
      )}
      {lacos.length === 0 ? (
        <p className="mt-3 text-[0.85rem] text-ink-soft">Seus laços aparecem aqui depois da primeira interação. Que tal mandar um oi para alguém da vitrine?</p>
      ) : lista.length === 0 ? (
        <p className="mt-3 text-[0.85rem] text-ink-soft">{aba === "amigos" ? "Amizade aqui é seguir um ao outro. Siga de volta quem interage com você." : "Todos os seus laços já são amizades."}</p>
      ) : (
        <ul className="mt-3 flex flex-col divide-y divide-line">
          {lista.map((a) => <LinhaLaco key={a.username} a={a} social={social} onInteragir={onInteragir} />)}
        </ul>
      )}
    </section>
  );
}

const PASSOS = [
  { icone: Paintbrush, titulo: "Decore", texto: "Kit inicial grátis e mais móveis na loja, com AP Coins. Salve e o quarto ganha uma foto." },
  { icone: Shirt, titulo: "Vista o seu boneco", texto: "Cabelo, roupas e acessórios: é você nas visitas e interações." },
  { icone: HeartHandshake, titulo: "Interaja", texto: "Abraço, toca aqui, cutucada... direto no perfil da pessoa. Retribuir vale ponto em dobro." },
  { icone: Flame, titulo: "Fortaleça laços", texto: "Laços sobem de Conhecidos a Nakama, liberam interações e dão AP. Sequências de 3, 7, 14 e 30 dias também." },
];

function ComoFunciona() {
  const social = useSistemas()("amigos").visivel;
  return (
    <section aria-labelledby="h-como" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <h2 id="h-como" className="sr-only">
        Como funciona
      </h2>
      {PASSOS.map(({ icone: Icone, titulo, texto }, i) => (
        <div key={titulo} className={`${CARTAO} flex gap-3 p-4`}>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand dark:text-glow" aria-hidden>
            <Icone className="size-5" />
          </span>
          <div>
            <p className="font-display font-bold">
              <span className="text-ink-soft">{i + 1}.</span> {titulo}
            </p>
            <p className="text-[0.82rem] text-ink-soft">{texto}{social && i === 3 ? " De Parceiros em diante, e nos prêmios de sequência, só entre amigos: sigam um ao outro." : ""}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

function EmAlta({ quartos }: { quartos: Cartao[] }) {
  return (
    <section aria-labelledby="h-alta">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <Eyebrow>Vitrine</Eyebrow>
          <h2 id="h-alta" className="mt-1 font-display text-xl font-bold">
            Quartos em alta
          </h2>
        </div>
        <Link to="/quartos" className="inline-flex items-center gap-1 py-1.5 text-[0.85rem] font-semibold text-brand hover:underline dark:text-glow">
          Ver todos <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      {quartos.length === 0 ? (
        <Vazio>Os quartos da comunidade aparecem aqui assim que tiverem foto e 5 peças. Que tal ser o primeiro?</Vazio>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {quartos.map((q, i) => (
            <CartaoQuarto key={q.username} q={q} posicao={i} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** 4 sugestões por vez, com "Ver outras pessoas" girando o grupo. Sem lista completa, para o quarto não virar diretório de gente. */
function Conhecer({ pessoas }: { pessoas: PessoaDoCartao[] }) {
  const { escondido, dispensar } = useDispensados();
  const [giro, setGiro] = useState(0);
  const visiveis = pessoas.filter((p) => !escondido(p.username));
  const grupos = Math.ceil(visiveis.length / 4);
  if (!grupos) return null;
  const atual = giro % grupos;
  const quatro = visiveis.slice(atual * 4, atual * 4 + 4);
  return (
    <section aria-labelledby="h-conhecer">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <Eyebrow>Gente nova</Eyebrow>
          <h2 id="h-conhecer" className="mt-1 font-display text-xl font-bold">Pessoas para conhecer</h2>
        </div>
        {grupos > 1 && (
          <button type="button" onClick={() => setGiro(atual + 1)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[0.8rem] font-bold hover:bg-sunken">
            <RefreshCw className="size-3.5" aria-hidden /> Ver outras<span className="max-sm:hidden"> pessoas</span>
            <span className="font-semibold text-ink-soft tabular-nums">{atual + 1}/{grupos}</span>
          </button>
        )}
      </div>
      <ul aria-live="polite" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {quatro.map((p) => <CartaoPessoa key={p.username} p={p} onDispensar={() => dispensar(p.username)} />)}
      </ul>
    </section>
  );
}

const CHAVE_CONVITE = "ap-convite-email-social";

/** Convite discreto para os avisos por e-mail; "Agora não" fica lembrado neste aparelho. */
function ConviteEmail() {
  const f = useFetcher();
  const [visto, setVisto] = useState(true);
  useEffect(() => setVisto(Boolean(localStorage.getItem(CHAVE_CONVITE))), []);
  const pronto = f.formData || f.data;
  if (visto) return null;
  if (pronto) return <p role="status" className={`${CARTAO} p-4 text-[0.85rem] font-semibold text-ok`}>Pronto. Você pode desligar quando quiser em Privacidade.</p>;
  return (
    <div className={`${CARTAO} flex flex-wrap items-center gap-3 p-4`}>
      <Mail className="size-5 shrink-0 text-brand dark:text-glow" aria-hidden />
      <p className="min-w-0 flex-1 basis-60 text-[0.88rem]">Quer saber por e-mail quando uma sequência estiver para acabar? No máximo 2 e-mails por semana.</p>
      <button type="button" onClick={() => f.submit({ intent: "email-social", aceito: "1" }, { method: "post", action: "/configuracoes?aba=privacidade" })} className="h-10 rounded-full bg-gradient-brand px-5 text-[0.85rem] font-bold text-white shadow-glow">
        Quero
      </button>
      <button type="button" onClick={() => { localStorage.setItem(CHAVE_CONVITE, "1"); setVisto(true); }} className="h-10 rounded-full px-3 text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
        Agora não
      </button>
    </div>
  );
}

export function HubQuarto({ d }: { d: DadosHub }) {
  const [ver, setVer] = useState<InteracaoRecebida | null>(null);
  const [com, setCom] = useState<MeuLaco | null>(null);
  return (
    <div className="flex flex-col gap-8">
      <MeuQuartoDestaque d={d} />
      {d.rodada && <SeuDiaNoQuarto r={d.rodada} lacos={d.amigos} onInteragir={setCom} />}
      {d.convidarEmail && <ConviteEmail />}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Recebidas d={d} onVer={setVer} />
        <div className="flex flex-col gap-4">
          {d.social && <Visibilidade v={d.social.visibility} />}
          <Lacos lacos={d.amigos} onInteragir={setCom} />
        </div>
      </div>
      {d.conhecer && d.conhecer.length > 0 && <Conhecer pessoas={d.conhecer} />}
      {d.vitrine && <VitrineSemana v={d.vitrine} />}
      <EmAlta quartos={d.emAlta} />
      <ComoFunciona />
      {com && (
        <JanelaInteracao
          modo="enviar"
          logado
          enviarJa={false}
          tipoInicial="oi"
          eu={{ nome: d.eu.nome, username: d.eu.username ?? "", boneco: d.eu.boneco }}
          outro={{ nome: com.nome, username: com.username, boneco: null }}
          onFechar={() => setCom(null)}
        />
      )}
      {ver?.de.username && (
        <JanelaInteracao
          modo="ver"
          logado
          tipoInicial={ver.tipo as TipoInteracao}
          eu={{ nome: d.eu.nome, username: d.eu.username ?? "", boneco: d.eu.boneco }}
          outro={{ nome: ver.de.nome, username: ver.de.username, boneco: null }}
          onFechar={() => setVer(null)}
        />
      )}
    </div>
  );
}

/** Sem conta: o convite e a vitrine. */
export function HubVisitante({ emAlta, loginAberto }: { emAlta: Cartao[]; loginAberto: boolean }) {
  return (
    <div className="flex flex-col gap-8">
      <section className={`${CARTAO} grid grid-cols-1 gap-4 overflow-hidden p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8`}>
        <div>
          <h2 className="font-display text-2xl font-bold">Monte o seu quarto otaku</h2>
          <p className="mt-2 max-w-[56ch] text-ink-soft">Decore com móveis e itens de anime, vista o seu boneco e interaja com a comunidade direto no perfil de cada um.</p>
        </div>
        {loginAberto && (
          <BotoesConta redirect="/quarto" className={BOTAO_MARCA} criar="Criar conta e começar" entrar="Entrar e começar" />
        )}
      </section>
      <EmAlta quartos={emAlta} />
      <ComoFunciona />
    </div>
  );
}
