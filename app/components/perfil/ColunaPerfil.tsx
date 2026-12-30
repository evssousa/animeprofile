// O fim da Visão geral do perfil: "Sobre mim" com conquistas, gosto e Nakamas ao lado, na medida do texto; o que não cabe desce em
// pares. Sem texto, os blocos usam a largura toda. Desenho aprovado em 2026-12-30 (docs/plano-coluna-perfil.md).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import { Cake, CalendarDays, ChevronDown, MapPin, UserRound, type LucideIcon } from "lucide-react";
import { Cabecalho } from "~/components/home/Cabecalho";
import { useSistemas } from "~/components/layout/UserMenu";
import { NakamasPerfil } from "~/components/mundo/social/NakamasPerfil";
import { alturaDoTexto, alturaSobre, FOLGA, repartirBlocos, TETO_CELULAR, tetoDoTexto, type AlturaBloco, type Bloco } from "~/lib/perfil/coluna";
import type { ConquistaPerfil, Gosto } from "~/lib/perfil/conquistas";
import type { Nakama } from "~/server/mundo/nakamas.server";
import type { PerfilPublico } from "~/server/perfil/perfil.server";
import { Conquistas, EmblemasEspeciais } from "./Conquistas";

type Anime = PerfilPublico["animes"][number];
type Dado = [LucideIcon, string];
const DUPLA = "grid grid-cols-1 gap-8.5 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-14";

function dadosDe(p: PerfilPublico): Dado[] {
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${p.desde.replace(" ", "T")}Z`));
  return [...(p.aniversario ? [[Cake, p.aniversario] as Dado] : []), ...(p.local ? [[MapPin, p.local] as Dado] : []), ...(p.genero ? [[UserRound, p.genero] as Dado] : []), [CalendarDays, `Aqui desde ${mes}`]];
}

const Dados = ({ dados, linha = false }: { dados: Dado[]; linha?: boolean }) => (
  <ul className={`text-ink-soft ${linha ? "flex flex-wrap gap-x-6.5 gap-y-2" : "grid gap-[11px]"}`}>
    {dados.map(([Icone, texto]) => <li key={texto} className="flex min-w-0 items-center gap-[11px]"><Icone className="size-[18px] shrink-0" aria-hidden /> <span className="min-w-0 [overflow-wrap:anywhere]">{texto}</span></li>)}
  </ul>
);

/** Texto longo do perfil: para na altura da coluna ao lado (no celular, numa altura fixa) e "Ler mais" abre o resto. */
function SobreMim({ html, dados, alturaLado, lado }: { html: string; dados: Dado[]; /** Estimada no servidor; 0 = nada ao lado. */ alturaLado: number; /** A coluna de verdade, para medir. */ lado: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  const [teto, setTeto] = useState(() => (alturaLado ? tetoDoTexto(alturaLado, dados.length) : 0));
  const [corta, setCorta] = useState(() => ({ celular: alturaDoTexto(html, 40) > TETO_CELULAR + FOLGA, pc: teto > 0 && alturaDoTexto(html) > teto + FOLGA }));
  useEffect(() => {
    const medir = () => {
      const el = ref.current;
      if (!el) return;
      const pc = window.matchMedia("(min-width: 1024px)").matches;
      const novo = lado.current ? tetoDoTexto(lado.current.offsetHeight, dados.length) : 0;
      setTeto(novo);
      // scrollHeight é a altura do texto inteiro, mesmo cortado.
      setCorta({ celular: el.scrollHeight > TETO_CELULAR + FOLGA, pc: pc ? novo > 0 && el.scrollHeight > novo + FOLGA : false });
    };
    medir();
    const o = new ResizeObserver(medir);
    if (lado.current) o.observe(lado.current);
    if (ref.current?.firstElementChild) o.observe(ref.current.firstElementChild);
    return () => o.disconnect();
  }, [html, dados.length, lado]);
  const celular = corta.celular && !aberto;
  const pc = corta.pc && !aberto;
  return (
    <section aria-labelledby="h-sobre" className="min-w-0">
      <Cabecalho id="h-sobre" titulo="Sobre mim"><span className="min-h-11" aria-hidden /></Cabecalho>
      <div ref={ref} id="texto-sobre" style={{ "--teto": `${teto}px`, "--teto-cel": `${TETO_CELULAR}px` } as CSSProperties} className={`${celular ? "max-lg:max-h-(--teto-cel) max-lg:overflow-hidden max-lg:mask-b-from-[calc(100%-90px)]" : ""} ${pc ? "lg:max-h-(--teto) lg:overflow-hidden lg:mask-b-from-[calc(100%-90px)]" : ""}`} onFocus={() => (celular || pc) && setAberto(true)}>
        {/* HTML montado no servidor a partir do Markdown e limpo por sanitizeUserHtml. */}
        <div className="prose-ap prose-perfil flow-root text-pretty [overflow-wrap:anywhere] [&_img]:max-h-[420px] [&_img]:rounded-2xl" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
      {(corta.celular || corta.pc) && (
        <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} aria-controls="texto-sobre" className={`inline-flex min-h-11 items-center gap-1 font-semibold text-link hover:underline ${corta.celular ? "" : "max-lg:hidden"} ${corta.pc ? "" : "lg:hidden"}`}>
          {aberto ? "Mostrar menos" : "Ler mais"} <ChevronDown className={`size-4 ${aberto ? "rotate-180" : ""}`} aria-hidden />
        </button>
      )}
      <div className="mt-4"><Dados dados={dados} /></div>
    </section>
  );
}

function juntar(nomes: string[], resto: number) {
  const tudo = resto > 0 ? [...nomes, `mais ${resto}`] : nomes;
  return tudo.length < 2 ? tudo.join("") : `${tudo.slice(0, -1).join(", ")} e ${tudo.at(-1)}`;
}

export function GostoEmAnimes({ gosto, iguais, larga = false }: { gosto: Gosto; /** Favoritos do perfil que também são de quem visita. */ iguais: Anime[]; larga?: boolean }) {
  const mostra = iguais.slice(0, 3);
  return (
    <section aria-labelledby="h-gosto" className="min-w-0">
      <Cabecalho id="h-gosto" titulo="Gosto em animes"><span className="min-h-11" aria-hidden /></Cabecalho>
      <ul className={`grid grid-cols-1 gap-3.5 ${larga ? "lg:grid-cols-3 lg:gap-10" : ""}`}>
        {gosto.generos.map((g) => (
          <li key={g.nome}>
            <p className="flex items-baseline justify-between gap-3"><b className="font-display text-[1.12rem] leading-tight font-bold">{g.nome}</b><span className="shrink-0 text-sm text-ink-soft tabular-nums">{g.vezes} de {gosto.total} favoritos</span></p>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-sunken" aria-hidden><div className="h-full rounded-full bg-gradient-brand" style={{ width: `${Math.max(4, (g.vezes / gosto.total) * 100)}%` }} /></div>
          </li>
        ))}
      </ul>
      {mostra.length > 0 && (
        <div className="mt-5 flex items-center gap-3.5">
          <span className="flex shrink-0 -space-x-4" aria-hidden>
            {mostra.map((a) => (a.capa ? <img key={a.id} src={a.capa} alt="" loading="lazy" className="h-[72px] w-[50px] rounded-[9px] border-2 border-paper object-cover" /> : <span key={a.id} className="h-[72px] w-[50px] rounded-[9px] border-2 border-paper bg-sunken" />))}
          </span>
          <p className="min-w-0">
            <b className="block font-display text-[1.06rem] leading-tight font-bold">{iguais.length === 1 ? "1 favorito igual ao seu" : `${iguais.length} favoritos iguais aos seus`}</b>
            <span className="mt-0.5 line-clamp-2 text-sm leading-snug text-ink-soft">{juntar(mostra.map((a) => a.titulo), iguais.length - mostra.length)}</span>
          </p>
        </div>
      )}
    </section>
  );
}

/** Animes do perfil que também são meus; só pergunta quando há conta e o perfil não é meu. */
function useIguais(animes: Anime[], perguntar: boolean): Anime[] {
  const [meus, setMeus] = useState<number[]>([]);
  useEffect(() => {
    if (!perguntar) return setMeus([]);
    let vivo = true;
    fetch("/api/eu/perfil", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : { favoritos: [] }))
      .then((j: { favoritos?: number[] }) => vivo && setMeus(j.favoritos ?? []))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [perguntar]);
  return animes.filter((a) => meus.includes(a.id));
}

const ConviteSobre = () => (
  <section className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5 rounded-3xl bg-sunken px-5.5 py-5">
    <div className="min-w-0">
      <h2 className="font-display text-[1.4rem] leading-tight font-bold">Conte um pouco sobre você</h2>
      <p className="mt-1 text-pretty text-ink-soft">Duas linhas já ajudam a achar gente que gosta das mesmas coisas.</p>
    </div>
    <Link to="/configuracoes#identidade" className="inline-flex h-11 items-center rounded-full bg-gradient-brand px-5 font-semibold text-white hover:opacity-90">Escrever</Link>
  </section>
);

export function ColunaPerfil({ p, conquistas, gosto, nakamas, retratoDono, dono, visitanteComConta }: { p: PerfilPublico; conquistas: ConquistaPerfil[]; gosto: Gosto | null; /** null = Quarto Otaku fechado. */ nakamas: Nakama[] | null; retratoDono: string | null; dono: boolean; visitanteComConta: boolean }) {
  const lado = useRef<HTMLDivElement>(null);
  const sistema = useSistemas();
  const [todas, setTodas] = useState(conquistas);
  useEffect(() => setTodas(conquistas), [conquistas]);
  // Conquista de sistema desligado não aparece; "Missões" é o dono das conquistas em geral.
  const visiveis = sistema("missoes").visivel ? todas.filter((c) => sistema(c.sistema ?? undefined).visivel) : [];
  // As que têm imagem própria (de evento) ficam à parte das medalhas.
  const medalhas = visiveis.filter((c) => !c.imagem);
  const emblemas = visiveis.filter((c) => c.imagem);
  const iguais = useIguais(p.animes, visitanteComConta && !!gosto);
  const dados = dadosDe(p);
  const alturas: AlturaBloco[] = [
    ...(medalhas.length ? [{ bloco: "conquistas" as const, altura: 180 }] : []),
    ...(emblemas.length ? [{ bloco: "emblemas" as const, altura: emblemas.length <= 2 ? 40 + emblemas.length * 112 : 196 }] : []),
    ...(gosto ? [{ bloco: "gosto" as const, altura: 56 + gosto.generos.length * 48 }] : []),
    ...(nakamas && (dono || nakamas.length) ? [{ bloco: "nakamas" as const, altura: nakamas.length ? 56 + nakamas.length * 74 : 110 }] : []),
  ];
  const desenhar = (b: Bloco, larga = false): ReactNode =>
    b === "conquistas" ? <Conquistas key={b} todas={medalhas} nome={p.nome} dono={dono} larga={larga} onMudar={setTodas} />
    : b === "emblemas" ? <EmblemasEspeciais key={b} todos={emblemas} nome={p.nome} larga={larga} />
    : b === "gosto" ? <GostoEmAnimes key={b} gosto={gosto!} iguais={iguais} larga={larga} />
    : <NakamasPerfil key={b} nakamas={nakamas ?? []} retratoDono={retratoDono} nomeDono={p.nome} dono={dono} largo={larga} />;
  /** Dois por linha; o que sobra sozinho usa a linha toda. */
  const emPares = (lista: Bloco[]): ReactNode =>
    lista.length === 0 ? null
    : lista.length % 2 ? <>{desenhar(lista[0], true)}{emPares(lista.slice(1))}</>
    : <><div className={DUPLA}>{lista.slice(0, 2).map((b) => desenhar(b))}</div>{emPares(lista.slice(2))}</>;

  const todos = alturas.map((a) => a.bloco);
  if (!p.sobreHtml)
    return (
      <>
        {dono && <ConviteSobre />}
        <Dados dados={dados} linha />
        {emPares(todos)}
      </>
    );
  const r = repartirBlocos(alturaSobre(p.sobreHtml, dados.length), alturas);
  return (
    <>
      <div className={DUPLA}>
        <SobreMim html={p.sobreHtml} dados={dados} alturaLado={r.alturaLado} lado={lado} />
        {/* items-start: a altura medida é a dos blocos, não a da linha. */}
        {r.lado.length > 0 && <div ref={lado} className="flex min-w-0 flex-col gap-8.5 self-start lg:gap-9">{r.lado.map((b) => desenhar(b))}</div>}
      </div>
      {emPares(r.embaixo)}
    </>
  );
}
