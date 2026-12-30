// Seções da Visão geral do perfil: Top 5, favoritos, figurinhas em destaque, "Sobre mim", blog e os cartões de quem está começando.
import { useLuzDaLista } from "~/lib/use-inclinar";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Cake, CalendarDays, ChevronRight, MapPin, PackageOpen, Plus, UserRound, type LucideIcon } from "lucide-react";
import { CARTAO } from "~/components/base";
import { Carta } from "~/components/Carta";
import { Cabecalho, LINK_SECAO } from "~/components/home/Cabecalho";
import { MiniPacote } from "~/components/pacotes/PelePacote";
import type { BlogCardData } from "~/lib/blog";
import { PACOTES } from "~/lib/economia/pacotes";
import { RARITY_LABEL, RARITY_STYLE, type Rarity } from "~/lib/stickers";
import type { PerfilPublico } from "~/server/perfil/perfil.server";

type Anime = PerfilPublico["animes"][number];
const BOTAO = "inline-flex h-[46px] w-max items-center justify-center gap-2 rounded-full bg-gradient-brand px-5 font-semibold whitespace-nowrap hover:opacity-90 max-[359px]:px-3.5";
const seta = <ChevronRight className="size-4" aria-hidden />;
const dataCurta = (s: string | null) => (s ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(s.includes("T") ? s : `${s.replace(" ", "T")}Z`)) : "");

/** Os fixados na ordem (até 5) e os outros. */
export function separarAnimes(animes: Anime[]) {
  const top = animes.filter((a) => a.posicao != null).slice(0, 5);
  return { top, outros: animes.filter((a) => !top.includes(a)) };
}

function Capa({ a, className = "" }: { a: Anime; className?: string }) {
  return (
    <Link to={a.link} title={a.titulo} className={`group relative block overflow-hidden bg-sunken ${className}`}>
      {a.capa ? <img src={a.capa} alt={a.titulo} loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-104 motion-reduce:transition-none" /> : <span className="absolute inset-0 grid place-items-center p-2 text-center text-xs font-semibold">{a.titulo}</span>}
    </Link>
  );
}

/** Pôster com o número; o grande leva o título. */
function Lugar({ a, n, grande, className }: { a?: Anime; n: number; grande: boolean; className: string }) {
  const raio = grande ? "rounded-[20px] lg:rounded-[26px]" : "rounded-[14px] lg:rounded-[18px]";
  if (!a)
    return (
      <li className={className}>
        <Link to="/configuracoes#top-animes" aria-label={`Escolher o ${n}º do Top 5`} className={`grid size-full place-items-center bg-sunken text-ink-soft hover:text-link ${raio}`}><Plus className="size-6" aria-hidden /></Link>
      </li>
    );
  return (
    <li className={`relative ${className}`}>
      <Capa a={a} className={`size-full ${raio}`} />
      <span className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end bg-linear-to-t from-[#0a0506]/85 to-transparent text-white ${raio} ${grande ? "gap-2.5 px-3.5 pt-15 pb-3.5 lg:gap-3.5 lg:px-5 lg:pt-22 lg:pb-5.5" : "px-2 pt-6 pb-2 lg:px-3"}`}>
        <span className={`font-display leading-[.8] font-extrabold tracking-[-.05em] ${grande ? "text-[4.75rem] max-[359px]:text-[3.6rem] lg:text-[6.9rem]" : "text-[2.1rem] lg:text-[2.75rem]"}`}>{n}</span>
        {grande && <span className="line-clamp-3 font-display text-[1.06rem] leading-[1.15] font-bold text-balance max-[359px]:text-sm lg:text-[1.44rem]" aria-hidden>{a.titulo}</span>}
      </span>
    </li>
  );
}

/** Top 5: o primeiro em grande e os outros em volta. Com menos de quatro, todos do mesmo tamanho; o dono vê os lugares vazios. */
export function Top5({ top, dono = false }: { top: Anime[]; dono?: boolean }) {
  const total = dono ? 5 : top.length;
  const comGrande = total >= 4;
  return (
    <section aria-labelledby="h-top5" className="flex min-w-0 flex-col">
      <Cabecalho id="h-top5" titulo="Top 5" to={dono ? "/configuracoes#top-animes" : undefined} link="Editar" />
      <ol className={`grid gap-2.5 lg:gap-3 ${comGrande ? "grid-cols-4 lg:flex-1 lg:grid-rows-2" : total === 1 ? "max-w-72 grid-cols-1" : total === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
        {Array.from({ length: total }, (_, i) => {
          const grande = comGrande ? i === 0 : total < 3;
          const forma = !comGrande ? "aspect-2/3" : i === 0 ? "col-span-2 row-span-2" : total === 4 && i === 3 ? "col-span-2 max-lg:aspect-4/3 lg:min-h-[210px]" : "max-lg:aspect-2/3 lg:min-h-[210px]";
          return <Lugar key={i} a={top[i]} n={i + 1} grande={grande} className={forma} />;
        })}
      </ol>
    </section>
  );
}

const PREVIA = 8;

/** Favoritos fora do Top 5: trilho no celular e uma linha no computador; "Ver os N" abre todos. */
export function Favoritos({ animes, dono = false, gerenciar = false, titulo = "Outros favoritos" }: { animes: Anime[]; dono?: boolean; /** O dono pode gerenciar a lista (sistema de listas aberto). */ gerenciar?: boolean; titulo?: string }) {
  const [todos, setTodos] = useState(false);
  if (!animes.length) return null;
  return (
    <section aria-labelledby="h-favoritos" className="min-w-0">
      <Cabecalho id="h-favoritos" titulo={titulo}>
        <span className="flex gap-4">
          {dono && gerenciar && <Link to="/animes/favoritos" className={`${LINK_SECAO} max-sm:hidden`}>Gerenciar</Link>}
          {animes.length > PREVIA && <button type="button" onClick={() => setTodos((v) => !v)} aria-expanded={todos} className={LINK_SECAO}>{todos ? "Ver menos" : `Ver os ${animes.length}`} {!todos && seta}</button>}
        </span>
      </Cabecalho>
      <ul className={todos ? "grid grid-cols-4 gap-2.5 lg:grid-cols-8 lg:gap-3.5" : "-mx-4 flex snap-x scroll-pl-4 gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:grid lg:grid-cols-8 lg:gap-3.5 lg:overflow-visible [&::-webkit-scrollbar]:hidden"}>
        {(todos ? animes : animes.slice(0, PREVIA)).map((a) => (
          <li key={a.id} className={todos ? "" : "w-23 shrink-0 snap-start lg:w-auto"}><Capa a={a} className="aspect-2/3 rounded-xl lg:rounded-2xl" /></li>
        ))}
      </ul>
    </section>
  );
}

/** Até 6: as fixadas pelo dono primeiro e, se faltar, as mais raras. */
export function FigurinhasDestaque({ itens, aoVerAlbuns, estreita = false }: { itens: PerfilPublico["vitrine"]; aoVerAlbuns: () => void; /** Ao lado do quarto: 3 por linha também no computador. */ estreita?: boolean }) {
  const luz = useLuzDaLista<HTMLUListElement>(itens.map((f) => f.id).join());
  if (!itens.length) return null;
  return (
    <section aria-labelledby="h-destaque" className="min-w-0">
      <Cabecalho longo id="h-destaque" titulo="Figurinhas em destaque">
        <button type="button" onClick={aoVerAlbuns} className={`${LINK_SECAO} min-w-8 justify-end`}><span className="max-[359px]:sr-only">Ver álbuns</span> {seta}</button>
      </Cabecalho>
      <ul ref={luz} className={`grid grid-cols-3 gap-2.5 max-[359px]:gap-2 lg:gap-4 ${estreita ? "" : "lg:grid-cols-6"}`}>
        {itens.map((f) => {
          const r = (f.raridade in RARITY_STYLE ? f.raridade : "comum") as Rarity;
          const face = <span className="inclina inclina--lista block"><Carta raridade={r} nome={f.nome} anime={f.albumNome} src={f.thumb} foil="lista" /></span>;
          return (
            <li key={f.id} data-foil={r === "comum" ? undefined : ""} title={`${f.nome}, ${RARITY_LABEL[r].toLowerCase()}`}>
              {f.albumSlug ? <Link to={`/figurinhas/${f.albumSlug}`} className="block">{face}</Link> : face}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Texto longo do perfil e os dados que a pessoa mostrou. */
export function SobreMim({ html, local, desde, aniversario, genero }: { html: string | null; local: string | null; desde: string; aniversario?: string | null; genero?: string | null }) {
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${desde.replace(" ", "T")}Z`));
  const dados: [LucideIcon, string][] = [...(aniversario ? [[Cake, aniversario] as [LucideIcon, string]] : []), ...(local ? [[MapPin, local] as [LucideIcon, string]] : []), ...(genero ? [[UserRound, genero] as [LucideIcon, string]] : []), [CalendarDays, `Aqui desde ${mes}`]];
  return (
    <section aria-labelledby="h-sobre" className="min-w-0">
      <Cabecalho id="h-sobre" titulo="Sobre mim"><span className="min-h-11" aria-hidden /></Cabecalho>
      {/* HTML montado no servidor a partir do Markdown e limpo por sanitizeUserHtml. */}
      {html && <div className="prose-ap prose-perfil mb-4.5 text-pretty [overflow-wrap:anywhere] [&_img]:max-h-[420px] [&_img]:rounded-2xl" dangerouslySetInnerHTML={{ __html: html }} />}
      <ul className="grid gap-[11px] text-ink-soft">
        {dados.map(([Icone, texto]) => <li key={texto} className="flex items-center gap-[11px]"><Icone className="size-[18px] shrink-0" aria-hidden /> <span className="min-w-0 [overflow-wrap:anywhere]">{texto}</span></li>)}
      </ul>
    </section>
  );
}

/** Cartão de quem está começando: ao lado do quarto (alto) ou sozinho na linha. */
function Comeco({ titulo, texto, figura, alto, children }: { titulo: string; texto: string; figura: ReactNode; alto: boolean; children?: ReactNode }) {
  return (
    <section className={`${CARTAO} flex items-center gap-4.5 !rounded-3xl px-5 py-5.5 max-[359px]:gap-3.5 max-[359px]:px-4 lg:px-11 lg:py-8.5 ${alto ? "lg:flex-col lg:justify-center lg:gap-6.5 lg:text-center" : "lg:gap-8"}`}>
      {figura}
      <div className={`min-w-0 ${alto ? "lg:grid lg:justify-items-center" : ""}`}>
        <h2 className="font-display text-[1.3rem] leading-tight font-bold text-balance lg:text-[1.75rem]">{titulo}</h2>
        <p className="mt-1.5 max-w-[38ch] text-pretty text-ink-soft">{texto}</p>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </section>
  );
}

export function PrimeiroPacote({ alto = false }: { alto?: boolean }) {
  return (
    <Comeco alto={alto} titulo="Abra seu primeiro pacote" texto={`São ${PACOTES.gratis.quantas} figurinhas grátis. As mais raras aparecem aqui no seu perfil.`}
      figura={<span className="shrink-0 -rotate-6"><span className="block lg:hidden"><MiniPacote tipo="gratis" largura={78} /></span><span className="hidden lg:block"><MiniPacote tipo="gratis" largura={alto ? 150 : 104} /></span></span>}>
      <Link to="/figurinhas" className={BOTAO}><PackageOpen className="size-[18px] max-[359px]:hidden" aria-hidden /> Abrir pacote grátis</Link>
    </Comeco>
  );
}

export const ConviteTop5 = () => (
  <Comeco alto titulo="Quais são os seus 5 favoritos?" texto="Escolha os animes que mais têm a sua cara. O primeiro aparece em grande no perfil." figura={<span className="grid shrink-0 -rotate-6 place-items-center font-display text-[4.5rem] leading-none font-extrabold text-link lg:text-[8rem]" aria-hidden>5</span>}>
    <Link to="/configuracoes#top-animes" className={BOTAO}>Montar o Top 5</Link>
  </Comeco>
);

export const AcabouDeChegar = ({ nome, boneco }: { nome: string; boneco: string | null }) => (
  <Comeco alto titulo={`${nome} acabou de chegar`} texto="Mande um oi pelo boneco ou siga para ver quando o Top 5 e as figurinhas aparecerem." figura={boneco && <img src={boneco} alt="" className="hidden h-[230px] w-auto object-contain lg:block" />} />
);

export function BlogRecente({ posts, total, username, dono = false, resumo = false, verTudo }: { posts: BlogCardData[]; total: number; username: string; dono?: boolean; resumo?: boolean; verTudo?: () => void }) {
  const lista = resumo ? posts.slice(0, 3) : posts;
  if (resumo && !lista.length) return null;
  return (
    <section aria-labelledby="h-blog" className="min-w-0">
      <Cabecalho id="h-blog" titulo="Blog" to={!resumo && total > posts.length ? `/blog/u/${username}` : undefined} link={`Todos os ${total} posts`}>
        {resumo && verTudo && <button type="button" onClick={verTudo} className={LINK_SECAO}>Ver tudo {seta}</button>}
      </Cabecalho>
      {lista.length === 0 ? (
        <>
          <p className="text-ink-soft">Nenhum post publicado.</p>
          {dono && <Link to="/blog/editor" className={`${BOTAO} mt-4`}>Escrever o primeiro post</Link>}
        </>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
          {lista.map((b) => (
            <li key={b.id} className="flex gap-3">
              {b.coverUrl ? <img src={b.coverUrl} alt="" loading="lazy" className="aspect-video w-28 shrink-0 rounded-xl object-cover" /> : <span className="aspect-video w-28 shrink-0 rounded-xl bg-sunken" aria-hidden />}
              <div className="min-w-0">
                <Link to={b.url} className="line-clamp-2 font-semibold hover:underline">{b.title}</Link>
                <p className="text-sm text-ink-soft">{dataCurta(b.publishedAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Sem Top 5 montado: os favoritos em grade, ao lado do quarto. */
export function FavoritosEmGrade({ animes }: { animes: Anime[] }) {
  return (
    <section aria-labelledby="h-fav-grade" className="min-w-0">
      <Cabecalho id="h-fav-grade" titulo="Animes favoritos" />
      <ul className="grid grid-cols-4 gap-2.5 lg:gap-3">
        {animes.slice(0, 8).map((a) => <li key={a.id}><Capa a={a} className="aspect-2/3 rounded-[14px] lg:rounded-[18px]" /></li>)}
      </ul>
    </section>
  );
}
