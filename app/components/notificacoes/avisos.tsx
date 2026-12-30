// Peças dos avisos (janela do sino e /notificacoes): a imagem de quem ou do que o aviso trata, o texto, o prêmio e o que dá para resolver ali.
import { Link } from "react-router";
import { Award, Bell, BookImage, CalendarDays, Clapperboard, Coins, Flame, Gift, Handshake, Heart, HeartHandshake, MessageCircle, Newspaper, PartyPopper, Sofa, Star, Target, Trophy, Tv, UserPlus, type LucideIcon } from "lucide-react";
import { nf } from "~/components/economia/checkin/util";
import { Moeda } from "~/components/recompensas/Bau";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { useRelacao } from "~/components/social/use-relacao";
import { partes, quandoFoi, separarPremio, textoDoGrupo, type Aviso, type Grupo } from "~/lib/notificacoes";

const VERDE = "#23925a", ROXO = "#7a4be0", AZUL = "#2f6fd6", ROSA = "#d1457f", LARANJA = "#d86a14", VERMELHO = "#c2352b", CINZA = "#6b5f60";
const VISUAIS: [string, LucideIcon, string][] = [
  ["comentario_", MessageCircle, AZUL], ["post_comment", MessageCircle, AZUL], ["blog_comment", MessageCircle, AZUL],
  ["feed_curtida", Heart, VERMELHO], ["feed_parabens", PartyPopper, LARANJA], ["feed_", MessageCircle, AZUL],
  ["seguiu:", UserPlus, ROXO], ["follow", UserPlus, ROXO], ["amigos:", HeartHandshake, ROSA], ["community_welcome", Handshake, ROSA],
  ["quarto_risco", Flame, LARANJA], ["quarto_laco", HeartHandshake, ROSA], ["quarto_marco", Flame, LARANJA], ["quarto_", Sofa, ROXO], ["room_", Sofa, ROXO],
  ["anime_release", Tv, ROSA], ["anime_new_video", Clapperboard, ROSA], ["otaku_tv", Clapperboard, ROSA], ["article_", Newspaper, AZUL],
  ["level_reward", Star, VERDE], ["checkin", Flame, LARANJA], ["streak_", Flame, LARANJA], ["album_", BookImage, LARANJA], ["missao_", Target, ROXO], ["conquista", Award, ROXO],
  ["presente", Gift, VERMELHO], ["welcome_chest", Gift, VERMELHO], ["ranking_", Trophy, LARANJA], ["referral_", Coins, VERDE], ["clan_", Coins, VERDE], ["onboarding", CalendarDays, VERDE],
];
const visualDe = (tipo: string) => VISUAIS.find(([p]) => tipo.startsWith(p)) ?? ["", Bell, CINZA] as const;

const inicial = (nome: string) => nome.trim().charAt(0).toUpperCase() || "?";
function Foto({ ator, className }: { ator: NonNullable<Aviso["ator"]>; className: string }) {
  return ator.retrato ? (
    <img src={ator.retrato} alt="" loading="lazy" className={`rounded-full bg-sunken object-cover ${className}`} />
  ) : (
    <span className={`grid place-items-center rounded-full bg-brand font-bold text-brand-ink ${className}`}>{inicial(ator.nome)}</span>
  );
}

/** O desenho à esquerda: a pessoa (ou duas), a capa ou, sem imagem, o ícone do assunto. */
function Rosto({ avisos, anel }: { avisos: Aviso[]; anel: string }) {
  const a = avisos[0];
  const [, Icone, cor] = visualDe(a.tipo);
  const atores = [...new Map(avisos.filter((x) => x.ator).map((x) => [x.ator!.username, x.ator!])).values()];
  if (atores.length > 1) {
    return (
      <span aria-hidden className="relative size-13 shrink-0 self-start">
        <Foto ator={atores[0]} className="absolute top-0 left-0 size-[38px]" />
        <Foto ator={atores[1]} className={`absolute -right-0.5 -bottom-px size-[38px] ring-3 ${anel}`} />
      </span>
    );
  }
  const moldura = a.tipo.startsWith("presente:moldura:") && a.imagem;
  // A matéria aparece à direita, não no lugar da pessoa.
  const capa = !atores.length && a.imagem && (avisos.length === 1 || !a.anime) ? a.imagem : null;
  if (!atores.length && !capa) {
    return (
      <span aria-hidden className="missao-fig size-13 shrink-0 place-items-center self-start rounded-[17px]" style={{ "--cor": cor } as React.CSSProperties}>
        <Icone className="size-6" />
      </span>
    );
  }
  return (
    <span aria-hidden className="relative size-13 shrink-0 self-start">
      {atores[0] ? <Foto ator={atores[0]} className="size-13" /> : <img src={capa!} alt="" loading="lazy" className={moldura ? "size-13 object-contain" : "size-13 rounded-[14px] bg-sunken object-cover"} />}
      <span className={`absolute -right-1.5 -bottom-1 grid size-[25px] place-items-center rounded-full text-white ring-3 ${anel}`} style={{ background: cor }}>
        <Icone className="size-[13px]" strokeWidth={2.6} />
      </span>
    </span>
  );
}

const PILULA = "relative z-10 inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap";

function SeguirDeVolta({ ator }: { ator: NonNullable<Aviso["ator"]> }) {
  const v = useRelacao(ator.username, ator.relacao);
  return (
    <span className="relative z-10">
      <BotaoSeguir v={v} username={ator.username} nome={ator.nome} linha />
    </span>
  );
}

/** O que dá para resolver sem sair da lista. */
function Acao({ a }: { a: Aviso }) {
  if (/^(seguiu:|follow$)/.test(a.tipo) && a.ator?.relacao === "te_segue") return <SeguirDeVolta ator={a.ator} />;
  if (a.tipo.startsWith("quarto_interacao:") && a.link) return <Link to={a.link} className={`${PILULA} bg-gradient-brand`}>Retribuir</Link>;
  if (a.tipo.startsWith("presente") && a.link) return <Link to={a.link} className={`${PILULA} bg-sunken hover:text-link`}>Ver na Loja</Link>;
  return null;
}

/** Um aviso (ou vários juntos). Tocar marca como lido e abre o endereço; os botões e as capas têm o próprio destino. `curto`: na janela do sino. */
export function ItemAviso({ g, agora, onAbrir, curto = false }: { g: Grupo; agora: number; onAbrir: (g: Grupo) => void; curto?: boolean }) {
  const a = g.avisos[0];
  const junto = g.avisos.length > 1;
  const premio = separarPremio(junto ? textoDoGrupo(g.avisos) : a.mensagem);
  // Com a resposta escrita logo abaixo, o título da matéria sobra.
  const texto = (a.fala ? premio.texto.replace(/ em “.*”$/s, "") : premio.texto).replace(/(começou a te seguir)\. Siga de volta.*$/, "$1");
  const novo = !g.lida;
  const anel = novo || curto ? "ring-surface" : "ring-paper";
  const link = junto && a.anime ? null : a.link;
  const materia = a.ator && a.imagem && !a.anime ? a.imagem : null;
  const acao = curto ? null : <Acao a={a} />;
  const alvo = `absolute inset-0 rounded-[inherit]`;
  const rotulo = `${novo ? "Novo: " : ""}${texto}`;
  return (
    <li className={`relative grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-x-3 transition-colors min-[360px]:gap-x-3.5 ${curto ? "rounded-[18px] p-2.5 hover:bg-sunken" : `rounded-[22px] px-3 py-3 min-[360px]:px-3.5 lg:gap-x-4.5 lg:px-4.5 lg:py-3.5 ${novo ? "bg-surface shadow-card" : "hover:bg-sunken"}`}`}>
      {link ? <Link to={link} onClick={() => onAbrir(g)} aria-label={rotulo} className={alvo} /> : novo && <button type="button" onClick={() => onAbrir(g)} aria-label={`${rotulo}. Marcar como lido`} className={alvo} />}
      <Rosto avisos={g.avisos} anel={anel} />
      <div className={`min-w-0 text-[0.95rem] leading-snug ${curto ? "" : "lg:text-base"} ${a.fala && materia && !curto ? "max-lg:col-span-2" : ""}`}>
        <p className={`text-pretty wrap-anywhere ${novo ? "" : "text-ink-soft"} ${curto ? "line-clamp-3" : ""}`}>
          {partes(texto, a.ator?.nome).map((p, i) => (p.forte ? <b key={i} className={`text-ink ${novo ? "font-bold" : "font-semibold"}`}>{p.t}</b> : p.t))}
        </p>
        {a.fala && <p className={curto ? "truncate text-sm text-ink-soft" : "my-1.5 w-fit max-w-full rounded-[4px_16px_16px_16px] bg-sunken px-3.5 py-2 text-sm wrap-anywhere"}>{a.fala}</p>}
        {premio.extra && <p className="text-sm text-ink-soft">{premio.extra}</p>}
        {a.progresso != null && !curto && !junto && (
          <span aria-hidden className="mt-2 mb-1 block h-[9px] max-w-60 overflow-hidden rounded-full bg-sunken">
            <span className="block h-full rounded-full bg-[linear-gradient(90deg,#ff8f2e,#ffcf5c)]" style={{ width: `${a.progresso}%` }} />
          </span>
        )}
        <time dateTime={a.quando} className="mt-0.5 block text-[0.8rem] text-ink-soft">
          {novo && <span aria-hidden className="mr-1.5 inline-block size-2 rounded-full bg-brand align-[1px]" />}
          {quandoFoi(a.quando, agora)}
        </time>
      </div>
      {premio.ap != null ? (
        <span className="flex items-center gap-1.5 font-display text-[1.05rem] font-bold whitespace-nowrap text-coin">
          <Moeda /> +{nf.format(premio.ap)}<span className="sr-only"> AP</span>
        </span>
      ) : curto && junto && a.anime ? (
        <span aria-hidden className="flex">
          {g.avisos.slice(0, 3).map((x) => x.imagem && <img key={x.id} src={x.imagem} alt="" loading="lazy" className="h-[46px] w-8 rounded-[7px] object-cover ring-2 ring-surface not-first:-ml-3.5" />)}
        </span>
      ) : materia ? (
        <img src={materia} alt="" loading="lazy" className={`h-13 w-[74px] rounded-xl object-cover max-[359px]:w-14 ${a.fala && !curto ? "max-lg:hidden" : ""}`} />
      ) : (
        acao && <div className="empty:hidden max-[359px]:col-start-2 max-[359px]:mt-1.5">{acao}</div>
      )}
      {junto && a.anime && !curto && (
        <ul className="relative z-10 col-span-3 -mx-3 mt-2.5 flex gap-2.5 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] min-[360px]:-mx-3.5 min-[360px]:px-3.5 lg:-mx-4.5 lg:px-4.5 [&::-webkit-scrollbar]:hidden">
          {g.avisos.map((x) => (
            <li key={x.id} className="w-[98px] shrink-0 lg:w-28">
              <Link to={x.link ?? "/animes"} onClick={() => onAbrir({ ...g, ids: [x.id], avisos: [x], lida: x.lida })} className="group block">
                <span className="relative block aspect-2/3 overflow-hidden rounded-[14px] bg-sunken">
                  {x.imagem && <img src={x.imagem} alt="" loading="lazy" className="size-full object-cover" />}
                  <span className="absolute bottom-1.5 left-1.5 rounded-lg bg-[#0a0606d6] px-2 py-0.5 text-xs font-bold text-white">Ep. {x.anime?.episodio}</span>
                </span>
                <span className="mt-1.5 block truncate text-[0.8rem] font-semibold group-hover:text-link">{x.anime?.titulo}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export async function marcarNoServidor(corpo: { ids?: string[]; todas?: boolean }): Promise<number | null> {
  try {
    const r = await fetch("/api/eu/notificacoes", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    return r.ok ? ((await r.json()) as { naoLidas: number }).naoLidas : null;
  } catch {
    return null;
  }
}
