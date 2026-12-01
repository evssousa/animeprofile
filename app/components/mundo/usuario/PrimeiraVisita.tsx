// Primeira visita ao quarto: escolher um quarto pronto (feito só com o kit inicial) ou começar do zero. Envia intent "criar"
// para a rota da tela. docs/plano-quarto-otaku.md, entrega 5, "PrimeiraVisita".
import { useFetcher } from "react-router";
import { Loader2, Plus, Sparkles } from "lucide-react";
import { CEU } from "~/components/mundo/Palco";

export type OpcaoInicial = { id: number; name: string; description: string | null; thumbUrl: string | null };

export function PrimeiraVisita({ opcoes }: { opcoes: OpcaoInicial[] }) {
  const f = useFetcher<{ ok: boolean; msg: string }>();
  const escolhido = f.state !== "idle" ? String(f.formData?.get("modelo") ?? "") : null;
  const escolher = (modelo: number | null) => f.submit({ intent: "criar", modelo: modelo === null ? "" : String(modelo) }, { method: "post" });
  const card = "rounded-2xl border p-3 text-left transition duration-150 focus-visible:ring-2 focus-visible:ring-[#ff9a90] focus-visible:outline-none motion-safe:hover:-translate-y-0.5";
  return (
    <section className="relative z-[1] -mt-12 rounded-[14px] p-5 text-center text-white sm:p-8" style={{ background: CEU }}>
      <Sparkles className="mx-auto size-8 text-[#ffd166]" aria-hidden />
      <h2 className="mt-2 text-[1.5rem] font-extrabold">Seu quarto otaku está te esperando</h2>
      <p className="text-white/75">Escolha um começo. Depois você muda tudo do seu jeito.</p>
      <div className={`mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 ${escolhido !== null ? "pointer-events-none" : ""}`}>
        {opcoes.map((o) => (
          <button key={o.id} type="button" onClick={() => escolher(o.id)} className={`${card} border-white/15 bg-white/10 hover:bg-white/15 ${escolhido !== null && escolhido !== String(o.id) ? "opacity-50" : ""}`}>
            <div className="relative grid aspect-[16/10] place-items-center overflow-hidden rounded-xl bg-black/10">
              {o.thumbUrl ? <img src={o.thumbUrl} alt="" loading="lazy" className="size-full object-contain" /> : <Sparkles className="size-8 text-white/50" aria-hidden />}
              {escolhido === String(o.id) && <Loader2 className="absolute size-7 animate-spin" aria-label="Preparando" />}
            </div>
            <p className="mt-2 font-bold">{o.name}</p>
            {o.description && <p className="line-clamp-2 text-[0.85rem] text-white/70">{o.description}</p>}
            <p className="mt-1 text-[0.85rem] font-semibold text-[#ffd0cb]">Começar com este →</p>
          </button>
        ))}
        <button type="button" onClick={() => escolher(null)} className={`${card} border-dashed border-white/30 bg-transparent hover:bg-white/5 ${escolhido !== null && escolhido !== "" ? "opacity-50" : ""}`}>
          <div className="grid aspect-[16/10] place-items-center rounded-xl">{escolhido === "" ? <Loader2 className="size-8 animate-spin" aria-label="Preparando" /> : <Plus className="size-8" aria-hidden />}</div>
          <p className="mt-2 font-bold">Começar do zero</p>
          <p className="text-[0.85rem] text-white/70">Um quarto vazio de 10 × 10 para montar peça por peça.</p>
        </button>
      </div>
      {f.data && !f.data.ok && <p className="mt-4 rounded-xl bg-black/30 px-3 py-2 text-[0.9rem]">{f.data.msg}</p>}
    </section>
  );
}
