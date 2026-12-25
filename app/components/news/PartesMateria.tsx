// Partes da página da matéria: botões de compartilhar e salvar, índice do celular, capa e o cartão do anime.
import { useRef, useState } from "react";
import { Link } from "react-router";
import { Check, ChevronRight, Link2, List, MessageCircle, Share2 } from "lucide-react";
import { BotaoSalvar } from "~/components/BotaoSalvar";
import { CapaGrande } from "~/components/CapaGrande";
import { CARTAO } from "~/components/base";
import { airTime, brDayLabel, FORMAT_PT, STATUS_PT, STREAMERS, type StreamerKey } from "~/lib/anime";

const REDONDO = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-sunken transition-colors hover:text-link";

/** Compartilhar e salvar, em ícones. No celular, Compartilhar abre a folha do aparelho; onde ela não existe, um menu com as redes. */
export function AcoesMateria({ postId, url, title }: { postId: string; url: string; title: string }) {
  const [copiado, setCopiado] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);
  const enc = encodeURIComponent;
  const zap = `https://wa.me/?text=${enc(`${title} ${url}`)}`;
  const copiar = () =>
    navigator.clipboard?.writeText(url).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  const item = "flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-semibold hover:bg-sunken";
  return (
    <div className="flex shrink-0 gap-2">
      <a href={zap} target="_blank" rel="noreferrer" aria-label="Enviar pelo WhatsApp" title="Enviar pelo WhatsApp" className={`${REDONDO} max-sm:hidden`}>
        <MessageCircle className="size-5" aria-hidden />
      </a>
      <button type="button" onClick={copiar} aria-label={copiado ? "Link copiado" : "Copiar link"} title="Copiar link" className={`${REDONDO} max-sm:hidden`}>
        {copiado ? <Check className="size-5 text-link" aria-hidden /> : <Link2 className="size-5" aria-hidden />}
      </button>
      <details ref={menu} className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget && (e.currentTarget.open = false)}>
        <summary
          aria-label="Compartilhar"
          title="Compartilhar"
          className={`${REDONDO} list-none [&::-webkit-details-marker]:hidden`}
          onClick={(e) => {
            if (!navigator.share || !matchMedia("(pointer: coarse)").matches) return;
            e.preventDefault();
            navigator.share({ title, url }).catch(() => {});
          }}
        >
          <Share2 className="size-5" aria-hidden />
        </summary>
        <div className="absolute right-0 z-20 mt-2 w-48 rounded-2xl border border-line bg-surface p-2 shadow-card" onClick={() => setTimeout(() => menu.current && (menu.current.open = false), 900)}>
          <a className={item} href={zap} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          <a className={item} href={`https://x.com/intent/post?text=${enc(title)}&url=${enc(url)}`} target="_blank" rel="noreferrer">
            X
          </a>
          <a className={item} href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noreferrer">
            Facebook
          </a>
          <button type="button" className={item} onClick={copiar}>
            {copiado ? "Link copiado" : "Copiar link"}
          </button>
        </div>
      </details>
      <BotaoSalvar postId={postId} />
    </div>
  );
}

/** "Nesta matéria" recolhido, antes do texto (no computador o índice fica na lateral). */
export function IndiceCelular({ itens }: { itens: { id: string; text: string }[] }) {
  if (itens.length < 2) return null;
  return (
    <details className="group rounded-2xl bg-sunken px-4 lg:hidden">
      <summary className="flex min-h-12.5 cursor-pointer list-none items-center gap-2.5 font-semibold [&::-webkit-details-marker]:hidden">
        <List className="size-5" aria-hidden /> Nesta matéria <ChevronRight className="ml-auto size-5 transition-transform group-open:rotate-90" aria-hidden />
      </summary>
      <ol className="pb-2.5">
        {itens.map((t) => (
          <li key={t.id}>
            <a href={`#${t.id}`} className="block py-2.5 text-[15px] leading-snug text-ink-soft hover:text-ink">
              {t.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}

const PEQUENA = 480;

/** Capa nítida, fora do título. A pequena demais aparece no tamanho dela, sobre o próprio desfoque. `className` traz posição e margens. */
export function FotoDaCapa({ src, largura, legenda, className = "" }: { src: string; largura: number | null; legenda: string | null; className?: string }) {
  const pequena = largura !== null && largura < PEQUENA;
  return (
    <figure className={className}>
      <div className="relative aspect-video overflow-hidden bg-night sm:rounded-3xl">
        {pequena && <img src={src} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-2xl" />}
        <CapaGrande src={src} className={`absolute inset-0 size-full ${pequena ? "object-contain" : "object-cover object-[50%_25%]"}`} />
      </div>
      {legenda && <figcaption className="mt-2 px-4 text-sm text-ink-soft sm:px-0">{legenda}</figcaption>}
    </figure>
  );
}

export type AnimeDaMateria = { id: number; url: string; title: string; cover: string | null; format: string | null; episodes: number | null; status: string | null; studio: string | null; streamers: StreamerKey[]; proximo: { ep: number; em: string } | null };

/** O anime da matéria, uma vez só, depois do texto: ficha curta, onde assistir e outras matérias dele. */
export function CartaoAnime({ anime: a, mais }: { anime: AnimeDaMateria | null; mais: { url: string; title: string }[] }) {
  if (!a && !mais.length) return null;
  const dados = a ? [a.format && (FORMAT_PT[a.format] ?? a.format), a.episodes && `${a.episodes} ${a.episodes === 1 ? "episódio" : "episódios"}`, a.studio].filter(Boolean).join(", ") : "";
  return (
    <section aria-labelledby="anime-da-materia" className={`${CARTAO} overflow-hidden rounded-3xl`}>
      {a ? (
        <div className="flex gap-4 p-4 sm:p-5">
          {a.cover && <img src={a.cover} alt="" loading="lazy" decoding="async" className="aspect-[2/3] w-23 shrink-0 self-start rounded-xl object-cover" />}
          <div className="min-w-0">
            <p className="text-[0.8rem] font-bold text-link">O anime desta matéria</p>
            <h2 id="anime-da-materia" className="mt-0.5 font-display text-xl leading-tight font-bold text-balance">
              <Link to={a.url} className="hover:underline">
                {a.title}
              </Link>
            </h2>
            {dados && <p className="mt-1 text-[0.8rem] text-ink-soft">{dados}</p>}
            {a.proximo ? (
              <p className="mt-1 text-[0.8rem] font-semibold">
                Ep. {a.proximo.ep}: {brDayLabel(a.proximo.em)}, {airTime(a.proximo.em)}
              </p>
            ) : (
              a.status && <p className="mt-1 text-[0.8rem] text-ink-soft">{STATUS_PT[a.status] ?? a.status}</p>
            )}
            {a.streamers.length > 0 && (
              <ul aria-label="Onde assistir" className="mt-2.5 flex flex-wrap gap-1.5">
                {a.streamers.map((s) => (
                  <li key={s} className="rounded-lg px-2.5 py-1 text-[0.8rem] font-bold" style={{ backgroundColor: STREAMERS[s].color, color: STREAMERS[s].texto }}>
                    {STREAMERS[s].label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        <h2 id="anime-da-materia" className="px-4 pt-4 pb-3 font-display text-xl font-bold sm:px-5">
          Mais sobre este anime
        </h2>
      )}
      {mais.length > 0 && (
        <ul className="px-4 sm:px-5">
          {mais.map((m) => (
            <li key={m.url} className="border-t border-line">
              <Link to={m.url} className="block py-3 text-[15px] leading-snug font-semibold hover:underline">
                {m.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {a && (
        <Link to={a.url} className="flex min-h-12.5 items-center justify-between gap-3 border-t border-line px-4 text-[15px] font-bold text-link hover:bg-sunken sm:px-5">
          Ficha completa, personagens e trailer <ChevronRight className="size-5 shrink-0" aria-hidden />
        </Link>
      )}
    </section>
  );
}
