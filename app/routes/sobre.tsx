// Sobre: quem somos, o que há no site, o que prometemos a quem lê e como o site se mantém. Capas, figurinhas e números vêm do banco.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import type { Route } from "./+types/sobre";
import { BOTAO_MARCA, BOTAO_SECUNDARIO, CARTAO } from "~/components/base";
import { Abertura, BotaoCopiar, Titulo } from "~/components/institucional/Pecas";
import { Leque } from "~/components/quiz/Arte";
import { ICONES_REDES } from "~/components/layout/Footer";
import { useSistemas } from "~/components/layout/UserMenu";
import { mini } from "~/lib/images";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { SOCIAL } from "~/lib/nav";
import { seo } from "~/lib/seo";
import { SITE } from "~/lib/site";
import { seasonAnimes } from "~/server/anime/anime.server";
import { latestPosts } from "~/server/content/posts.server";
import { blogMaisLidos } from "~/server/blog/blog.server";
import { hasDatabase, query } from "~/server/db.server";
import { perguntaDoDia } from "~/server/feed/pergunta.server";
import { listQuizzes } from "~/server/quiz/quiz.server";
import { collectionTeaser } from "~/server/stickers/stickers.server";

const contar = async (sql: string) => (hasDatabase() ? Number((await query<{ n: number }>(sql).catch(() => []))[0]?.n ?? 0) : 0);

export async function loader() {
  const [temporada, posts, colecao, quizzes, blog, pergunta, materias, animes] = await Promise.all([
    seasonAnimes(18),
    latestPosts({}, 8),
    collectionTeaser().catch(() => null),
    listQuizzes({ order: "novos", limit: 24 }).catch(() => []),
    blogMaisLidos(3).catch(() => []),
    perguntaDoDia().catch(() => null),
    contar("SELECT COUNT(*) AS n FROM posts WHERE status = 'published' AND published_at <= UTC_TIMESTAMP(3)"),
    contar("SELECT COUNT(*) AS n FROM anime_catalog WHERE is_adult = 0"),
  ]);
  return {
    capas: temporada.items.flatMap((a) => (a.cover ? [a.cover] : [])),
    noticia: posts.find((p) => p.image)?.image ?? null,
    cartas: (colecao?.vitrine ?? []).map((c) => c.image).slice(-3),
    quiz: quizzes.find((q) => q.kind === "personalidade" && q.arte.rostos.length > 2)?.arte ?? null,
    pergunta: pergunta?.texto ?? null,
    escritos: blog.map((p) => p.title),
    numeros: { materias, animes, figurinhas: colecao?.stickers ?? 0 },
  };
}

export const meta = () =>
  seo({
    title: "Sobre o Anime Profile",
    description: "O Anime Profile é um portal brasileiro de notícias, artigos e comunidade sobre animes, mangás e cultura otaku. Conheça quem somos e como trabalhamos.",
    path: "/sobre",
  });

const nf = new Intl.NumberFormat("pt-BR");
const LINK = "inline-flex min-h-11 items-center gap-0.5 font-semibold text-link hover:underline";

/** Os bonecos do Quarto Otaku na frente de uma parede com as capas da temporada. Escura nos dois temas. */
function Parede({ capas }: { capas: string[] }) {
  return (
    <div aria-hidden className="relative h-72 overflow-clip rounded-3xl bg-[#1a0d0e] sm:h-96 lg:h-105">
      <div className="absolute -inset-x-12 -top-24 grid -rotate-6 grid-cols-5 gap-2.5 sm:gap-3.5">
        {(capas.length ? Array.from({ length: 15 }, (_, i) => capas[i % capas.length]) : []).map((c, i) => (
          <img key={i} src={c} alt="" decoding="async" className={`aspect-[2/3] w-full rounded-xl object-cover ${i % 2 ? "translate-y-6" : ""}`} />
        ))}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(rgb(26_13_14/.15)_20%,rgb(26_13_14/.7)_62%,#1a0d0e_92%)]" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-1 px-3 sm:gap-3">
        {["lia", "beto", "ana", "caio", "duda"].map((n, i) => (
          <img key={n} src={`/mundo/exemplo/b-${n}.webp`} alt="" decoding="async" className={`-mb-4 w-auto min-w-0 object-contain object-bottom drop-shadow-[0_10px_18px_rgb(0_0_0/.5)] ${i === 2 ? "h-46 sm:h-64" : i % 2 ? "h-40 sm:h-56" : "h-34 sm:h-48"}`} />
        ))}
      </div>
    </div>
  );
}

/** Papéis empilhados com o título de posts do Blog. */
const Escritos = ({ posts }: { posts: string[] }) => (
  <div aria-hidden className="absolute inset-x-6 top-2 sm:inset-x-8">
    {posts.map((p, i) => (
      <p key={p} className={`relative truncate rounded-xl bg-surface px-4 py-3.5 font-display text-sm font-bold shadow-[0_6px_16px_rgb(0_0_0/.18)] ${["-rotate-2", "-mt-1 rotate-1", "-mt-1 -rotate-1"][i]}`}>
        {p}
      </p>
    ))}
  </div>
);

/** A pergunta do dia do Feed, com os bonecos do Quarto Otaku embaixo. */
const Conversa = ({ pergunta }: { pergunta: string }) => (
  <div aria-hidden className="absolute inset-x-6 inset-y-0 sm:inset-x-8">
    <p className="relative z-1 mt-2 line-clamp-3 rounded-2xl rounded-bl-md bg-surface px-4 py-3 font-display text-sm font-bold shadow-[0_6px_16px_rgb(0_0_0/.18)]">{pergunta}</p>
    <div className="absolute inset-x-0 -bottom-10 flex justify-center gap-2">
      {["duda", "beto", "lia"].map((n) => (
        <img key={n} src={`/mundo/exemplo/b-${n}.webp`} alt="" loading="lazy" decoding="async" className="h-28 w-auto object-contain" />
      ))}
    </div>
  </div>
);

const Lugar = ({ to, titulo, texto, cor, children }: { to: string; titulo: string; texto: string; cor: string; children: ReactNode }) => (
  <article className={`relative flex flex-col overflow-clip rounded-3xl ${cor}`}>
    <div className="p-5 pb-4 sm:p-6 sm:pb-4">
      <h3 className="font-display text-xl font-bold">
        <Link to={to} className="inline-flex items-center gap-0.5 after:absolute after:inset-0 hover:underline">
          {titulo} <ChevronRight className="size-5" aria-hidden />
        </Link>
      </h3>
      <p className="mt-1 text-[15px] leading-relaxed text-pretty text-ink-soft">{texto}</p>
    </div>
    <div aria-hidden className="relative mt-auto h-44 overflow-clip">{children}</div>
  </article>
);

const leque = ["-rotate-8 -translate-x-[82%]", "z-1 -translate-x-1/2", "rotate-8 -translate-x-[18%]"];

const COMBINADOS: { titulo: string; texto: string }[] = [
  { titulo: "Toda notícia tem fonte", texto: "Comunicado oficial, entrevista, conta verificada ou veículo conhecido, com o crédito na matéria." },
  { titulo: "Rumor é chamado de rumor", texto: "Quando publicamos um, avisamos que ainda não foi confirmado e de onde ele veio." },
  { titulo: "Erro é corrigido às claras", texto: "A correção vai para uma nota no fim do texto, dizendo o que mudou." },
  { titulo: "Publicidade vem marcada", texto: "Quem paga aparece com o selo Publicidade e não compra nota, ranking nem lugar em lista." },
  { titulo: "IA ajuda, a responsabilidade é nossa", texto: "Usamos inteligência artificial na apuração e na escrita de parte das matérias. Pauta, tom e correções são decisão de gente." },
];

export default function Sobre({ loaderData }: Route.ComponentProps) {
  const { capas, noticia, cartas, quiz, pergunta, escritos, numeros: n } = loaderData;
  const sis = useSistemas();
  const anuncie = sis("anuncie").visivel;
  const lugares = 2 + (["blog", "feed", "figurinhas", "quiz", "quarto"] as const).filter((x) => sis(x).visivel).length;
  // 7 cartões: 3 em cima e 4 embaixo; 6: 3 e 3; 5: 2 e 3; menos que isso, uma linha só
  const grade = lugares === 7 ? "xl:grid-cols-12 xl:*:col-span-3 xl:[&>:nth-child(-n+3)]:col-span-4" : lugares === 6 ? "xl:grid-cols-3" : lugares === 5 ? "xl:grid-cols-6 xl:*:col-span-2 xl:[&>:nth-child(-n+2)]:col-span-3" : "xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none";
  const numeros = [
    { v: n.materias, r: "matérias publicadas" },
    { v: n.animes, r: "animes no catálogo" },
    { v: sis("figurinhas").visivel ? n.figurinhas : 0, r: "figurinhas para colecionar" },
  ].filter((x) => x.v > 0);
  return (
    <>
      <Abertura
        label="Sobre o Anime Profile"
        title="Um lugar para quem"
        destaque="vive anime"
        intro="Somos um portal brasileiro e independente. Aqui você lê as notícias de anime e mangá em português, acompanha a temporada e tem um canto só seu para colecionar e encontrar outros fãs."
        acoes={
          <>
            {sis("cadastro").visivel && (
              <Link to="/cadastro" className={`${BOTAO_MARCA} logado:hidden`}>
                Criar conta grátis
              </Link>
            )}
            <a href="#como-trabalhamos" className={LINK}>
              Como trabalhamos
            </a>
          </>
        }
      >
        <Parede capas={capas} />
      </Abertura>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-14 sm:gap-20`}>
        {numeros.length > 0 && (
          <dl className="-mt-2 grid grid-cols-1 divide-y divide-line border-y border-line sm:-mt-6 sm:auto-cols-fr sm:grid-flow-col sm:divide-x sm:divide-y-0">
            {numeros.map((x) => (
              <div key={x.r} className="flex flex-row-reverse items-baseline justify-end gap-2.5 py-3.5 sm:flex-col-reverse sm:items-center sm:gap-0.5 sm:py-6">
                <dt className="text-[15px] text-ink-soft sm:text-base">{x.r}</dt>
                <dd className="font-display text-3xl font-bold tabular-nums sm:text-5xl">{nf.format(x.v)}</dd>
              </div>
            ))}
          </dl>
        )}

        <section aria-labelledby="o-que-tem">
          <Titulo id="o-que-tem" texto="Ler é livre. A conta, também gratuita, serve para guardar o que é seu.">
            O que tem por aqui
          </Titulo>
          <div className={`mt-5 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4 sm:max-xl:[&>:last-child:nth-child(odd)]:col-span-2 ${grade}`}>
            <Lugar to="/noticias" titulo="Notícias e artigos" texto="Estreias, trailers, mangá e guias para saber por onde começar." cor="bg-[#fbe4e0] dark:bg-[#2e1a1a]">
              {noticia && <img src={mini(noticia, 640)} alt="" loading="lazy" decoding="async" className="absolute inset-x-5 top-0 h-full w-[calc(100%-2.5rem)] rounded-t-2xl object-cover sm:inset-x-6 sm:w-[calc(100%-3rem)]" />}
            </Lugar>
            <Lugar to="/animes" titulo="Animes" texto="A temporada, o calendário de episódios e onde assistir a cada um." cor="bg-[#dfe9f8] dark:bg-[#1a2333]">
              {capas.slice(0, 3).map((c, i) => (
                <img key={c} src={c} alt="" loading="lazy" decoding="async" className={`absolute top-2 left-1/2 aspect-[2/3] w-28 rounded-xl object-cover shadow-[0_8px_20px_rgb(0_0_0/.35)] ${leque[i]}`} />
              ))}
            </Lugar>
            {sis("blog").visivel && (
              <Lugar to="/blog" titulo="Blog da comunidade" texto="Opiniões, listas e teorias de quem usa o site. Você também pode publicar." cor="bg-[#dcefe4] dark:bg-[#182a22]">
                <Escritos posts={escritos} />
              </Lugar>
            )}
            {sis("feed").visivel && (
              <Lugar to="/feed" titulo="Feed" texto="Uma pergunta por dia e a conversa sobre o que todo mundo está vendo." cor="bg-[#fbe0ea] dark:bg-[#2f1a24]">
                {pergunta && <Conversa pergunta={pergunta} />}
              </Lugar>
            )}
            {sis("figurinhas").visivel && (
              <Lugar to="/figurinhas" titulo="Figurinhas" texto="Um pacote grátis por dia e álbuns para completar aos poucos." cor="bg-[#f9ecd0] dark:bg-[#2c2414]">
                {cartas.map((c, i) => (
                  <img key={c} src={c} alt="" loading="lazy" decoding="async" className={`absolute top-2 left-1/2 aspect-[3/4] w-30 rounded-xl object-cover shadow-[0_8px_20px_rgb(0_0_0/.35)] ${leque[cartas.length === 1 ? 1 : i]}`} />
                ))}
              </Lugar>
            )}
            {sis("quiz").visivel && (
              <Lugar to="/quiz" titulo="Quiz" texto="Descubra que personagem você seria e teste o que sabe." cor="bg-[#e6e3f7] dark:bg-[#211f38]">
                {quiz && (
                  <div className="absolute inset-0 flex justify-center pt-3">
                    <Leque rostos={quiz.rostos} className="h-38" />
                  </div>
                )}
              </Lugar>
            )}
            {sis("quarto").visivel && (
              <Lugar to="/quarto" titulo="Quarto Otaku" texto="Um quarto em 3D para decorar do seu jeito e receber visitas." cor="bg-[#f4e6d8] dark:bg-[#2b2027]">
                <img src="/mundo/exemplo/q-ana.webp" alt="" loading="lazy" decoding="async" className="absolute bottom-0 left-1/2 h-full max-w-none -translate-x-1/2 object-contain object-bottom" />
              </Lugar>
            )}
          </div>
        </section>

        <section id="como-trabalhamos" aria-labelledby="como-trabalhamos-t" className="grid scroll-mt-24 grid-cols-1 gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Titulo id="como-trabalhamos-t" texto="O que você pode cobrar da gente em qualquer matéria.">
              O nosso combinado com quem lê
            </Titulo>
            <Link to="/legal/padroes-editoriais" className={`${LINK} mt-2`}>
              Ler os padrões editoriais <ChevronRight className="size-4.5" aria-hidden />
            </Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {COMBINADOS.map((c) => (
              <li key={c.titulo} className="py-4.5 sm:py-5">
                <h3 className="font-display text-lg font-bold sm:text-xl">{c.titulo}</h3>
                <p className="mt-1 max-w-2xl leading-relaxed text-pretty text-ink-soft">{c.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="como-se-mantem" className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
          <div className="flex flex-col items-start rounded-3xl bg-gradient-brand p-6 sm:p-8">
            <h2 id="como-se-mantem" className="font-display text-2xl leading-tight font-bold text-balance sm:text-3xl">
              Usar o site não custa nada
            </h2>
            <p className="mt-2 max-w-[50ch] leading-relaxed text-pretty">
              {anuncie ? "O que paga a conta são os anúncios do Google e as matérias patrocinadas, sempre com aviso." : "O que paga a conta são os anúncios do Google e parcerias, sempre com aviso."} As moedas do site não valem dinheiro.
            </p>
            {anuncie && (
              <Link to="/anuncie" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-white px-6 text-sm font-semibold text-[#7d1f1b] transition hover:bg-[#ffe9e2]">
                Anunciar no site
              </Link>
            )}
          </div>
          <div className={`${CARTAO} flex flex-col items-start rounded-3xl! p-6 sm:p-8`}>
            <h2 className="font-display text-2xl leading-tight font-bold sm:text-3xl">Fale com a gente</h2>
            <p className="mt-2 leading-relaxed text-pretty text-ink-soft">
              Achou um erro, tem uma ideia ou precisa de ajuda? Escreva para <strong className="font-semibold break-words text-ink">{SITE.email}</strong>.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link to="/contato" className={BOTAO_SECUNDARIO}>
                Ver contatos
              </Link>
              <BotaoCopiar texto={SITE.email} rotulo="Copiar e-mail" className={BOTAO_SECUNDARIO} />
            </div>
            <ul className="mt-auto flex flex-wrap gap-x-5 pt-5">
              {SOCIAL.map((s) => {
                const Icone = ICONES_REDES[s.label];
                return (
                  <li key={s.href}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-link">
                      {Icone && <Icone className="size-4" aria-hidden />} {s.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
