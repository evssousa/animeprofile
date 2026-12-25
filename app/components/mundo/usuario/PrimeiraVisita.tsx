// Primeira visita ao quarto: escolher um quarto pronto (feito só com o kit inicial) ou começar do zero. Envia intent "criar"
// para a rota da tela. docs/plano-quarto-otaku.md, entrega 5, "PrimeiraVisita".
import { useFetcher } from "react-router";
import { Loader2, Plus, Sofa } from "lucide-react";

export type OpcaoInicial = { id: number; name: string; description: string | null; thumbUrl: string | null };

export function PrimeiraVisita({ opcoes }: { opcoes: OpcaoInicial[] }) {
  const f = useFetcher<{ ok: boolean; msg: string }>();
  const escolhido = f.state !== "idle" ? String(f.formData?.get("modelo") ?? "") : null;
  const escolher = (modelo: number | null) => f.submit({ intent: "criar", modelo: modelo === null ? "" : String(modelo) }, { method: "post" });
  const cartao = (minha: boolean) => `group block w-full text-left transition-opacity ${escolhido !== null && !minha ? "opacity-50" : ""}`;
  const quadro = "relative grid aspect-[4/3] place-items-center overflow-hidden rounded-3xl bg-white/60 p-[4%]";
  return (
    <section aria-labelledby="h-comecar" className="palco-creme px-4 py-7 max-sm:-mx-4 sm:rounded-[30px] sm:p-8">
      <h2 id="h-comecar" className="font-display text-2xl leading-tight font-bold text-balance lg:text-3xl">Escolha como o seu quarto começa</h2>
      <p className="mt-1.5 text-[#6b5a50]">É grátis e depois você muda tudo do seu jeito.</p>
      <ul className={`mt-6 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-4 ${escolhido !== null ? "pointer-events-none" : ""}`}>
        {opcoes.map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => escolher(o.id)} className={cartao(escolhido === String(o.id))}>
              <span className={quadro}>
                {o.thumbUrl ? <img src={o.thumbUrl} alt="" loading="lazy" className="palco-foto size-full object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" /> : <Sofa className="size-10 text-[#6b5a50]/50" aria-hidden />}
                {escolhido === String(o.id) && <Loader2 className="absolute size-8 animate-spin text-[#c2352b]" aria-label="Preparando" />}
              </span>
              <span className="mt-2.5 block font-display text-lg leading-tight font-bold">{o.name}</span>
              {o.description && <span className="mt-0.5 line-clamp-2 block text-sm text-[#6b5a50]">{o.description}</span>}
            </button>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => escolher(null)} className={cartao(escolhido === "")}>
            <span className={quadro}>{escolhido === "" ? <Loader2 className="size-8 animate-spin text-[#c2352b]" aria-label="Preparando" /> : <Plus className="size-10 text-[#c2352b]" aria-hidden />}</span>
            <span className="mt-2.5 block font-display text-lg leading-tight font-bold">Do zero</span>
            <span className="mt-0.5 block text-sm text-[#6b5a50]">Um quarto vazio para montar peça por peça.</span>
          </button>
        </li>
      </ul>
      {f.data && !f.data.ok && <p role="alert" className="mt-4 font-semibold text-[#a92c23]">{f.data.msg}</p>}
    </section>
  );
}
