// Curtir o quarto de alguém (aba Quarto do perfil e página da visita).
import { useState } from "react";
import { Link } from "react-router";
import { Heart, Loader2 } from "lucide-react";
import { pedirQuarto } from "./apoio";

export function BotaoCurtir({ dono, curtidas: inicial, curtiuInicial, logado, onCurtiu }: { dono: string; curtidas: number; curtiuInicial: boolean; logado: boolean; onCurtiu?: (v: boolean) => void }) {
  const [curtiu, setCurtiu] = useState<boolean | null>(null);
  const [n, setN] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ativo = curtiu ?? curtiuInicial;
  const total = n ?? inicial;
  const forma = "inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-full text-[0.95rem] font-semibold transition";
  if (!logado)
    return (
      <Link to={`/login?redirect=/u/${dono}/quarto`} className={`${forma} bg-gradient-brand hover:opacity-90`}>
        <Heart className="size-[18px]" aria-hidden /> Curtir o quarto <b className="tabular-nums opacity-85">{total}</b>
      </Link>
    );
  return (
    <div>
      <button
        type="button"
        disabled={ocupado}
        aria-pressed={ativo}
        onClick={async () => {
          setOcupado(true);
          setErro(null);
          const r = await pedirQuarto({ intent: ativo ? "descurtir" : "curtir", para: dono });
          setOcupado(false);
          if (r.ok) {
            setCurtiu(Boolean(r.curtiu));
            setN(r.curtidas ?? total);
            onCurtiu?.(Boolean(r.curtiu));
          } else setErro(r.erro);
        }}
        className={`${forma} ${ativo ? "bg-sunken" : "bg-gradient-brand hover:opacity-90"}`}
      >
        {ocupado ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Heart className={`size-[18px] ${ativo ? "fill-[#e5484d] text-[#e5484d]" : ""}`} aria-hidden />}
        {ativo ? "Você curtiu" : "Curtir o quarto"} <b className="tabular-nums opacity-85">{total}</b>
      </button>
      {erro && <p className="mt-1.5 text-[0.78rem] text-brand dark:text-glow">{erro}</p>}
    </div>
  );
}
