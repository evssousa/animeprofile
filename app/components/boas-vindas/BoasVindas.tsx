// Janela de quem acabou de confirmar a conta (/boas-vindas, por cima da página inicial): animes que ama, gente que combina e
// por onde começar. Passo de sistema fechado, ou sem ninguém para mostrar, é pulado. docs/plano-pessoas.md.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { CalendarCheck, Check, ChevronRight, Search, Sofa, Sparkles } from "lucide-react";
import { BOTAO_MARCA, Esqueleto } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { useRelacao } from "~/components/social/use-relacao";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { PACOTES } from "~/lib/economia/pacotes";
import { safeRedirect } from "~/lib/safe-redirect";
import type { AnimeParaEscolher, PessoaDaChegada } from "~/server/social/chegada.server";

type Inicio = { logado: boolean; nome: string; username: string; animes: AnimeParaEscolher[]; escolhidos: AnimeParaEscolher[] };
type Passo = "animes" | "pessoas" | "pronto";

const buscar = <T,>(q = "", signal?: AbortSignal) => fetch(`/api/eu/boas-vindas${q}`, { credentials: "same-origin", signal }).then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(String(r.status)))));

const quantos = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const NEUTRO = "inline-flex min-h-11 items-center justify-center rounded-full bg-sunken px-5 font-semibold hover:text-link";
const COMECOS = [
  { sid: "figurinhas", para: "/figurinhas#sortear", icone: Sparkles, titulo: "Abrir meu pacote grátis", texto: `${PACOTES.gratis.quantas} figurinhas para começar a coleção` },
  { sid: "checkin", para: "/check-in", icone: CalendarCheck, titulo: "Fazer o primeiro check-in", texto: "AP Coins todo dia, com prêmio que cresce" },
  { sid: "quarto", para: "/quarto/avatar", icone: Sofa, titulo: "Montar meu boneco e meu quarto", texto: "Decore o seu canto e visite os quartos da galera" },
] as const;

export function BoasVindas() {
  const ref = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const ir = useNavigate();
  const [sp] = useSearchParams();
  const sistema = useSistemas();
  const voltar = sp.get("redirect");
  const destino = safeRedirect(voltar, "/");
  const [d, setD] = useState<Inicio | null>(null);
  const [passo, setPasso] = useState<Passo>("animes");
  const [gosto, setGosto] = useState<AnimeParaEscolher[]>([]);
  const [pessoas, setPessoas] = useState<PessoaDaChegada[] | null>(null);
  const [segue, setSegue] = useState<ReadonlySet<string>>(new Set());
  const [erro, setErro] = useState<string | null>(null);
  const gravando = useRef<Set<Promise<unknown>>>(new Set());
  const comAnimes = sistema("animes-listas").visivel;
  const comPessoas = sistema("amigos").visivel;

  useEffect(() => {
    let vivo = true;
    buscar<Inicio>()
      .then((j) => {
        if (!vivo) return;
        if (!j.logado) return void ir("/login?redirect=/boas-vindas", { replace: true });
        setGosto(j.escolhidos);
        setD(j);
      })
      .catch(() => vivo && ir(destino, { replace: true }));
    return () => {
      vivo = false;
    };
    // Uma vez só: `destino` e `ir` não mudam enquanto a janela está aberta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (d && ref.current && !ref.current.open) ref.current.showModal();
  }, [d]);
  useEffect(() => {
    if (d) titulo.current?.focus({ preventScroll: true });
  }, [passo, d]);

  const paraPessoas = useCallback(async () => {
    if (!comPessoas) return setPasso("pronto");
    setPessoas(null);
    setPasso("pessoas");
    await Promise.allSettled([...gravando.current]); // o gosto marcado agora já conta na lista
    const j = await buscar<{ pessoas?: PessoaDaChegada[] }>("?pessoas=1").catch(() => null);
    if (j?.pessoas?.length) setPessoas(j.pessoas);
    else setPasso("pronto");
  }, [comPessoas]);
  const atual: Passo = passo === "animes" && !comAnimes ? (comPessoas ? "pessoas" : "pronto") : passo;
  useEffect(() => {
    if (d && passo === "animes" && !comAnimes) void paraPessoas();
  }, [d, passo, comAnimes, paraPessoas]);

  const marcar = (a: AnimeParaEscolher) => {
    const ligar = !gosto.some((x) => x.id === a.id);
    const com = (l: AnimeParaEscolher[]) => [...l.filter((x) => x.id !== a.id), a];
    const sem = (l: AnimeParaEscolher[]) => l.filter((x) => x.id !== a.id);
    setErro(null);
    setGosto(ligar ? com : sem);
    const f = new FormData();
    f.set("anime", String(a.id));
    f.set("acao", "favorito");
    f.set("ligar", ligar ? "1" : "0");
    // Um toque depois do outro no mesmo anime: grava na ordem dos toques.
    const p: Promise<void> = Promise.allSettled([...gravando.current])
      .then(() => fetch("/api/eu/anime", { method: "POST", body: f, credentials: "same-origin" }))
      .then((r) => r.json() as Promise<{ ok?: boolean; erro?: string }>)
      .catch(() => ({ ok: false, erro: undefined }))
      .then((j) => {
        gravando.current.delete(p);
        if (j.ok) return;
        setGosto(ligar ? sem : com);
        setErro(j.erro ?? "Sem conexão. Toque de novo.");
      });
    gravando.current.add(p);
  };
  const mudouSeguir = useCallback((username: string, sim: boolean) => {
    setSegue((s) => {
      if (s.has(username) === sim) return s;
      const n = new Set(s);
      if (sim) n.add(username);
      else n.delete(username);
      return n;
    });
  }, []);

  if (!d) return null;
  const etapas: Passo[] = [...(comAnimes ? (["animes"] as const) : []), ...(comPessoas ? (["pessoas"] as const) : []), "pronto"];
  const onde = etapas.indexOf(atual);
  const cab = (t: ReactNode, sub: ReactNode) => (
    <>
      <h2 ref={titulo} tabIndex={-1} className="font-display text-[1.75rem] leading-[1.1] font-bold text-balance outline-none sm:text-[2rem]">{t}</h2>
      <p className="mt-1.5 max-w-[56ch] text-pretty text-ink-soft">{sub}</p>
    </>
  );
  return (
    <dialog
      ref={ref}
      aria-label="Boas-vindas"
      onCancel={(e) => (e.preventDefault(), ir(destino, { replace: true }))}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-surface text-ink backdrop:bg-black/70 sm:m-auto sm:h-fit sm:max-h-[90dvh] sm:w-[min(47.5rem,94vw)] sm:rounded-[30px]"
    >
      <div className="flex h-full flex-col sm:max-h-[90dvh]">
        <div className="flex min-h-11 shrink-0 items-center gap-1.5 px-4 pt-3 sm:px-7 sm:pt-5">
          <div role="img" aria-label={`Passo ${onde + 1} de ${etapas.length}`} className="flex flex-1 gap-1.5">
            {etapas.map((e, i) => <span key={e} className={`h-1.5 flex-1 rounded-full ${i <= onde ? "bg-brand" : "bg-sunken"}`} />)}
          </div>
          {atual !== "pronto" && <button type="button" onClick={() => (atual === "animes" ? void paraPessoas() : setPasso("pronto"))} className="ml-1 min-h-11 px-2 font-semibold text-ink-soft hover:text-ink">Pular</button>}
        </div>
        <div className="relative min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-5 sm:px-7">
          {onde === 0 && sp.get("u") === "1" && (
            <p role="status" className="mb-4 rounded-2xl bg-ok-soft px-4 py-3 text-sm text-ok">
              O @ que você escolheu foi pego antes. Sua conta ficou <strong>@{d.username}</strong>; dá para trocar em Editar perfil.
            </p>
          )}
          {atual === "animes" && (
            <>
              {cab("Quais animes você ama?", "Toque nos seus favoritos. Eles aparecem no seu perfil e ajudam a achar gente parecida com você.")}
              <EscolherAnimes animes={d.animes} gosto={gosto} onMarcar={marcar} />
            </>
          )}
          {atual === "pessoas" && (
            <>
              {cab("Gente para você conhecer", "Siga quem quiser. A pessoa recebe um aviso e pode seguir você de volta.")}
              <ul className="mt-4 grid-cols-2 gap-x-8 sm:grid">
                {pessoas ? pessoas.map((p) => <Linha key={p.username} p={p} seguindo={segue.has(p.username)} onMudou={mudouSeguir} />) : Array.from({ length: 6 }, (_, i) => <li key={i} className="py-2.5"><Esqueleto className="h-14 rounded-2xl" /></li>)}
              </ul>
            </>
          )}
          {atual === "pronto" && (
            <>
              <div aria-hidden className="cena cena--aberta mb-5 flex h-48 items-end justify-center sm:h-52">
                {["ana", "caio", "lia"].map((n, i) => <img key={n} src={`/mundo/exemplo/b-${n}.webp`} alt="" className={`-mx-2.5 -mb-3 w-auto object-contain ${i === 1 ? "z-1 h-46 sm:h-50" : "h-40 sm:h-44"}`} />)}
              </div>
              {cab(`Tudo pronto, ${d.nome}!`, `${gosto.length ? `Você tem ${quantos(gosto.length, "favorito", "favoritos")} no perfil` : "Seu perfil está no ar"}${segue.size ? ` e já segue ${quantos(segue.size, "pessoa", "pessoas")}` : ""}. Por onde começar:`)}
              <ul className="mt-4 grid gap-2.5">
                {COMECOS.filter((a) => sistema(a.sid).visivel).map(({ sid, para, icone: Icone, titulo: t, texto }, i) => (
                  <li key={sid}>
                    <Link to={para} className={`flex items-center gap-3.5 rounded-[20px] p-4 ${i === 0 ? "bg-gradient-brand hover:opacity-90" : "bg-sunken hover:text-link"}`}>
                      <Icone className="size-5.5 shrink-0" aria-hidden />
                      <span className="min-w-0 flex-1"><b className="block font-display text-lg leading-tight">{t}</b><span className={`text-sm ${i === 0 ? "" : "text-ink-soft"}`}>{texto}</span></span>
                      <ChevronRight className="size-5 shrink-0" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3 border-t border-line px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-7 sm:py-4">
          {atual === "animes" ? (
            <p role="status" className={`min-w-0 text-sm ${erro ? "text-link" : "text-ink-soft"}`}>{erro ?? (gosto.length ? quantos(gosto.length, "escolhido", "escolhidos") : "Nenhum escolhido ainda")}</p>
          ) : (
            onde > 0 && <button type="button" onClick={() => (atual === "pronto" && pessoas?.length ? setPasso("pessoas") : setPasso(etapas[0]!))} className={NEUTRO}>Voltar</button>
          )}
          {atual === "pronto" ? (
            <Link to={destino} replace className={`${NEUTRO} ml-auto`}>{voltar ? "Continuar de onde parei" : "Ir para o início"}</Link>
          ) : (
            <button type="button" disabled={atual === "animes" && !gosto.length} onClick={() => (atual === "animes" ? void paraPessoas() : setPasso("pronto"))} className={`${BOTAO_MARCA} ml-auto shrink-0 !shadow-none`}>Continuar</button>
          )}
        </div>
      </div>
    </dialog>
  );
}

function EscolherAnimes({ animes, gosto, onMarcar }: { animes: AnimeParaEscolher[]; gosto: AnimeParaEscolher[]; onMarcar: (a: AnimeParaEscolher) => void }) {
  const [q, setQ] = useState("");
  const [achados, setAchados] = useState<AnimeParaEscolher[] | null>(null);
  // Os que vieram da busca (ou de antes) ficam na frente dos conhecidos, para dar para ver e desmarcar.
  const [extras, setExtras] = useState<AnimeParaEscolher[]>(() => gosto.filter((g) => !animes.some((a) => a.id === g.id)));
  const termo = q.trim();
  useEffect(() => {
    if (termo.length < 2) return setAchados(null);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      buscar<{ animes: AnimeParaEscolher[] }>(`?q=${encodeURIComponent(termo)}`, ctl.signal).then((j) => setAchados(j.animes)).catch(() => {});
    }, 250);
    return () => (clearTimeout(t), ctl.abort());
  }, [termo]);
  const lista = achados ?? [...extras, ...animes];
  return (
    <>
      <label className="relative mt-4 mb-3.5 block">
        <span className="sr-only">Procurar outro anime</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar outro anime" enterKeyHint="search" className="h-12 w-full rounded-full bg-sunken pr-4 pl-12 text-base outline-none focus:ring-2 focus:ring-link" />
      </label>
      {lista.length ? (
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {lista.map((a) => {
            const sim = gosto.some((g) => g.id === a.id);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  aria-pressed={sim}
                  onClick={() => {
                    onMarcar(a);
                    if (!animes.some((x) => x.id === a.id) && !extras.some((x) => x.id === a.id)) setExtras((l) => [a, ...l]);
                  }}
                  className={`relative block aspect-[2/3] w-full overflow-hidden rounded-[14px] bg-sunken text-left ${sim ? "outline-4 -outline-offset-4 outline-brand" : ""}`}
                >
                  {a.capa && <img src={a.capa} alt="" decoding="async" className="absolute inset-0 -z-0 size-full object-cover" />}
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-2 pt-9 pb-2 text-white"><span className="line-clamp-2 font-display text-[0.82rem] leading-tight font-bold [overflow-wrap:anywhere]">{a.titulo}</span></span>
                  {sim && <span className="absolute top-2 right-2 grid size-7.5 place-items-center rounded-full bg-gradient-brand"><Check className="size-4" strokeWidth={3} aria-hidden /></span>}
                  {sim && <span aria-hidden className="absolute inset-0 rounded-[14px] border-4 border-brand" />}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-3xl bg-sunken p-6 text-center text-ink-soft">Não achei esse anime. Tente outra parte do nome.</p>
      )}
    </>
  );
}

function Linha({ p, seguindo, onMudou }: { p: PessoaDaChegada; seguindo: boolean; onMudou: (username: string, sim: boolean) => void }) {
  // Quem já foi seguido volta como "Seguindo" ao ir e voltar entre os passos.
  const v = useRelacao(p.username, seguindo ? (p.relacao === "te_segue" ? "amigos" : "seguindo") : p.relacao);
  const sim = v.relacao === "seguindo" || v.relacao === "amigos";
  useEffect(() => onMudou(p.username, sim), [onMudou, p.username, sim]);
  return (
    <li className="flex items-center gap-3 border-b max-[359px]:gap-2 max-[359px]:[&_button_svg]:hidden border-line py-2.5 last:border-0 sm:nth-last-[2]:border-0">
      <AvatarMoldura src={p.foto} nome={p.nome} tamanho={52} moldura={p.visual?.moldura} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 font-display text-[1.05rem] leading-tight font-bold"><NomeVisual nome={p.nome} visual={p.visual} tamanhoEmblema={14} /></span>
        <span className="line-clamp-3 text-sm leading-snug text-ink-soft">{p.motivo}</span>
      </span>
      <BotaoSeguir v={v} username={p.username} nome={p.nome} linha />
    </li>
  );
}
