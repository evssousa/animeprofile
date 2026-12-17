// Página inicial, na divisão de seções do site atual (docs/design.md). As seções que dependem de dados
// ainda não migrados (ranking do mês, Otaku TV, quiz, blog, comentários e feed) entram quando cada área for construída.
import { useSistemas } from "~/components/layout/UserMenu";
import { AdSlot } from "~/components/ads/AdSlot";
import { Link } from "react-router";
import { Award, Flame, MessagesSquare, Play, Sofa, Sparkles, Trophy } from "lucide-react";
import type { Route } from "./+types/home";
import { BOTAO_MARCA, BOTAO_PUBLI, Eyebrow, Selo } from "~/components/base";
import { AiringPoster, AnimePoster } from "~/components/anime";
import { PostCard, PostOverlay, PostRow, SectionHead, SeloPublicidade } from "~/components/posts";
import { destaquesPagos } from "~/server/content/destaques-pagos.server";
import { SEASON_PT, brDay } from "~/lib/anime";
import { readingLabel } from "~/lib/format";
import { seo } from "~/lib/seo";
import { SITE } from "~/lib/site";
import { isCardImage, isWideImage } from "~/lib/images";
import type { SistemaId } from "~/lib/sistemas";
import { ytThumb } from "~/components/otaku-tv";
import { QuizCard } from "~/components/quiz";
import { BlogTile } from "~/components/blog";
import { MobileRow, MobileRowItem } from "~/components/MobileRow";
import { airingBetween, seasonAnimes } from "~/server/anime/anime.server";
import { latestTvVideos } from "~/server/tv/tv.server";
import { listQuizzes } from "~/server/quiz/quiz.server";
import { sistemasPublicos } from "~/server/sistemas/sistemas.server";
import { latestBlogWithCover } from "~/server/blog/blog.server";
import { podioDoMes, type PodioItem } from "~/server/economia/podio.server";
import { collectionTeaser } from "~/server/stickers/stickers.server";
import { latestPosts, mostRead, trendingTags, type PostCard as Card } from "~/server/content/posts.server";
import { PAGINA } from "~/lib/layout";

export async function loader() {
  // Capa grande: as 4 matérias mais recentes com imagem de resolução boa (>= 1280 px). Se faltar, completa com
  // as outras, que aparecem desfocadas no fundo.
  const recent = (await latestPosts({}, 30)).filter((p) => p.image);
  const featured = [...recent.filter(isWideImage), ...recent.filter((p) => !isWideImage(p))].slice(0, 3);
  const exclude = featured.map((p) => p.id);
  const dayStart = new Date(`${brDay(new Date())}T00:00:00-03:00`);
  // Sistemas desligados não aparecem na home e nem consultam o banco (docs/plano-sistemas-interruptores.md). Igual para todos.
  const abertos = await sistemasPublicos();
  const tem = (id: SistemaId) => abertos.includes(id);
  const [news, articles, topArticles, topAll, tags, airing, season, tv, quizzes, blog, teaser, podio, pagos] = await Promise.all([
    latestPosts({ type: "news", excludeIds: exclude }, 8),
    // Artigos sem tirar os da capa: um artigo novo vai para a capa grande e, se fosse tirado daqui, sumiria da seção Artigos.
    latestPosts({ type: "article" }, 5),
    mostRead(5, "article"),
    mostRead(4),
    trendingTags(14),
    airingBetween(dayStart, new Date(dayStart.getTime() + 86400_000), 8),
    seasonAnimes(8),
    tem("otaku-tv") ? latestTvVideos(5) : Promise.resolve([] as Awaited<ReturnType<typeof latestTvVideos>>),
    tem("quiz") ? listQuizzes({ order: "novos", limit: 4 }) : Promise.resolve([] as Awaited<ReturnType<typeof listQuizzes>>),
    tem("blog") ? latestBlogWithCover(6) : Promise.resolve([] as Awaited<ReturnType<typeof latestBlogWithCover>>),
    tem("figurinhas") ? collectionTeaser() : Promise.resolve(null),
    podioDoMes(),
    destaquesPagos(),
  ]);
  // Destaques pagos (marcados como publicidade): o do dia vira o cartão grande; o card entra nas notícias ou nos artigos.
  const { principal, home: card } = pagos;
  if (principal) featured.splice(0, 0, principal);
  featured.length = Math.min(featured.length, 3);
  if (card?.type === "news") news.splice(2, 0, card);
  if (news.length > 8) news.length = 8;
  // O 1º artigo é o cartão grande da seção: o pago entra na 2ª posição de "Mais artigos", nunca no grande.
  if (card?.type === "article") articles.splice(2, 0, card);
  if (articles.length > 5) articles.length = 5;
  return { featured, news, articles, topArticles, topAll, tags, airing, season, tv, quizzes, blog, teaser, podio, quizAberto: tem("quiz") };
}

export function meta() {
  return seo({
    title: SITE.homeTitle,
    description: "Notícias de anime, artigos, coleção de figurinhas, quizzes e comunidade otaku em português.",
    path: "/",
  });
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { featured, news, articles, topArticles, topAll, tags, airing, season, tv, quizzes, blog, teaser, podio, quizAberto } = loaderData;
  const cadastroAberto = useSistemas()("cadastro").visivel;
  const [leadArticle, ...moreArticles] = articles;
  return (
    <>
      <div className={`${PAGINA} flex flex-col gap-8 sm:gap-12`}>
        {featured.length > 0 && <HeroGrid posts={featured} />}
        {(airing.length > 0 || podio.length === 3) && (
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">
            {podio.length === 3 && <Podio itens={podio} />}
            {airing.length > 0 && (
              <section aria-labelledby="no-ar" className={`flex flex-col gap-6 ${podio.length === 3 ? "" : "lg:col-span-2"}`}>
                <SectionHead id="no-ar" label="Ao vivo" title="Animes no ar hoje" more={{ to: "/animes/calendario", text: "Calendário da semana" }} />
                <MobileRow label="Animes no ar hoje" className={podio.length === 3 ? "sm:grid-cols-4" : "sm:grid-cols-4 lg:grid-cols-8"}>
                  {airing.slice(0, podio.length === 3 ? 4 : 8).map((it) => (
                    <MobileRowItem key={`${it.anime.id}-${it.episode}`} poster>
                      <AiringPoster item={it} />
                    </MobileRowItem>
                  ))}
                </MobileRow>
              </section>
            )}
          </div>
        )}

        {season.items.length > 0 && (
          <section aria-labelledby="temporada" className="flex flex-col gap-6">
            <SectionHead
              id="temporada"
              label="Temporada atual"
              title={`Animes de ${SEASON_PT[season.season]} ${season.year}`}
              more={{ to: "/animes#temporada", text: "Ver temporada" }}
            />
            <MobileRow label="Animes da temporada" className="sm:grid-cols-4 lg:grid-cols-8">
              {season.items.map((a) => (
                <MobileRowItem key={a.id} poster>
                  <AnimePoster anime={a} />
                </MobileRowItem>
              ))}
            </MobileRow>
          </section>
        )}

        {leadArticle && (
          <section aria-labelledby="artigos" className="flex flex-col gap-6">
            <SectionHead id="artigos" label="Artigos" title="Guias, listas e indicações para o verdadeiro otaku" more={{ to: "/artigos", text: "Todos os artigos" }} />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <PostOverlay post={leadArticle} className="min-h-[320px] sm:min-h-[420px]" titleClass="text-[1.5rem] sm:text-[1.9rem]" />
              {topArticles.length > 0 && (
                <aside className="rounded-2xl border border-line bg-surface p-5 shadow-card">
                  <h3 className="font-display text-lg font-bold">Mais lidos do mês</h3>
                  <ol className="mt-4 flex flex-col gap-4">
                    {topArticles.map((p, i) => (
                      <li key={p.id} className="flex gap-3">
                        <span className="w-6 shrink-0 font-display text-[1.4rem] leading-none font-bold text-brand/30">{i + 1}</span>
                        <Link to={p.url} className="line-clamp-2 text-[0.9rem] leading-snug font-semibold hover:underline">
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ol>
                </aside>
              )}
            </div>
            {moreArticles.length > 0 && (
              <MobileRow label="Mais artigos" className="sm:grid-cols-2 lg:grid-cols-4">
                {moreArticles.slice(0, 4).map((p) => (
                  <MobileRowItem key={p.id}>
                    <PostCard post={p} />
                  </MobileRowItem>
                ))}
              </MobileRow>
            )}
          </section>
        )}

        {news.length > 0 && (
          <section aria-labelledby="noticias" className="flex flex-col gap-6">
            <SectionHead id="noticias" label="Notícias" title="O que está acontecendo agora" more={{ to: "/noticias?tipo=noticias", text: "Todas as notícias" }} />
            <MobileRow label="Últimas notícias" className="sm:grid-cols-2 lg:grid-cols-4">
              {news.map((p) => (
                <MobileRowItem key={p.id}>
                  <PostCard post={p} />
                </MobileRowItem>
              ))}
            </MobileRow>
          </section>
        )}

        <AdSlot slot="list" />

        {tv.length > 0 && <OtakuTvPanel videos={tv} />}

        {quizzes.length > 0 && (
          <section aria-labelledby="quiz" className="flex flex-col gap-6">
            <SectionHead id="quiz" label="Quiz" title="Descubra qual personagem você seria" more={{ to: "/quiz", text: "Todos os quizzes" }} />
            <MobileRow label="Quizzes" className="sm:grid-cols-2 lg:grid-cols-4">
              {quizzes.map((q) => (
                <MobileRowItem key={q.id}>
                  <QuizCard quiz={q} />
                </MobileRowItem>
              ))}
            </MobileRow>
          </section>
        )}

        {teaser && <Collection teaser={teaser} />}

        {blog.length > 0 && (
          <section aria-labelledby="blog" className="flex flex-col gap-6">
            <SectionHead id="blog" label="Blog da comunidade" title="Posts pessoais dos otakus" more={{ to: "/blog", text: "Ver tudo" }} />
            <MobileRow label="Posts do blog" className="sm:grid-cols-2 lg:grid-cols-3">
              {blog.map((p) => (
                <MobileRowItem key={p.id}>
                  <BlogTile post={p} />
                </MobileRowItem>
              ))}
            </MobileRow>
          </section>
        )}

        <AdSlot slot="multiplex" />

        <section aria-labelledby="diferencial" className="hidden flex-col gap-6 sm:flex">
          <div className="text-center">
            <div className="flex justify-center">
              <Eyebrow>O diferencial</Eyebrow>
            </div>
            <h2 id="diferencial" className="mt-1 font-display text-2xl font-bold md:text-3xl">
              Muito mais que <span className="text-gradient-brand">notícias</span>
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-6">
                <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-brand dark:text-glow">
                  <Icon className="size-[22px]" aria-hidden />
                </span>
                <h3 className="mt-3 font-display text-base font-bold sm:mt-4 sm:text-lg">{title}</h3>
                <p className="mt-2 hidden text-[0.92rem] leading-relaxed text-ink-soft sm:block">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {(tags.length > 0 || topAll.length > 0) && (
          <div className="grid gap-10 lg:grid-cols-12">
            {tags.length > 0 && (
              <section aria-labelledby="em-alta" className="flex flex-col gap-5 lg:col-span-5">
                <SectionHead id="em-alta" label="Em alta" title="Os assuntos que a comunidade ama" />
                <ul className="flex flex-wrap gap-2.5">
                  {tags.map((t) => (
                    <li key={t.slug}>
                      <Link to={`/tag/${t.slug}`} className="inline-block rounded-full border border-line bg-surface px-4 py-2.5 text-[0.9rem] font-semibold text-ink-soft hover:text-ink">
                        #{t.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {topAll.length > 0 && (
              <section aria-labelledby="mais-lidos" className="flex flex-col gap-5 lg:col-span-7">
                <SectionHead id="mais-lidos" label="Mais lidos" title="Os mais lidos do mês" />
                <ol className="grid gap-4 sm:grid-cols-2">
                  {topAll.map((p, i) => (
                    <li key={p.id}>
                      <PostRow post={p} index={i + 1} />
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        )}

        <section className="relative hidden flex-col items-center gap-4 overflow-hidden rounded-3xl bg-gradient-brand px-6 py-12 text-center text-white shadow-glow sm:flex md:p-12 logado:hidden!">
          <span aria-hidden className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(circle,#fff_1px,transparent_1px)] [background-size:22px_22px]" />
          <p className="relative text-[11px] font-bold tracking-[0.22em] text-white/80 uppercase">Faça parte da comunidade</p>
          <h2 className="relative max-w-[24ch] font-display text-3xl leading-tight font-bold md:text-4xl">Notícias, artigos e uma comunidade otaku gamificada esperando por você</h2>
          <p className="relative max-w-[56ch] text-white/85">
            {cadastroAberto ? "Crie sua conta grátis: AP Coins todo dia, figurinhas, missões e o seu Quarto Otaku." : "Entre na sua conta para juntar AP Coins e figurinhas, ou jogue um quiz e conheça os álbuns."}
          </p>
          <div className="relative mt-2 flex flex-wrap justify-center gap-3">
            {cadastroAberto && (
              <Link to="/cadastro" className="inline-flex min-h-11 items-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#a8362d]">
                Criar conta grátis
              </Link>
            )}
            <Link to="/login" className={`inline-flex min-h-11 items-center rounded-full px-6 py-3 text-sm font-semibold ${cadastroAberto ? "bg-white/15 hover:bg-white/25" : "bg-white text-[#a8362d]"}`}>
              Entrar
            </Link>
            {!cadastroAberto && quizAberto && (
              <Link to="/quiz" className="inline-flex min-h-11 items-center rounded-full bg-white/15 px-6 py-3 text-sm font-semibold hover:bg-white/25">
                Jogar um quiz
              </Link>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

const FEATURES = [
  { icon: Sparkles, title: "Figurinhas colecionáveis", text: "Abra pacotes, troque repetidas e complete os álbuns de cada temporada." },
  { icon: Award, title: "Ranking e missões", text: "Ganhe XP lendo, jogando quizzes e completando missões diárias." },
  { icon: MessagesSquare, title: "Comunidade de verdade", text: "Feed, blog, mensagens e comentários com quem gosta do mesmo que você." },
  { icon: Sofa, title: "Quarto otaku", text: "Monte seu quarto, cuide do seu pet e mostre sua coleção no perfil." },
];

/** Destaque: um cartão grande e dois menores (a regra de escolha fica no loader). A imagem do grande é o LCP da página. */
function HeroGrid({ posts }: { posts: Card[] }) {
  const [grande, ...lado] = posts;
  const pago = grande.patrocinador;
  // O título de um anúncio nunca é o h1 da home.
  const Titulo = pago ? "h2" : "h1";
  return (
    <>
    {pago && <h1 className="sr-only">{SITE.homeTitle}</h1>}
    <section aria-label="Destaques" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <article className="group relative h-[360px] overflow-hidden rounded-3xl border border-line shadow-card sm:h-[460px] lg:col-span-2">
        <img src={grande.image!} alt="" fetchPriority="high" decoding="async" className={`absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${isCardImage(grande) ? "" : "scale-110 blur-2xl"}`} />
        <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/70 to-transparent" aria-hidden />
        {pago && (
          <span className="absolute top-4 left-4 sm:top-6 sm:left-6">
            <SeloPublicidade tamanho="md" />
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 sm:p-8">
          {pago ? <p className="text-xs text-ink-soft">Conteúdo pago por {pago}</p> : <Eyebrow icone={Flame}>Destaque do dia</Eyebrow>}
          <Titulo className={`font-display text-2xl leading-tight font-bold text-balance sm:text-3xl md:text-4xl ${pago ? "line-clamp-3" : ""}`}>
            <Link to={grande.url} className="after:absolute after:inset-0">
              {grande.title}
            </Link>
          </Titulo>
          {grande.excerpt && <p className="line-clamp-2 max-w-2xl text-sm text-ink-soft sm:text-base">{grande.excerpt}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
            <span className={`${pago ? BOTAO_PUBLI : `${BOTAO_MARCA} min-h-10 px-5`} pointer-events-none`}>{pago ? "Ler a matéria" : grande.type === "article" ? "Ler artigo" : "Ler matéria"}</span>
            <span>{readingLabel(grande.readingMinutes)}</span>
          </div>
        </div>
      </article>
      {lado.length > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1">
          {lado.map((p) => (
            <article key={p.id} className="group relative flex min-h-[160px] items-end overflow-hidden rounded-3xl border border-line shadow-card sm:min-h-[220px]">
              <img src={p.image!} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/60 to-transparent" aria-hidden />
              <div className="relative flex flex-col items-start gap-2 p-4 sm:p-5">
                {p.category && <Selo>{p.category.name}</Selo>}
                <h2 className="line-clamp-3 font-display text-base leading-snug font-bold sm:text-lg">
                  <Link to={p.url} className="after:absolute after:inset-0">
                    {p.title}
                  </Link>
                </h2>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
    </>
  );
}

/** Top 3 do mês por XP (2º, 1º, 3º). Só aparece com 3 contas liberadas. */
function Podio({ itens }: { itens: PodioItem[] }) {
  const ordem = [itens[1], itens[0], itens[2]];
  return (
    <section aria-labelledby="top3" className="flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <SectionHead id="top3" label="Ranking" title="Top 3 do mês" more={{ to: "/ranking", text: "Ver ranking" }} />
      <ol className="mt-6 grid flex-1 grid-cols-3 items-end gap-3">
        {ordem.map((it) => (
          <li key={it.username} className={`flex flex-col items-center gap-2 text-center ${it.posicao === 1 ? "" : "pb-2"}`}>
            {it.posicao === 1 && <Trophy className="size-6 text-coin" aria-hidden />}
            <Link to={`/u/${it.username}`} className="flex flex-col items-center gap-2">
              {it.avatar ? (
                <img src={it.avatar} alt="" loading="lazy" className={`rounded-full object-cover ring-2 ${it.posicao === 1 ? "size-20 ring-coin" : "size-14 ring-line"}`} />
              ) : (
                <span className={`grid place-items-center rounded-full bg-gradient-brand font-bold ${it.posicao === 1 ? "size-20 text-2xl" : "size-14 text-lg"}`} aria-hidden>
                  {it.nome.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="max-w-full truncate text-sm font-semibold">{it.nome}</span>
            </Link>
            <span className="text-xs text-ink-soft tabular-nums">
              {it.posicao}º · {it.xp.toLocaleString("pt-BR")} XP
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Painel escuro da coleção de figurinhas (o álbum de verdade chega com as contas). */
function Collection({ teaser }: { teaser: Awaited<ReturnType<typeof collectionTeaser>> }) {
  return (
    <section
      aria-labelledby="colecao"
      className="relative flex flex-wrap items-center gap-10 overflow-hidden rounded-3xl border border-line bg-surface bg-[radial-gradient(520px_340px_at_78%_50%,rgba(201,74,64,.22),transparent_70%)] p-6 shadow-card sm:p-10"
    >
      <div className="flex w-full max-w-[520px] min-w-0 flex-col gap-3.5 md:w-auto md:flex-[1_1_340px]">
        <Eyebrow icone={Sparkles}>Coleção</Eyebrow>
        <h2 id="colecao" className="font-display text-3xl leading-tight font-bold md:text-4xl">
          Colete figurinhas <span className="text-gradient-brand">raras</span> dos seus animes favoritos
        </h2>
        <p className="leading-relaxed text-ink-soft">Abra pacotes de 1 ou de 10, troque repetidas com a comunidade e ganhe XP a cada pacote aberto.</p>
        {teaser.stickers > 0 && (
          <p className="text-sm font-semibold">
            {teaser.stickers.toLocaleString("pt-BR")} figurinhas em {teaser.albums} {teaser.albums === 1 ? "álbum" : "álbuns"}
          </p>
        )}
        <ul className="flex flex-wrap gap-2 text-[0.75rem] font-bold">
          <li className="rounded-full bg-sunken px-2.5 py-1.5 text-ink-soft">Comum</li>
          <li className="rounded-full bg-[rgba(99,230,190,.16)] px-2.5 py-1.5 text-[#63e6be]">Rara</li>
          <li className="rounded-full bg-[rgba(177,151,252,.18)] px-2.5 py-1.5 text-[#c8b6ff]">Épica</li>
          <li className="rounded-full bg-[rgba(242,193,78,.18)] px-2.5 py-1.5 text-[#f2c14e]">Lendária</li>
        </ul>
        <Link to="/figurinhas" className={`${BOTAO_MARCA} mt-2 self-start`}>
          Conhecer as figurinhas
        </Link>
        {teaser.featured && (
          <Link to={`/figurinhas/${teaser.featured.slug}`} className="self-start text-sm font-semibold text-link hover:underline">
            Álbum da semana: {teaser.featured.name}
          </Link>
        )}
      </div>
      <div className="relative mx-auto h-[300px] w-[300px] max-w-full shrink-0 origin-top scale-[.92] sm:scale-100" aria-hidden>
        <div className="absolute top-4 left-6 flex h-[260px] w-[170px] -rotate-6 flex-col items-center justify-center gap-3 overflow-hidden rounded-[18px] bg-[linear-gradient(160deg,#f25b4e,#9e1f18_60%,#5c0e0a)] shadow-[0_30px_60px_rgba(0,0,0,.6),inset_0_0_0_2px_rgba(255,255,255,.18)]">
          <span className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0)_30%,rgba(255,255,255,.35)_45%,rgba(255,255,255,0)_60%)]" />
          <span className="absolute inset-x-0 top-0 h-5 bg-[repeating-linear-gradient(90deg,rgba(0,0,0,.25)_0_6px,rgba(0,0,0,0)_6px_12px)]" />
          <img src={teaser.featured?.image ?? "/logo-192.png"} alt="" className={teaser.featured?.image ? "h-24 w-[72px] rounded-xl object-cover" : "size-16 rounded-2xl"} />
          <span className="text-center text-[1.05rem] leading-tight font-extrabold">
            Pacote
            <br />
            da temporada
          </span>
        </div>
        <div className="absolute top-0 right-2 h-[170px] w-[124px] rotate-6 overflow-hidden rounded-[14px] border-[5px] border-[#f2c14e] bg-[conic-gradient(from_210deg,#ff0080,#ffd600,#00ffaa,#008cff,#be00ff,#ff0080)] opacity-90 shadow-[0_20px_40px_rgba(0,0,0,.55),0_0_30px_rgba(242,193,78,.45)]">
          {teaser.legendary && <img src={teaser.legendary} alt="" className="size-full object-cover" />}
          <span className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0)_30%,rgba(255,255,255,.3)_45%,rgba(255,255,255,0)_60%)]" />
        </div>
        <div className="absolute right-10 bottom-0 h-[150px] w-[110px] -rotate-3 overflow-hidden rounded-[14px] border-[5px] border-[#b197fc] bg-[linear-gradient(160deg,#3b2a6b,#141414)] shadow-[0_20px_40px_rgba(0,0,0,.55),0_0_26px_rgba(177,151,252,.35)]">
          {teaser.epic && <img src={teaser.epic} alt="" className="size-full object-cover" />}
        </div>
      </div>
    </section>
  );
}

/** Painel escuro da Otaku TV: um vídeo grande e os próximos em lista. */
function OtakuTvPanel({ videos }: { videos: Awaited<ReturnType<typeof latestTvVideos>> }) {
  const [main, ...rest] = videos;
  const href = (id: string) => `/otaku-tv?v=${id}`;
  return (
    <section aria-labelledby="otaku-tv" className="flex flex-col gap-6 rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow icone={Play}>Otaku TV</Eyebrow>
          <h2 id="otaku-tv" className="mt-1 font-display text-2xl leading-tight font-bold md:text-3xl">
            Trailers e vídeos fresquinhos
          </h2>
        </div>
        <Link to="/otaku-tv" className="text-sm font-semibold whitespace-nowrap text-link hover:underline">
          Abrir a Otaku TV
        </Link>
      </div>
      <div className="grid gap-5 lg:grid-cols-12">
        <article className="group relative overflow-hidden rounded-2xl border border-line bg-night text-white lg:col-span-7">
          <img src={ytThumb(main.id)} alt="" loading="lazy" className="aspect-video w-full object-cover opacity-90" />
          <span className="absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,.8),rgba(0,0,0,0)_55%)]" aria-hidden />
          <span className="absolute top-[45%] left-1/2 grid size-[68px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-night transition-transform group-hover:scale-105">
            <Play className="ml-1 size-7 fill-current" aria-hidden />
          </span>
          <h3 className="absolute inset-x-5 bottom-4 text-[1.1rem] leading-snug font-bold sm:text-[1.25rem]">
            <Link to={href(main.id)} state={{ play: true }} className="line-clamp-2 after:absolute after:inset-0">
              {main.title}
            </Link>
          </h3>
        </article>
        <ul className="flex flex-col gap-3 lg:col-span-5">
          {rest.map((v) => (
            <li key={v.id} className="group relative flex items-center gap-3.5 rounded-xl border border-line bg-sunken p-2 hover:border-brand/40">
              <img src={ytThumb(v.id)} alt="" loading="lazy" className="aspect-video w-[130px] shrink-0 rounded-lg object-cover" />
              <h3 className="text-[0.9rem] leading-snug font-semibold">
                <Link to={href(v.id)} state={{ play: true }} className="line-clamp-3 after:absolute after:inset-0">
                  {v.title}
                </Link>
              </h3>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
