// A caixa de publicar: texto, spoiler e uma coisa para mostrar (fotos, figurinha ou o quarto), mais o anime de que se fala.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Clapperboard, EyeOff, Image as Imagem, Search, Sofa, Sparkles, X, type LucideIcon } from "lucide-react";
import { BOTAO_MARCA, CARTAO, Esqueleto } from "~/components/base";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { Avatar } from "~/components/sidebar";
import { REGRAS_FEED } from "~/lib/feed";
import { RARITY_LABEL } from "~/lib/stickers";
import type { MotivoNegado } from "~/server/comentarios/escrita.server";
import type { EuNoFeed, MinhaFigurinha } from "~/server/feed/feed.server";

const MOTIVO: Record<MotivoNegado, { texto: string; to?: string; botao?: string }> = {
  sem_arroba: { texto: "Escolha seu @ para participar do Feed.", to: "/configuracoes", botao: "Editar perfil" },
  termos: { texto: "Aceite os termos para participar do Feed.", to: "/aceite", botao: "Ver os termos" },
  email: { texto: "Confirme seu e-mail para participar do Feed.", to: "/esqueci-senha", botao: "Confirmar e-mail" },
  exclusao: { texto: "Sua conta está com exclusão marcada." },
  suspenso: { texto: "Sua conta não pode publicar agora." },
};
/** O que falta na conta para escrever, com o caminho para resolver. */
export function FaltaNaConta({ motivo, claro = false, textos }: { motivo: MotivoNegado; claro?: boolean; textos?: Partial<Record<MotivoNegado, string>> }) {
  const m = { ...MOTIVO[motivo], ...(textos?.[motivo] ? { texto: textos[motivo] } : {}) };
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold ${claro ? "text-white" : ""}`}>
      {m.texto}
      {m.to && <Link to={m.to} className={`inline-flex min-h-11 items-center underline ${claro ? "" : "text-link"}`}>{m.botao}</Link>}
    </p>
  );
}

/** Diminui a foto no aparelho antes de enviar (celular manda arquivos enormes). Se não der, vai a original. */
async function encolher(f: File): Promise<Blob> {
  try {
    const img = await createImageBitmap(f, { imageOrientation: "from-image" });
    const k = Math.min(1, 1920 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    return (await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.88))) ?? f;
  } catch {
    return f;
  }
}

type AnimeEscolhido = { id: number; titulo: string; capa: string | null };

export function Janela({ titulo, onFechar, fixa = false, children }: { titulo: string; onFechar: () => void; /** Tocar fora não fecha (janela em que se arrasta algo). */ fixa?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => void (ref.current && !ref.current.open && ref.current.showModal()), []);
  return (
    <dialog ref={ref} onClose={onFechar} aria-label={titulo} onClick={(e) => !fixa && e.target === ref.current && ref.current.close()} className="m-auto max-h-[85dvh] w-[min(38rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border border-line bg-surface text-ink backdrop:bg-black/60">
      <div className="flex max-h-[85dvh] flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{titulo}</h2>
          <button type="button" aria-label="Fechar" onClick={() => ref.current?.close()} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-sunken"><X className="size-5" aria-hidden /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function EscolherAnime({ onEscolher, onFechar }: { onEscolher: (a: AnimeEscolhido) => void; onFechar: () => void }) {
  const [q, setQ] = useState("");
  const [lista, setLista] = useState<(AnimeEscolhido & { info: string })[] | null>(null);
  useEffect(() => {
    const termo = q.trim();
    if (termo.length < 2) return setLista(null);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/sugestoes?q=${encodeURIComponent(termo)}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((j: { animes?: (AnimeEscolhido & { info: string })[] }) => setLista(j.animes ?? []))
        .catch(() => {});
    }, 250);
    return () => (clearTimeout(t), ctl.abort());
  }, [q]);
  return (
    <Janela titulo="De qual anime você está falando?" onFechar={onFechar}>
      <label className="relative mt-3 block">
        <span className="sr-only">Nome do anime</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome do anime" className="h-12 w-full rounded-full border border-line bg-paper pr-4 pl-11 text-base focus:border-ink-soft focus:outline-none" />
      </label>
      <ul className="relative mt-3 min-h-40 overflow-y-auto">
        {lista?.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => onEscolher({ id: a.id, titulo: a.titulo, capa: a.capa })} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-sunken">
              {a.capa ? <img src={a.capa} alt="" className="h-16 w-11 shrink-0 rounded-lg object-cover" /> : <span className="h-16 w-11 shrink-0 rounded-lg bg-sunken" />}
              <span className="min-w-0"><b className="line-clamp-2">{a.titulo}</b><span className="text-sm text-ink-soft">{a.info}</span></span>
            </button>
          </li>
        ))}
        {lista?.length === 0 && <li className="p-4 text-center text-ink-soft">Não achei esse anime. Tente outro jeito de escrever.</li>}
      </ul>
    </Janela>
  );
}

export function EscolherFigurinha({ lista, onEscolher, onFechar }: { lista: MinhaFigurinha[]; onEscolher: (f: MinhaFigurinha) => void; onFechar: () => void }) {
  return (
    <Janela titulo="Qual figurinha você quer mostrar?" onFechar={onFechar}>
      {lista.length ? (
        <ul className="relative mt-4 grid grid-cols-3 gap-3 overflow-y-auto pb-1 sm:grid-cols-5">
          {lista.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => onEscolher(f)} className="block w-full text-left">
                <img src={f.imagem ?? "/logo-192.png"} alt="" loading="lazy" className="aspect-[3/4] w-full rounded-xl bg-sunken object-cover" />
                <span className="mt-1.5 line-clamp-2 text-[0.82rem] leading-tight font-semibold">{f.nome}</span>
                <span className="text-[0.78rem] text-ink-soft">{RARITY_LABEL[f.raridade]}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-ink-soft">Você ainda não tem figurinhas. <Link to="/figurinhas" className="font-semibold text-link underline">Abrir um pacote</Link></p>
      )}
    </Janela>
  );
}

const CHIP = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-sunken text-sm font-semibold transition-colors hover:text-link max-sm:size-11 sm:px-3.5";
function Chip({ icone: I, rotulo, onClick, ativo = false }: { icone: LucideIcon; rotulo: string; onClick: () => void; ativo?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={ativo} title={rotulo} className={`${CHIP} ${ativo ? "!bg-brand-soft text-link" : ""}`}>
      <I className="size-[18px] text-link" aria-hidden /> <span className="max-sm:sr-only">{rotulo}</span>
    </button>
  );
}

function Escolhido({ img, titulo, texto, onTirar }: { img: string | null; titulo: string; texto: string; onTirar: () => void }) {
  return (
    <div className="mt-3 flex items-center gap-3 rounded-2xl bg-sunken p-2.5">
      {img && <img src={img} alt="" className="h-16 w-12 shrink-0 rounded-lg object-cover" />}
      <p className="min-w-0 flex-1"><span className="block text-[0.8rem] text-ink-soft">{texto}</span><b className="line-clamp-2">{titulo}</b></p>
      <button type="button" aria-label={`Tirar ${titulo}`} onClick={onTirar} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface"><X className="size-5" aria-hidden /></button>
    </div>
  );
}

export function CaixaPublicar({ eu, nome, avatar, logado, onPublicar }: { eu: EuNoFeed | null; nome: string; avatar: string | null; logado: boolean; onPublicar: (campos: Record<string, string | null | undefined>, fotos: Blob[]) => Promise<string | null> }) {
  const [texto, setTexto] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [aberta, setAberta] = useState(false);
  const [fotos, setFotos] = useState<{ blob: Blob; url: string }[]>([]);
  const [anime, setAnime] = useState<AnimeEscolhido | null>(null);
  const [figurinha, setFigurinha] = useState<MinhaFigurinha | null>(null);
  const [quarto, setQuarto] = useState<string | null>(null);
  const [pecas, setPecas] = useState<{ figurinhas: MinhaFigurinha[]; quarto: string | null } | null>(null);
  const [janela, setJanela] = useState<"anime" | "figurinha" | null>(null);
  const [erro, setErro] = useState<ReactNode>(null);
  const [enviando, setEnviando] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);
  const n = [...texto.trim()].length;
  const temAlgo = fotos.length > 0 || figurinha || quarto || anime;

  if (!logado) {
    return (
      <section className={`${CARTAO} !rounded-3xl flex min-h-[8.25rem] flex-wrap items-center justify-between gap-4 p-5`}>
        <div className="min-w-0">
          <p className="font-display text-lg font-bold">Entre no papo</p>
          <p className="mt-0.5 text-ink-soft">Com uma conta você publica, responde e dá parabéns.</p>
        </div>
        <BotoesConta redirect="/feed" className={BOTAO_MARCA} />
      </section>
    );
  }
  if (!eu) return <Esqueleto className="h-[8.25rem] !rounded-3xl" />;
  if (!eu.pode.ok) return <section className={`${CARTAO} !rounded-3xl flex min-h-[8.25rem] items-center p-5`}><FaltaNaConta motivo={eu.pode.motivo} /></section>;

  const soUm = () => (setFotos([]), setFigurinha(null), setQuarto(null), setErro(null));
  async function porFotos(lista: File[]) {
    const imagens = lista.filter((f) => f.type.startsWith("image/"));
    if (!imagens.length) return;
    setAberta(true);
    setErro(imagens.length + fotos.length > REGRAS_FEED.fotos ? `Só cabem ${REGRAS_FEED.fotos} fotos.` : null);
    setFigurinha(null);
    setQuarto(null);
    const prontas = await Promise.all(imagens.slice(0, REGRAS_FEED.fotos - fotos.length).map(encolher));
    const novas = prontas.map((blob) => ({ blob, url: URL.createObjectURL(blob) }));
    urls.current.push(...novas.map((x) => x.url));
    setFotos((f) => [...f, ...novas].slice(0, REGRAS_FEED.fotos));
  }
  async function buscarPecas() {
    if (pecas) return pecas;
    const j = await fetch("/api/feed?pecas=1", { credentials: "same-origin" }).then((r) => r.json()).catch(() => null) as { ok?: boolean; figurinhas: MinhaFigurinha[]; quarto: string | null } | null;
    if (!j?.ok) return setErro("Sem conexão. Tente de novo."), null;
    setPecas(j);
    return j;
  }
  async function mostrarQuarto() {
    if (quarto) return setQuarto(null);
    const p = await buscarPecas();
    if (!p) return;
    setAberta(true);
    if (!p.quarto) return setErro(<>Para mostrar o quarto, ele precisa estar público e ter uma foto. <Link to="/quarto" className="font-semibold underline">Ir para o meu quarto</Link></>);
    soUm();
    setQuarto(p.quarto);
  }
  async function enviar() {
    if (enviando) return;
    if (!n && !temAlgo) return setErro("Escreva alguma coisa ou escolha algo para mostrar."), campo.current?.focus();
    setEnviando(true);
    setErro(null);
    const e = await onPublicar({ texto: texto.trim(), spoiler: spoiler ? "1" : null, anime: anime ? String(anime.id) : null, figurinha: figurinha?.id, quarto: quarto ? "1" : null }, fotos.map((f) => f.blob));
    setEnviando(false);
    if (e) return setErro(e);
    setTexto("");
    setSpoiler(false);
    setAnime(null);
    soUm();
    setAberta(false);
    if (campo.current) campo.current.style.height = "";
  }

  return (
    <section
      aria-label="Publicar no Feed"
      className={`${CARTAO} !rounded-3xl p-4 sm:px-5`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => (e.preventDefault(), void porFotos([...e.dataTransfer.files]))}
    >
      <div className="flex items-start gap-3">
        <Avatar src={avatar} name={nome} size="size-11" />
        <textarea
          ref={campo}
          value={texto}
          rows={aberta || texto ? 3 : 1}
          maxLength={REGRAS_FEED.max + 100}
          aria-label="O que você está assistindo?"
          placeholder="O que você está assistindo?"
          onFocus={() => setAberta(true)}
          onChange={(e) => {
            setTexto(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = `${Math.min(e.target.scrollHeight, 280)}px`;
          }}
          onPaste={(e) => e.clipboardData.files.length > 0 && void porFotos([...e.clipboardData.files])}
          onKeyDown={(e) => e.key === "Enter" && (e.ctrlKey || e.metaKey) && (e.preventDefault(), void enviar())}
          className="min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-relaxed outline-none placeholder:text-ink-soft"
        />
      </div>
      {fotos.length > 0 && (
        <ul className="mt-3 grid grid-cols-4 gap-2">
          {fotos.map((f, i) => (
            <li key={f.url} className="relative">
              <img src={f.url} alt={`Foto ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
              <button type="button" aria-label={`Tirar a foto ${i + 1}`} onClick={() => setFotos((l) => l.filter((x) => x !== f))} className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-black/70 text-white"><X className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      {figurinha && <Escolhido img={figurinha.imagem} titulo={figurinha.nome} texto={`Figurinha, ${RARITY_LABEL[figurinha.raridade]}`} onTirar={() => setFigurinha(null)} />}
      {quarto && <Escolhido img={quarto} titulo="Meu quarto" texto="Com o botão de visitar" onTirar={() => setQuarto(null)} />}
      {anime && <Escolhido img={anime.capa} titulo={anime.titulo} texto="Sobre o anime" onTirar={() => setAnime(null)} />}
      {aberta && (
        <div className="mt-1 flex items-center justify-between gap-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} className="size-4 accent-brand" /> <EyeOff className="size-4 text-ink-soft" aria-hidden /> Tem spoiler
          </label>
          <span className={`text-sm tabular-nums ${n > REGRAS_FEED.max ? "font-bold text-link" : "text-ink-soft"}`}>{n} de {REGRAS_FEED.max}</span>
        </div>
      )}
      <div className="mt-2 flex items-center gap-1.5 border-t border-line pt-3 sm:gap-2">
        <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => (void porFotos([...(e.target.files ?? [])]), (e.target.value = ""))} />
        <Chip icone={Imagem} rotulo="Foto" ativo={fotos.length > 0} onClick={() => arquivo.current?.click()} />
        <Chip icone={Clapperboard} rotulo="Anime" ativo={Boolean(anime)} onClick={() => (setAberta(true), setJanela("anime"))} />
        <Chip icone={Sparkles} rotulo="Figurinha" ativo={Boolean(figurinha)} onClick={async () => (await buscarPecas()) && (setAberta(true), setJanela("figurinha"))} />
        <Chip icone={Sofa} rotulo="Meu quarto" ativo={Boolean(quarto)} onClick={() => void mostrarQuarto()} />
        <button type="button" onClick={() => void enviar()} disabled={enviando || n > REGRAS_FEED.max} className="ml-auto inline-flex min-h-11 items-center rounded-full bg-gradient-brand px-5 text-sm font-semibold shadow-glow disabled:opacity-60">{enviando ? "Enviando…" : "Publicar"}</button>
      </div>
      {erro && <p role="alert" className="mt-3 text-sm text-link">{erro}</p>}
      {janela === "anime" && <EscolherAnime onFechar={() => setJanela(null)} onEscolher={(a) => (setAnime(a), setJanela(null))} />}
      {janela === "figurinha" && pecas && <EscolherFigurinha lista={pecas.figurinhas} onFechar={() => setJanela(null)} onEscolher={(f) => (soUm(), setFigurinha(f), setJanela(null))} />}
    </section>
  );
}
