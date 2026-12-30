// Uma publicação do Feed: na lista e na página dela. O que a pessoa mostra (fotos, figurinha, quarto, anime) sai pronto do servidor.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Ban, Check, ChevronRight, EyeOff, Flag, Heart, MessageCircle, MoreHorizontal, Pencil, Share2, Trash2, X } from "lucide-react";
import { CartaNaLuz } from "~/components/CartaNaLuz";
import { CARTAO } from "~/components/base";
import { DialogoReportar } from "~/components/comentarios/DialogoReportar";
import { Avatar } from "~/components/sidebar";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { publicacaoUrl, REGRAS_FEED, tituloDaPublicacao, type Foto, type Peca, type Publicacao as P } from "~/lib/feed";
import { mini } from "~/lib/images";
import { quandoFoi } from "~/lib/notificacoes";
import { RARITY_LABEL } from "~/lib/stickers";
import type { AcoesPublicacao } from "./usar-feed";

export const BOTAO_CLARO = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold transition-colors hover:text-link";
const ACAO = "inline-flex min-h-11 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold text-ink-soft transition-colors hover:text-ink sm:px-3";

export function AutorFeed({ a, criadoEm, editado, agora, children }: { a: P["autor"]; criadoEm: string; editado: boolean; agora: number; children?: ReactNode }) {
  const foto = a.visual?.moldura ? <AvatarMoldura src={a.avatar} nome={a.nome} tamanho={44} moldura={a.visual.moldura} /> : <Avatar src={a.avatar} name={a.nome} size="size-11" />;
  const nome = <NomeVisual nome={a.nome} visual={a.visual} tamanhoEmblema={16} />;
  return (
    <header className="flex items-center gap-3">
      {a.link ? <Link to={a.link} aria-label={`Perfil de ${a.nome}`} className="shrink-0">{foto}</Link> : <span className="shrink-0">{foto}</span>}
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate font-bold">{a.link ? <Link to={a.link} className="hover:underline">{nome}</Link> : nome}</span>
          {a.nivel !== null && <span className="shrink-0 rounded-md bg-sunken px-1.5 py-0.5 text-[11px] font-bold text-ink-soft">Nv. {a.nivel}</span>}
        </p>
        <p className="truncate text-[0.84rem] text-ink-soft">
          @{a.username}, <time dateTime={criadoEm}>{quandoFoi(criadoEm, agora)}</time>
          {editado && ", editada"}
        </p>
      </div>
      {children}
    </header>
  );
}

/** Fotos: uma inteira, ou uma grade. Tocar abre a foto grande por cima da página. */
function Fotos({ fotos, de }: { fotos: Foto[]; de: string }) {
  const janela = useRef<HTMLDialogElement>(null);
  const [aberta, setAberta] = useState<Foto | null>(null);
  const uma = fotos.length === 1;
  return (
    <>
      <div className={`grid gap-1.5 overflow-hidden rounded-2xl ${uma ? "grid-cols-1" : "grid-cols-2"}`}>
        {fotos.map((f, i) => (
          <button key={f.url} type="button" aria-label={`Ver a foto ${i + 1} de ${de}`} onClick={() => (setAberta(f), janela.current?.showModal())} className={`relative block bg-sunken ${fotos.length === 3 && i === 0 ? "col-span-2" : ""}`}>
            <img src={mini(f.url, 960)} alt={`Foto ${i + 1} publicada por ${de}`} loading="lazy" width={f.largura} height={f.altura} className="size-full object-cover" style={{ aspectRatio: uma ? Math.min(2, Math.max(0.8, f.largura / f.altura)) : fotos.length === 3 && i === 0 ? 2 : 1 }} />
          </button>
        ))}
      </div>
      <dialog ref={janela} aria-label={`Foto de ${de}`} onClick={() => janela.current?.close()} className="m-auto max-h-dvh max-w-[100vw] bg-transparent p-3 backdrop:bg-black/85">
        {aberta && <img src={aberta.url} alt={`Foto publicada por ${de}`} className="max-h-[92dvh] max-w-full rounded-xl object-contain" />}
        <button type="button" aria-label="Fechar" className="fixed top-3 right-3 grid size-11 place-items-center rounded-full bg-black/70 text-white">
          <X className="size-5" aria-hidden />
        </button>
      </dialog>
    </>
  );
}

function PecaDoSite({ peca: p, de }: { peca: Peca; de: string }) {
  if (p.tipo === "quarto") {
    return (
      <div className="relative grid h-60 place-items-center overflow-hidden rounded-2xl bg-[#f6e9da] sm:h-80 dark:bg-[#2b2027]">
        <img src={p.imagem} alt={`Quarto de ${de}`} loading="lazy" className="size-full object-contain p-2" />
        <Link to={p.url} className={`${BOTAO_CLARO} absolute right-3 bottom-3`}>
          Visitar o quarto <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-5 rounded-2xl bg-[#efe7fb] px-4 py-5 sm:gap-7 sm:px-7 dark:bg-[#201a33]">
      <span className="w-[118px] shrink-0 -rotate-4 sm:w-[150px]">
        <CartaNaLuz raridade={p.raridade} nome={p.nome} src={p.imagem} />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink-soft">{RARITY_LABEL[p.raridade]}</p>
        <p className="mt-0.5 font-display text-lg leading-tight font-bold break-words sm:text-2xl">{p.nome}</p>
        {p.album && <p className="mt-1 text-sm text-ink-soft">Álbum {p.album}</p>}
        {p.url && (
          <Link to={p.url} className={`${BOTAO_CLARO} mt-3`}>
            Ver o álbum <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}

function Mais({ children }: { children: (fechar: () => void) => ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => !raiz.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => (document.removeEventListener("mousedown", fora), document.removeEventListener("keydown", esc));
  }, [aberto]);
  return (
    <div ref={raiz} className="relative shrink-0">
      <button type="button" aria-label="Mais opções" aria-expanded={aberto} onClick={() => setAberto((a) => !a)} className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-sunken">
        <MoreHorizontal className="size-5" aria-hidden />
      </button>
      {aberto && <div className="absolute right-0 z-20 mt-1 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-card">{children(() => setAberto(false))}</div>}
    </div>
  );
}
const LINHA_MENU = "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold hover:bg-sunken disabled:opacity-60";

function Editar({ p, onSalvar, onFechar }: { p: P; onSalvar: (texto: string, spoiler: boolean) => Promise<string | null>; onFechar: () => void }) {
  const [texto, setTexto] = useState(p.texto);
  const [spoiler, setSpoiler] = useState(p.spoiler);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);
  return (
    <form
      className="mt-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setIndo(true);
        const r = await onSalvar(texto, spoiler);
        setIndo(false);
        if (r) setErro(r);
        else onFechar();
      }}
    >
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} maxLength={REGRAS_FEED.max} aria-label="Texto da publicação" autoFocus className="w-full rounded-xl border border-line bg-paper p-3 text-base focus:border-ink-soft focus:outline-none" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className="mr-auto flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} className="size-4 accent-brand" /> Tem spoiler
        </label>
        <button type="button" onClick={onFechar} className={BOTAO_CLARO}>Cancelar</button>
        <button type="submit" disabled={indo} className="min-h-10 rounded-full bg-gradient-brand px-5 text-sm font-semibold disabled:opacity-60">{indo ? "Salvando…" : "Salvar"}</button>
      </div>
      {erro && <p role="alert" className="mt-2 text-sm text-link">{erro}</p>}
    </form>
  );
}

export function Publicacao({ p, agora, acoes, voltar, naPagina = false }: { p: P; agora: number; acoes: AcoesPublicacao; /** Endereço para onde o login devolve. */ voltar: string; /** Na página dela: sem a última resposta (os comentários vêm embaixo). */ naPagina?: boolean }) {
  const { eu } = acoes;
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean } | null>(null);
  const [modo, setModo] = useState<"ver" | "editar" | "apagar" | "bloquear">("ver");
  const [denunciando, setDenunciando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [abrindo, setAbrindo] = useState(false);
  const meu = eu?.meus.find((m) => m.id === p.id);
  const curtiu = Boolean(eu?.curtidas.includes(p.id));
  const url = publicacaoUrl(p.id);
  const rodar = async (r: Promise<string | null>, certo?: string) => {
    const e = await r;
    setAviso(e ? { texto: e, erro: true } : certo ? { texto: certo, erro: false } : null);
    return e;
  };
  async function compartilhar() {
    const endereco = new URL(url, location.href).href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return void navigator.share({ title: tituloDaPublicacao(p), url: endereco }).catch(() => {});
    await navigator.clipboard?.writeText(endereco).then(() => (setCopiado(true), setTimeout(() => setCopiado(false), 2000)), () => setAviso({ texto: "Não deu para copiar o link.", erro: true }));
  }
  const rotuloCurtir = `${p.curtidas || ""} ${p.curtidas === 0 ? "Curtir" : p.curtidas === 1 ? "curtida" : "curtidas"}`.trim();
  const coracao = <Heart className={`size-5 ${curtiu ? "fill-current" : ""}`} aria-hidden />;
  return (
    <article aria-label={`Publicação de ${p.autor.nome}`} className={`${CARTAO} !rounded-3xl px-4 pt-4 pb-1.5 sm:px-5`}>
      <AutorFeed a={p.autor} criadoEm={p.criadoEm} editado={p.editado} agora={agora}>
        {eu && (
          <Mais>
            {(fechar) =>
              meu ? (
                <>
                  {meu.editarAte && Date.parse(meu.editarAte) > Date.now() && !p.fechado && (
                    <button type="button" className={LINHA_MENU} onClick={() => (fechar(), setModo("editar"))}><Pencil className="size-4" aria-hidden /> Editar</button>
                  )}
                  <button type="button" className={`${LINHA_MENU} text-link`} onClick={() => (fechar(), setModo("apagar"))}><Trash2 className="size-4" aria-hidden /> Apagar</button>
                </>
              ) : (
                <>
                  <button type="button" disabled={eu.reportadas.includes(p.id)} className={LINHA_MENU} onClick={() => (fechar(), setDenunciando(true))}>
                    <Flag className="size-4" aria-hidden /> {eu.reportadas.includes(p.id) ? "Denúncia enviada" : "Denunciar"}
                  </button>
                  <button type="button" className={LINHA_MENU} onClick={() => (fechar(), setModo("bloquear"))}><Ban className="size-4 shrink-0" aria-hidden /> <span className="truncate">Bloquear {p.autor.nome}</span></button>
                </>
              )
            }
          </Mais>
        )}
      </AutorFeed>

      {p.pergunta && (
        <div className="mt-3.5 rounded-r-xl border-l-3 border-brand bg-brand-soft px-3.5 py-2.5 text-sm">
          <p className="text-[0.8rem] font-bold text-link">Pergunta do dia</p>
          <p className="mt-0.5">{p.pergunta}</p>
        </div>
      )}

      {modo === "editar" ? (
        <Editar p={p} onFechar={() => setModo("ver")} onSalvar={(t, s) => acoes.editar(p.id, t, s)} />
      ) : p.fechado ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-4 rounded-2xl bg-sunken p-4">
          {p.anime?.capa && <img src={p.anime.capa} alt="" loading="lazy" className="h-[86px] w-[62px] shrink-0 rounded-[10px] object-cover" />}
          <div className="min-w-0 flex-1 basis-40">
            <p className="font-bold">Tem spoiler{p.anime ? ` de ${p.anime.titulo}` : ""}</p>
            <p className="mt-0.5 text-sm text-ink-soft">{p.autor.nome} marcou esta publicação.</p>
          </div>
          <button type="button" disabled={abrindo} onClick={async () => (setAbrindo(true), await rodar(acoes.abrir(p.id)), setAbrindo(false))} className={`${BOTAO_CLARO} max-sm:w-full`}>
            <EyeOff className="size-4" aria-hidden /> {abrindo ? "Abrindo…" : "Mostrar mesmo assim"}
          </button>
        </div>
      ) : (
        <>
          {p.texto && <p className="mt-3 text-base leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{p.texto}</p>}
          {p.fotos.length > 0 && <div className="mt-3.5"><Fotos fotos={p.fotos} de={p.autor.nome} /></div>}
          {p.peca && <div className="mt-3.5"><PecaDoSite peca={p.peca} de={p.autor.nome} /></div>}
          {p.anime && (
            <Link to={`/animes/${p.anime.id}`} className="mt-3.5 flex items-center gap-3 rounded-2xl bg-sunken p-2.5 pr-4 transition-colors hover:text-link">
              {p.anime.capa && <img src={p.anime.capa} alt="" loading="lazy" className="h-16 w-11 shrink-0 rounded-lg object-cover" />}
              <span className="min-w-0 flex-1">
                <span className="block text-[0.8rem] text-ink-soft">Sobre o anime</span>
                <span className="line-clamp-2 font-semibold">{p.anime.titulo}</span>
              </span>
              <ChevronRight className="size-4 shrink-0" aria-hidden />
            </Link>
          )}
        </>
      )}

      <footer className="mt-3.5 flex items-center border-t border-line py-1">
        {!eu ? (
          <Link to={`/login?redirect=${encodeURIComponent(voltar)}`} className={ACAO}>{coracao} {rotuloCurtir}</Link>
        ) : (
          <button type="button" aria-pressed={curtiu} disabled={Boolean(meu)} title={meu ? "A publicação é sua" : undefined} onClick={() => rodar(acoes.curtir(p.id))} className={`${ACAO} disabled:hover:text-ink-soft ${curtiu ? "!text-link" : ""}`}>
            {coracao} {meu && p.curtidas === 0 ? "Curtidas" : rotuloCurtir}
          </button>
        )}
        <Link to={`${url}#comentarios`} className={ACAO}>
          <MessageCircle className="size-5" aria-hidden /> {p.respostas ? `${p.respostas} ${p.respostas === 1 ? "resposta" : "respostas"}` : "Responder"}
        </Link>
        <button type="button" onClick={compartilhar} aria-label={copiado ? "Link copiado" : "Compartilhar"} className={`${ACAO} ml-auto`}>
          {copiado ? <Check className="size-5 text-link" aria-hidden /> : <Share2 className="size-5" aria-hidden />}
          <span className="hidden sm:inline">{copiado ? "Link copiado" : "Compartilhar"}</span>
        </button>
      </footer>

      {(modo === "apagar" || modo === "bloquear") && (
        <div role="alert" className="flex flex-wrap items-center gap-2 border-t border-line py-3">
          <p className="mr-auto min-w-0 text-sm font-semibold">{modo === "apagar" ? "Apagar a publicação e as respostas? Não tem volta." : `Bloquear ${p.autor.nome}? Vocês deixam de se ver no site.`}</p>
          <button type="button" className={BOTAO_CLARO} onClick={() => setModo("ver")}>Cancelar</button>
          <button type="button" className="min-h-10 rounded-full bg-gradient-brand px-4 text-sm font-semibold" onClick={async () => (await rodar(modo === "apagar" ? acoes.apagar(p.id) : acoes.bloquear(p.autor.username!)), setModo("ver"))}>
            {modo === "apagar" ? "Apagar" : "Bloquear"}
          </button>
        </div>
      )}
      {aviso && <p role={aviso.erro ? "alert" : "status"} className={`pb-3 text-sm ${aviso.erro ? "text-link" : "text-ink-soft"}`}>{aviso.texto}</p>}

      {!naPagina && p.ultima && (
        <Link to={`${url}#comentarios`} className="mb-3 flex items-start gap-2.5">
          <Avatar src={p.ultima.avatar} name={p.ultima.nome} size="size-8" />
          <span className="min-w-0 rounded-[4px_16px_16px] bg-sunken px-3.5 py-2 text-[0.92rem] [overflow-wrap:anywhere]"><b>{p.ultima.nome}</b> {p.ultima.texto}</span>
        </Link>
      )}
      {eu && !meu && (
        <DialogoReportar titulo="Denunciar publicação" aberto={denunciando} onFechar={() => setDenunciando(false)} onEnviar={async (m, n) => {
          const e = await acoes.denunciar(p.id, m, n);
          if (!e) setDenunciando(false), setAviso({ texto: "Obrigado. A equipe vai olhar.", erro: false });
          return e;
        }} />
      )}
    </article>
  );
}
