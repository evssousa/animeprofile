// Conquistas no perfil: as medalhas em destaque, a lista completa e, para o dono, a escolha das 4 que aparecem; e os emblemas especiais. docs/plano-coluna-perfil.md.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Album, Anchor, Award, BookOpen, Calendar, Check, ChevronRight, Crown, Eye, Feather, Flame, Footprints, Ghost, Gift, HandHeart, Heart, MessageCircle, PartyPopper, PawPrint, Pencil, Share2, Shield, Sofa, Sparkles, Sprout, Star, Stars, Sun, Trophy, Users, X, Zap, type LucideIcon } from "lucide-react";
import { Cabecalho, LINK_SECAO } from "~/components/home/Cabecalho";
import { mini } from "~/lib/images";
import { MAX_CONQUISTAS, type ConquistaPerfil } from "~/lib/perfil/conquistas";
import { RARITY_LABEL, type Rarity } from "~/lib/stickers";

export const ICONES: Record<string, LucideIcon> = { Album, Anchor, Award, BookOpen, Calendar, Crown, Edit3: Pencil, Eye, Feather, Flame, Footprints, Ghost, Gift, HandHeart, Heart, MessageCircle, PartyPopper, PawPrint, Share2, Shield, Sofa, Sparkles, Sprout, Star, Stars, Sun, Trophy, Users, Zap };

/** Brilho, metal, sombra e desenho de cada raridade. */
export const METAL: Record<Rarity, [string, string, string, string]> = {
  lendario: ["#ffe9a3", "#eeb52f", "#9a5b06", "#5a3200"],
  epico: ["#e2d6ff", "#a184f5", "#5534a8", "#2b1463"],
  raro: ["#c9f7e5", "#45cfa0", "#127455", "#063d2c"],
  comum: ["#f3f0ee", "#bdb5b2", "#756b69", "#3a3231"],
};

/** Borda de selo, com 14 ondinhas. */
export const BORDA = Array.from({ length: 97 }, (_, k) => {
  const a = (k / 96) * Math.PI * 2;
  const r = 46 + 2.6 * Math.cos(a * 14);
  return `${k ? "L" : "M"}${(50 + r * Math.sin(a)).toFixed(1)} ${(50 - r * Math.cos(a)).toFixed(1)}`;
}).join("") + "Z";

export function Medalha({ c, className = "" }: { c: Pick<ConquistaPerfil, "raridade" | "icone" | "imagem">; className?: string }) {
  const id = useId();
  // As de evento têm desenho próprio.
  if (c.imagem) return <img src={mini(c.imagem, 320)} alt="" loading="lazy" className={`aspect-square object-contain ${className}`} />;
  const [brilho, metal, sombra, desenho] = METAL[c.raridade];
  const Icone = ICONES[c.icone ?? ""] ?? Trophy;
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`aspect-square ${className}`}>
      <defs>
        <linearGradient id={id} x1=".15" x2=".85" y2="1"><stop stopColor={brilho} /><stop offset=".5" stopColor={metal} /><stop offset="1" stopColor={sombra} /></linearGradient>
      </defs>
      <path d={BORDA} fill={`url(#${id})`} />
      <circle cx="50" cy="50" r="36" fill={metal} stroke={sombra} strokeWidth="2" />
      <path d="M50 14a36 36 0 0 0-31 54L68 19a36 36 0 0 0-18-5z" fill="#fff" opacity=".26" />
      <Icone x={27} y={27} width={46} height={46} color={desenho} />
    </svg>
  );
}

export function Janela({ todas, escolher, titulo, onSalvo, onFechar }: { todas: ConquistaPerfil[]; /** O dono marca as que aparecem. */ escolher: boolean; titulo: string; onSalvo: (c: ConquistaPerfil[]) => void; onFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [marcadas, setMarcadas] = useState(() => todas.slice(0, MAX_CONQUISTAS).map((c) => c.id));
  const [aviso, setAviso] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => ref.current?.showModal(), []);
  const salvar = async () => {
    setSalvando(true);
    setAviso(null);
    const f = new FormData();
    f.set("intent", "conquistas");
    f.set("ids", marcadas.join(","));
    const r = await fetch("/api/eu/perfil", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
    const j = (r ? await r.json().catch(() => null) : null) as { ok?: boolean; erro?: string; conquistas?: ConquistaPerfil[] } | null;
    setSalvando(false);
    if (!j?.ok || !j.conquistas) return setAviso(j?.erro ?? "Sem conexão. Tente de novo.");
    onSalvo(j.conquistas);
    ref.current?.close();
  };
  return (
    <dialog ref={ref} onClose={onFechar} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} aria-labelledby="h-janela-conquistas" className="m-auto w-[min(35rem,100vw)] max-w-none rounded-[26px] bg-surface p-0 text-ink shadow-card backdrop:bg-black/65 max-sm:mb-0 max-sm:rounded-b-none">
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-3 pt-4 pr-3 pb-2 pl-5">
          <h2 id="h-janela-conquistas" className="min-w-0 font-display text-2xl leading-tight font-bold [overflow-wrap:anywhere]">{escolher ? `Escolha até ${MAX_CONQUISTAS} conquistas` : titulo}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-sunken"><X className="size-5" aria-hidden /></button>
        </div>
        <ul className="relative divide-y divide-line overflow-y-auto overscroll-contain px-5 pb-4">
          {todas.map((c) => {
            const on = marcadas.includes(c.id);
            const cheio = !on && marcadas.length >= MAX_CONQUISTAS;
            const miolo = (
              <>
                <Medalha c={c} className="w-[54px] shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[1.06rem] leading-tight font-bold">{c.nome}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-ink-soft">{c.texto}<span className="sr-only"> {RARITY_LABEL[c.raridade]}.</span></span>
                </span>
              </>
            );
            if (!escolher) return <li key={c.id} className="flex items-center gap-3.5 py-[11px]">{miolo}</li>;
            return (
              <li key={c.id}>
                <label className={`flex items-center gap-3.5 py-[11px] ${cheio ? "opacity-45" : "cursor-pointer"}`}>
                  {miolo}
                  <input type="checkbox" checked={on} disabled={cheio} onChange={() => setMarcadas((m) => (on ? m.filter((x) => x !== c.id) : [...m, c.id]))} className="peer sr-only" />
                  <span className={`grid size-[26px] shrink-0 place-items-center rounded-lg border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link ${on ? "border-brand bg-brand text-white" : "border-ink-soft"}`} aria-hidden>{on && <Check className="size-4" strokeWidth={3} />}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {escolher && (
          <div className="border-t border-line px-5 py-3">
            {aviso && <p role="alert" className="mb-2 text-sm font-semibold text-link">{aviso}</p>}
            <div className="flex items-center justify-between gap-3">
              <span className="text-ink-soft tabular-nums" role="status">{marcadas.length} de {MAX_CONQUISTAS}</span>
              <button type="button" onClick={salvar} disabled={salvando} className="h-11 rounded-full bg-gradient-brand px-6 font-semibold text-white hover:opacity-90 disabled:opacity-60">{salvando ? "Salvando…" : "Salvar"}</button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}

/** Na linha inteira: uma coluna para cada, até 8, para não sobrar vazio na ponta. */
const colunas = (n: number) => ({ "--n": `repeat(${Math.min(8, n)}, minmax(0, 1fr))` }) as CSSProperties;

/** `larga`: a linha inteira é dela (até 8 medalhas; com 4 ou menos, a descrição vai ao lado). */
export function Conquistas({ todas, nome, dono, larga = false, onMudar }: { todas: ConquistaPerfil[]; nome: string; dono: boolean; larga?: boolean; onMudar: (c: ConquistaPerfil[]) => void }) {
  const [aberta, setAberta] = useState(false);
  const escolher = dono && todas.length > MAX_CONQUISTAS;
  const comTexto = larga && todas.length <= MAX_CONQUISTAS;
  return (
    <section aria-labelledby="h-conquistas" className="min-w-0">
      <Cabecalho id="h-conquistas" titulo="Conquistas">
        {todas.length > MAX_CONQUISTAS ? <button type="button" onClick={() => setAberta(true)} className={LINK_SECAO}>{escolher ? "Escolher" : `Ver as ${todas.length}`} <ChevronRight className="size-4" aria-hidden /></button> : <span className="min-h-11" aria-hidden />}
      </Cabecalho>
      <ul className={`grid grid-cols-4 gap-x-2 gap-y-4 max-[359px]:grid-cols-2 ${larga && !comTexto ? "lg:grid-cols-(--n)" : ""} ${comTexto ? "lg:gap-x-6" : ""}`} style={colunas(todas.length)}>
        {todas.slice(0, larga ? 8 : MAX_CONQUISTAS).map((c, i) => (
          <li key={c.id} className={i >= MAX_CONQUISTAS ? "max-lg:hidden" : ""}>
            <button type="button" onClick={() => setAberta(true)} title={c.texto} aria-label={`${c.nome}, ${RARITY_LABEL[c.raridade].toLowerCase()}. ${c.texto}`} className={`group grid w-full content-start justify-items-center gap-2 rounded-2xl text-center ${comTexto ? "lg:flex lg:items-center lg:gap-4 lg:text-left" : ""}`}>
              <Medalha c={c} className="w-[min(100%,82px)] shrink-0 transition-transform group-hover:scale-106 group-hover:-rotate-6 motion-reduce:transform-none" />
              <span className="min-w-0 max-w-full text-[0.82rem] leading-tight font-semibold text-balance hyphens-auto [overflow-wrap:anywhere] min-[360px]:max-sm:text-xs lg:text-sm">
                {c.nome.replace(/-/g, "-\u2060")}
                {comTexto && <span className="mt-1 line-clamp-3 font-normal text-ink-soft max-lg:hidden">{c.texto}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {aberta && <Janela todas={todas} escolher={escolher} titulo={`Conquistas de ${nome}`} onSalvo={onMudar} onFechar={() => setAberta(false)} />}
    </section>
  );
}

/** Emblemas de evento, que têm imagem própria: à parte das medalhas. Até 2 vão com o texto ao lado; com mais, em grade. */
export function EmblemasEspeciais({ todos, nome, larga = false }: { todos: ConquistaPerfil[]; nome: string; larga?: boolean }) {
  const [aberta, setAberta] = useState(false);
  const poucos = todos.length <= 2;
  const cabem = larga ? 8 : 4;
  return (
    <section aria-labelledby="h-emblemas" className="min-w-0">
      <Cabecalho longo id="h-emblemas" titulo="Emblemas especiais">
        {todos.length > 4 ? <button type="button" onClick={() => setAberta(true)} className={LINK_SECAO}>Ver os {todos.length} <ChevronRight className="size-4" aria-hidden /></button> : <span className="min-h-11" aria-hidden />}
      </Cabecalho>
      <ul className={poucos ? `grid grid-cols-1 gap-4 ${larga ? "lg:grid-cols-2 lg:gap-14" : ""}` : `grid grid-cols-4 gap-x-2 gap-y-4 max-[359px]:grid-cols-2 ${larga ? "lg:grid-cols-(--n)" : ""}`} style={colunas(todos.length)}>
        {todos.slice(0, cabem).map((c, i) => (
          <li key={c.id} className={i >= 4 ? "max-lg:hidden" : ""}>
            <button type="button" onClick={() => setAberta(true)} title={c.texto} aria-label={`${c.nome}. ${c.texto}`} className={`group w-full rounded-2xl ${poucos ? "flex items-center gap-4 text-left" : "grid content-start justify-items-center gap-2 text-center"}`}>
              <Medalha c={c} className={`shrink-0 transition-transform group-hover:scale-106 group-hover:-rotate-6 motion-reduce:transform-none ${poucos ? "w-24" : "w-[min(100%,96px)]"}`} />
              <span className="min-w-0 max-w-full">
                <span className={`block font-semibold text-balance [overflow-wrap:anywhere] ${poucos ? "font-display text-[1.12rem] leading-tight font-bold" : "text-[0.82rem] leading-tight hyphens-auto min-[360px]:max-sm:text-xs lg:text-sm"}`}>{c.nome}</span>
                {poucos && <span className="mt-1 line-clamp-3 text-sm leading-snug text-ink-soft">{c.texto}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {aberta && <Janela todas={todos} escolher={false} titulo={`Emblemas especiais de ${nome}`} onSalvo={() => {}} onFechar={() => setAberta(false)} />}
    </section>
  );
}
