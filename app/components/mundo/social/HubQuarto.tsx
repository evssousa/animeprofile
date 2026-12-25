// Início do Quarto Otaku (/quarto). Logado: o quarto grande com o baú dos amigos ao lado, os amigos, quartos para visitar e móveis.
// Sem conta: o convite com um quarto de exemplo e os três passos. Visual do protótipo aprovado em 2026-12-25.
import { useState } from "react";
import { Link, useFetcher } from "react-router";
import { Check, Globe, Lock, Paintbrush, Share2, Sofa } from "lucide-react";
import { Vazio } from "~/components/base";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { Cabecalho } from "~/components/home/Cabecalho";
import { Moeda } from "~/components/recompensas/Bau";
import type { TipoInteracao } from "~/lib/mundo/interacoes";
import type { CartaoQuarto as Cartao, ResumoSocial } from "~/server/mundo/social.server";
import type { InteracaoRecebida, MeuLaco } from "~/server/mundo/interacoes.server";
import type { MovelDoTrilho } from "~/server/mundo/loja-quarto.server";
import type { Rodada } from "~/server/mundo/rodada.server";
import type { BonecoDados } from "./apoio";
import { BauAmigos } from "./BauAmigos";
import { GradeQuartos } from "./CartaoQuarto";
import { ListaLacos, UltimaInteracao } from "./ComAmigos";
import { JanelaInteracao } from "./JanelaInteracao";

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
  moveis: MovelDoTrilho[];
};

const BOTAO = "inline-flex h-[46px] items-center justify-center gap-2 rounded-full px-[19px] text-[0.95rem] font-semibold whitespace-nowrap max-sm:px-[15px]";
/** Botão principal e claro sobre o palco creme (cores fixas: o palco é igual nos dois temas). */
export const PALCO_MARCA = `${BOTAO} bg-[#c2352b] text-white hover:bg-[#a92c23]`;
export const PALCO_CLARO = `${BOTAO} bg-white/90 text-[#2a1f1c] hover:bg-white`;

function Visibilidade({ v }: { v: "publico" | "privado" }) {
  const f = useFetcher<{ ok: boolean }>();
  const atual = (f.formData?.get("visibilidade") as "publico" | "privado" | null) ?? v;
  const aberto = atual === "publico";
  const Icone = aberto ? Globe : Lock;
  return (
    <button type="button" aria-pressed={aberto} title={aberto ? "Qualquer pessoa pode visitar. Toque para fechar." : "Só você vê o quarto. Toque para abrir."} onClick={() => f.submit({ intent: "visibilidade", visibilidade: aberto ? "privado" : "publico" }, { method: "post" })} className={PALCO_CLARO}>
      <Icone className="size-[18px]" aria-hidden />
      {aberto ? <span>Aberto<span className="max-[359px]:hidden"> a visitas</span></span> : "Só eu vejo"}
    </button>
  );
}

export function BotaoLink({ url, titulo, className = PALCO_CLARO }: { url: string; titulo: string; className?: string }) {
  const [copiado, setCopiado] = useState(false);
  const compartilhar = async () => {
    const link = `${location.origin}${url}`;
    try {
      if (navigator.share) return await navigator.share({ title: titulo, url: link });
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // cancelou o compartilhar
    }
  };
  return (
    <button type="button" onClick={compartilhar} title={copiado ? "Link copiado" : "Compartilhar"} aria-label={copiado ? "Link copiado" : "Compartilhar o quarto"} className={`${className} !w-[46px] !px-0`}>
      {copiado ? <Check className="size-[18px]" aria-hidden /> : <Share2 className="size-[18px]" aria-hidden />}
    </button>
  );
}

function MeuQuarto({ d }: { d: DadosHub }) {
  const link = d.eu.username ? `/u/${d.eu.username}/quarto` : null;
  const pecas = d.social?.pecas ?? 0;
  const curtidas = d.social?.curtidas ?? 0;
  const foto = d.foto ? (
    <img src={d.foto} alt="Foto do meu quarto" width={1200} height={900} className="palco-foto h-auto w-full max-w-[600px] scale-[1.18] lg:max-w-[600px]" />
  ) : (
    <span className="grid min-h-60 place-items-center text-center lg:min-h-80">
      <span>
        <Sofa className="mx-auto size-12 text-[#c2352b]" aria-hidden />
        <span className="mt-2 block max-w-[30ch] text-[#6b5a50]">{pecas ? "Abra Decorar: a foto do quarto sai sozinha em alguns segundos." : "Coloque o primeiro móvel e salve. A foto do quarto aparece aqui."}</span>
      </span>
    </span>
  );
  const quadro = "grid place-items-center px-3 pt-4 lg:px-6 lg:pt-6 lg:pb-24";
  return (
    <section aria-label="Meu quarto" className="palco-creme relative overflow-hidden max-sm:-mx-4 sm:rounded-[30px]">
      {link && d.foto ? <Link to={link} aria-label="Entrar no meu quarto" className={quadro}>{foto}</Link> : <div className={quadro}>{foto}</div>}
      <div className="grid grid-cols-1 gap-3.5 px-4 pt-3.5 pb-4.5 lg:absolute lg:inset-x-0 lg:bottom-0 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:px-6 lg:py-5">
        <div className="min-w-0">
          <h2 className="truncate font-display text-[1.4rem] leading-tight font-bold lg:text-2xl">Quarto de {d.eu.nome}</h2>
          {d.eu.bonecoPadrao ? (
            <p className="text-sm text-[#6b5a50]">Seu boneco ainda é o padrão. <Link to="/quarto/avatar" className="font-semibold text-[#c2352b] underline">Monte o seu</Link></p>
          ) : (
            <p className="text-sm text-[#6b5a50]">{pecas} {pecas === 1 ? "peça" : "peças"}, {curtidas} {curtidas === 1 ? "curtida" : "curtidas"}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/quarto/decorar" className={PALCO_MARCA}><Paintbrush className="size-[18px]" aria-hidden />Decorar</Link>
          {d.social && <Visibilidade v={d.social.visibility} />}
          {link && <BotaoLink url={link} titulo={`Quarto de ${d.eu.nome}`} />}
        </div>
      </div>
    </section>
  );
}

function QuartosParaVisitar({ quartos }: { quartos: Cartao[] }) {
  if (!quartos.length) return null;
  return (
    <section aria-labelledby="h-visitar">
      <Cabecalho id="h-visitar" titulo="Quartos para visitar" to="/quartos" link="Ver todos" />
      <GradeQuartos quartos={quartos} destaque />
    </section>
  );
}

function MoveisDaLoja({ moveis }: { moveis: MovelDoTrilho[] }) {
  if (!moveis.length) return null;
  return (
    <section aria-labelledby="h-moveis">
      <Cabecalho id="h-moveis" titulo="Móveis para o quarto" to="/quarto/decorar?aba=loja" link="Ver a loja" />
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-4.5 lg:overflow-visible lg:px-0">
        {moveis.map((m, i) => (
          <li key={m.id} className={`relative w-32 shrink-0 snap-start lg:w-auto ${i >= 6 ? "lg:hidden" : ""}`}>
            <Link to={`/quarto/decorar?aba=loja&item=${m.id}`} className="group block">
              <span className="palco-creme grid aspect-square place-items-center overflow-hidden rounded-[20px] p-[12%]">
                {m.thumbUrl ? <img src={m.thumbUrl} alt="" loading="lazy" className="size-full object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" /> : <Sofa className="size-8 text-[#6b5a50]/50" aria-hidden />}
              </span>
              <span className="mt-2 block truncate text-sm font-semibold lg:text-[0.95rem]">{m.name}</span>
              <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold tabular-nums"><Moeda className="size-4" />{m.preco} <span className="sr-only">AP Coins</span></span>
              {m.aviso && <span className="block text-xs font-semibold text-coin">{m.aviso}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SECOES = "flex flex-col gap-10 lg:gap-14";

export function HubQuarto({ d }: { d: DadosHub }) {
  const [ver, setVer] = useState<InteracaoRecebida | null>(null);
  const [com, setCom] = useState<MeuLaco | null>(null);
  const ultima = d.recebidas[0];
  const eu = { nome: d.eu.nome, username: d.eu.username ?? "", boneco: d.eu.boneco };
  return (
    <div className={SECOES}>
      <div className={`grid grid-cols-1 gap-4 ${d.rodada ? "lg:grid-cols-[minmax(0,1fr)_320px]" : ""}`}>
        <MeuQuarto d={d} />
        {d.rodada && <BauAmigos r={d.rodada} lacos={d.amigos} onInteragir={setCom} />}
      </div>
      <section id="interacoes" aria-labelledby="h-amigos" className="scroll-mt-20">
        <Cabecalho id="h-amigos" titulo="Com seus amigos" to="/quartos#conhecer" link="Conhecer gente" />
        {!ultima && !d.amigos.length ? (
          <Vazio>Ninguém por aqui ainda. <Link to="/quartos" className="font-semibold text-link underline">Visite um quarto</Link> e mande um oi: quem recebe costuma retribuir.</Vazio>
        ) : (
          <div className={`grid grid-cols-1 gap-3.5 ${ultima && d.amigos.length ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-8" : ""}`}>
            {ultima && <UltimaInteracao r={ultima} eu={d.eu} onRetribuir={() => setVer(ultima)} />}
            {d.amigos.length > 0 && <ListaLacos lacos={d.amigos} recebidas={d.recebidas.slice(1)} convidarEmail={Boolean(d.convidarEmail)} onInteragir={setCom} />}
          </div>
        )}
      </section>
      <QuartosParaVisitar quartos={d.emAlta} />
      <MoveisDaLoja moveis={d.moveis} />
      {com && <JanelaInteracao modo="enviar" logado enviarJa={false} tipoInicial="oi" eu={eu} outro={{ nome: com.nome, username: com.username, boneco: null }} onFechar={() => setCom(null)} />}
      {ver?.de.username && <JanelaInteracao modo="ver" logado tipoInicial={ver.tipo as TipoInteracao} eu={eu} outro={{ nome: ver.de.nome, username: ver.de.username, boneco: null }} onFechar={() => setVer(null)} />}
    </div>
  );
}

const EX = "/mundo/exemplo";
const boneco = (n: string, className: string) => <img src={`${EX}/b-${n}.webp`} alt="" loading="lazy" className={className} />;

function Passo({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <li>
      <span className="palco-creme flex aspect-[16/8] items-end justify-center gap-4 overflow-hidden rounded-[20px] px-3.5 pt-3.5 lg:aspect-[16/10] lg:rounded-3xl">{children}</span>
      <h3 className="mt-3 font-display text-xl font-bold">{titulo}</h3>
      <p className="mt-0.5 text-ink-soft">{texto}</p>
    </li>
  );
}

/** Sem conta: o convite, os três passos, quartos e móveis. */
export function HubVisitante({ emAlta, moveis, loginAberto }: { emAlta: Cartao[]; moveis: MovelDoTrilho[]; loginAberto: boolean }) {
  return (
    <div className={SECOES}>
      <section aria-labelledby="h-convite" className="palco-creme relative overflow-hidden max-sm:-mx-4 sm:rounded-[30px] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center">
        <div className="relative z-10 px-4 pt-6.5 sm:px-8 lg:py-8 lg:pr-0 lg:pl-12">
          <h2 id="h-convite" className="font-display text-[1.9rem] leading-[1.05] font-bold text-balance lg:text-[2.9rem]">Monte o seu quarto otaku</h2>
          <p className="mt-2.5 mb-4.5 max-w-[34ch] text-[#6b5a50] lg:my-5 lg:text-lg">Os primeiros móveis e as roupas do boneco são grátis.</p>
          {loginAberto && <div className="[&_a+a]:!text-[#2a1f1c]"><BotoesConta redirect="/quarto" className={PALCO_MARCA} criar="Criar conta grátis" entrar="Entrar e começar" /></div>}
        </div>
        <div className="relative px-3 pt-3.5 pb-5.5 lg:py-8 lg:pr-10 lg:pl-0">
          <img src={`${EX}/q-ana.webp`} alt="Exemplo de quarto decorado" className="palco-foto h-auto w-full" />
          <div aria-hidden className="absolute right-3.5 bottom-3 flex items-end lg:right-6">
            {["lia", "caio", "rafa"].map((n) => <span key={n}>{boneco(n, "h-28 object-contain max-[359px]:h-20 lg:h-44")}</span>)}
          </div>
        </div>
      </section>
      <ol className="grid grid-cols-1 gap-5.5 lg:grid-cols-3 lg:gap-6">
        <Passo titulo="Decore" texto="Comece com o kit grátis e compre mais móveis com AP Coins.">
          {["escrivaninha", "cadeira-gamer", "luminaria-cogumelo"].map((s) => <img key={s} src={`${EX}/${s}.webp`} alt="" loading="lazy" className="mb-5 h-24 w-auto object-contain lg:mb-8 lg:h-28" />)}
        </Passo>
        <Passo titulo="Vista o boneco" texto="Cabelo, roupas e acessórios. É ele que aparece nas visitas.">
          {["ana", "duda", "beto"].map((n) => <span key={n} className="flex h-full items-end pb-2.5">{boneco(n, "h-[92%] w-auto object-contain")}</span>)}
        </Passo>
        <Passo titulo="Encontre a galera" texto="Visite quartos, dance junto e fortaleça a amizade.">
          <img src={`${EX}/i-danca0.webp`} alt="" loading="lazy" className="w-[82%] self-end" />
        </Passo>
      </ol>
      <QuartosParaVisitar quartos={emAlta} />
      <MoveisDaLoja moveis={moveis} />
    </div>
  );
}
