// Revelação do pacote: figurinha por figurinha (toque vira), "Pular" vai ao resumo. Tela cheia; Esc fecha só no resumo.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Crown, Sparkles } from "lucide-react";
import { RARITIES, RARITY_LABEL, RARITY_STYLE } from "~/lib/stickers";
import type { ResultadoPacote } from "~/server/stickers/pacotes.server";

const nf = new Intl.NumberFormat("pt-BR");

export function RevelacaoPacote({ r, onFechar, onOutro }: { r: ResultadoPacote; onFechar: () => void; onOutro?: () => void }) {
  const [i, setI] = useState(0);
  const [virada, setVirada] = useState(false);
  const [resumo, setResumo] = useState(r.figurinhas.length === 0);
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => botao.current?.focus(), [i, resumo]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && resumo && onFechar();
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [resumo, onFechar]);

  const f = r.figurinhas[i];
  const borda = r.dourado ? "border-[#f2c14e]" : "border-transparent";
  function avancar() {
    if (!virada) return setVirada(true);
    if (i + 1 >= r.figurinhas.length) return setResumo(true);
    setI(i + 1);
    setVirada(false);
  }

  if (!resumo && f) {
    const st = RARITY_STYLE[f.rarity];
    return (
      <div role="dialog" aria-modal="true" aria-label="Abrindo pacote" className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 border-4 bg-night/95 p-4 text-night-ink ${borda}`}>
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <span className="font-bold tabular-nums">
            {i + 1}/{r.figurinhas.length}
          </span>
          <button type="button" onClick={() => setResumo(true)} className="h-10 rounded-full px-4 font-semibold text-white/80 hover:bg-white/10">
            Pular
          </button>
        </div>
        {r.dourado && i === 0 && !virada && <p className="font-bold text-[#f2c14e]">Pacote dourado!</p>}
        <button ref={botao} type="button" onClick={avancar} aria-label={virada ? (i + 1 >= r.figurinhas.length ? "Ver resumo" : "Próxima figurinha") : "Virar figurinha"} className="[perspective:900px] focus-visible:outline-offset-8">
          <span className={`relative block h-[293px] w-[220px] transition-transform duration-[420ms] [transform-style:preserve-3d] motion-reduce:transition-none ${virada ? "[transform:rotateY(180deg)]" : ""}`}>
            <span className="absolute inset-0 grid place-items-center rounded-2xl border-2 border-white/15 bg-[#181818] text-[0.8rem] font-bold tracking-[0.2em] text-white/50 uppercase [backface-visibility:hidden]">Anime Profile</span>
            <span className={`absolute inset-0 overflow-hidden rounded-2xl border-2 bg-[#0d0d0d] [backface-visibility:hidden] [transform:rotateY(180deg)] ${st.border} ${st.glow}`}>
              {f.thumb ? <img src={f.thumb} alt={f.name ?? "Figurinha"} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-5xl font-extrabold text-white/50">?</span>}
              <span className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-center">
                <span className="block text-[0.85rem] font-bold">{f.name ?? "Figurinha"}</span>
                <span className={`text-[0.75rem] font-bold ${st.text}`}>{RARITY_LABEL[f.rarity]}</span>
              </span>
            </span>
          </span>
        </button>
        <p className="h-6 text-[0.9rem]" aria-live="polite">
          {virada ? f.novo ? <span className="rounded-full bg-ok px-3 py-1 font-bold text-white">NOVA</span> : <span className="rounded-full bg-white/10 px-3 py-1 font-bold">+1 fragmento</span> : <span className="text-white/60">Toque para virar</span>}
        </p>
      </div>
    );
  }

  const ordenadas = [...r.figurinhas].sort((a, b) => Number(b.novo) - Number(a.novo) || RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));
  return (
    <div role="dialog" aria-modal="true" aria-label="Resumo do pacote" className={`fixed inset-0 z-50 overflow-y-auto border-4 bg-night/95 p-4 text-night-ink ${borda}`}>
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-4 py-6">
        <h2 className="flex items-center gap-2 text-[1.3rem] font-extrabold">
          {r.dourado ? <Crown className="size-6 text-[#f2c14e]" aria-hidden /> : <Sparkles className="size-6 text-glow" aria-hidden />} {r.dourado ? "Pacote dourado!" : "Seu pacote"}
        </h2>
        <ul className="grid grid-cols-5 gap-2">
          {ordenadas.map((f, k) => (
            <li key={k} className={`relative overflow-hidden rounded-lg border-2 bg-[#0d0d0d] ${RARITY_STYLE[f.rarity].border}`} title={`${f.name ?? "Figurinha"} · ${RARITY_LABEL[f.rarity]}`}>
              {f.thumb ? <img src={f.thumb} alt={f.name ?? ""} className="aspect-[3/4] w-full object-cover" /> : <span className="grid aspect-[3/4] place-items-center text-white/50">?</span>}
              {f.novo && <span className="absolute top-0 left-0 rounded-br bg-ok px-1 text-[0.55rem] font-bold text-white">NOVA</span>}
            </li>
          ))}
        </ul>
        <p className="font-bold text-info">+{nf.format(r.xp)} XP</p>
        <p className="text-[0.9rem] text-white/80">
          {r.novas} {r.novas === 1 ? "nova" : "novas"} · {r.fragmentos} {r.fragmentos === 1 ? "repetida" : "repetidas"} (+{r.fragmentos} {r.fragmentos === 1 ? "fragmento" : "fragmentos"})
        </p>
        {r.albumCompleto && (
          <p className="rounded-xl bg-warn-soft px-3 py-2 text-[0.9rem] font-bold text-warn">
            Álbum “{r.albumCompleto.nome}” completo! +{nf.format(r.albumCompleto.coins)} AP Coins · +{nf.format(r.albumCompleto.xp)} XP
          </p>
        )}
        <div className="mt-2 flex gap-3">
          {onOutro && (
            <button ref={botao} type="button" onClick={onOutro} className="h-12 flex-1 rounded-full bg-brand font-bold text-brand-ink">
              Abrir outro
            </button>
          )}
          <button type="button" onClick={onFechar} className="h-12 flex-1 rounded-full bg-white/12 font-bold hover:bg-white/20">
            Fechar
          </button>
        </div>
        <Link to="/notificacoes" className="text-center text-[0.8rem] text-white/60 underline" onClick={onFechar}>
          Ver notificações
        </Link>
      </div>
    </div>
  );
}
