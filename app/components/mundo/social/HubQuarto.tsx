// Hub do Quarto Otaku (/quarto, docs/plano-quarto-otaku-social.md): o meu quarto em destaque, números, interações recebidas
// (ver e retribuir), amigos do quarto, visibilidade e quartos em alta. Sem conta: o convite e a vitrine.
import { useState } from "react";
import { Link, useFetcher } from "react-router";
import { ArrowRight, Copy, Eye, Globe, Heart, HeartHandshake, Lock, Paintbrush, Shirt, Sofa, Sparkles, Users } from "lucide-react";
import { BOTAO_MARCA, CARTAO, Eyebrow, Vazio } from "~/components/base";
import { CEU } from "~/components/mundo/Palco";
import { interacaoPorId, type TipoInteracao } from "~/lib/mundo/interacoes";
import type { CartaoQuarto as Cartao, ResumoSocial } from "~/server/mundo/social.server";
import type { Amigo, InteracaoRecebida } from "~/server/mundo/interacoes.server";
import { iconeInteracao, Rosto, type BonecoDados } from "./apoio";
import { CartaoQuarto } from "./CartaoQuarto";
import { JanelaInteracao } from "./JanelaInteracao";

export type DadosHub = {
  eu: { nome: string; username: string | null; retrato: string | null; boneco: BonecoDados; bonecoPadrao: boolean };
  foto: string | null;
  social: ResumoSocial | null;
  recebidas: InteracaoRecebida[];
  amigos: Amigo[];
  emAlta: Cartao[];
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
    <section aria-label="Meu quarto" className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="relative overflow-hidden rounded-3xl border border-line shadow-card" style={{ background: CEU }}>
        <div className="aspect-[16/10]">
          {d.foto ? (
            <img src={d.foto} alt="Foto do meu quarto" className="size-full object-contain" />
          ) : (
            <div className="grid size-full place-items-center p-6 text-center text-white/80">
              <div>
                <Sofa className="mx-auto size-10 text-[#ffd166]" aria-hidden />
                <p className="mt-2 font-display text-lg font-bold">Seu quarto ainda não tem foto</p>
                <p className="mt-1 text-[0.85rem] text-white/65">Decore e salve: a foto aparece aqui, no seu perfil e na vitrine.</p>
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
          <Numero valor={d.amigos.length} rotulo="amigos do quarto" icone={Users} tom="bg-ok-soft text-ok" />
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

function Amigos({ amigos }: { amigos: Amigo[] }) {
  return (
    <section aria-labelledby="h-amigos" className={`${CARTAO} p-5`}>
      <h2 id="h-amigos" className="font-display font-bold">
        Amigos do quarto
      </h2>
      <p className="text-[0.75rem] text-ink-soft">Quem mais interagiu com você nos últimos 30 dias.</p>
      {amigos.length === 0 ? (
        <p className="mt-3 text-[0.85rem] text-ink-soft">Seus amigos aparecem aqui depois das primeiras interações.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-4 gap-2">
          {amigos.map((a) => (
            <li key={a.username}>
              <Link to={`/u/${a.username}/quarto`} className="flex flex-col items-center gap-1 rounded-xl p-1.5 text-center hover:bg-sunken" title={`${a.nome}: ${a.vezes} interações`}>
                <Rosto url={a.retrato} nome={a.nome} tamanho="size-11" />
                <span className="w-full truncate text-[0.7rem] font-semibold">{a.nome}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const PASSOS = [
  { icone: Paintbrush, titulo: "Decore", texto: "Móveis, pôsteres e itens otaku. Salve e o quarto ganha uma foto." },
  { icone: Shirt, titulo: "Vista o seu boneco", texto: "Cabelo, roupas e acessórios: é você nas visitas e interações." },
  { icone: HeartHandshake, titulo: "Interaja", texto: "Abraço, toca aqui, cutucada, dança... direto no perfil da pessoa." },
];

function ComoFunciona() {
  return (
    <section aria-labelledby="h-como" className="grid gap-3 sm:grid-cols-3">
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
            <p className="text-[0.82rem] text-ink-soft">{texto}</p>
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
        <Link to="/quartos" className="inline-flex items-center gap-1 text-[0.85rem] font-semibold text-brand hover:underline dark:text-glow">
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

export function HubQuarto({ d }: { d: DadosHub }) {
  const [ver, setVer] = useState<InteracaoRecebida | null>(null);
  return (
    <div className="relative z-[1] -mt-12 flex flex-col gap-8 px-0 sm:px-2">
      <MeuQuartoDestaque d={d} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Recebidas d={d} onVer={setVer} />
        <div className="flex flex-col gap-4">
          {d.social && <Visibilidade v={d.social.visibility} />}
          <Amigos amigos={d.amigos} />
        </div>
      </div>
      <EmAlta quartos={d.emAlta} />
      <ComoFunciona />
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
    <div className="relative z-[1] -mt-12 flex flex-col gap-8 px-0 sm:px-2">
      <section className={`${CARTAO} grid gap-4 overflow-hidden p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8`}>
        <div>
          <h2 className="font-display text-2xl font-bold">Monte o seu quarto otaku</h2>
          <p className="mt-2 max-w-[56ch] text-ink-soft">Decore com móveis e itens de anime, vista o seu boneco e interaja com a comunidade direto no perfil de cada um.</p>
        </div>
        {loginAberto && (
          <Link to="/login?redirect=/quarto" className={BOTAO_MARCA}>
            Entrar e começar
          </Link>
        )}
      </section>
      <EmAlta quartos={emAlta} />
      <ComoFunciona />
    </div>
  );
}
