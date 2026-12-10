// Atalho das missões na tela do check-in: "N de M feitas · K para resgatar". Só aparece para quem tem sessão e com "Missões"
// visível para a conta; busca o resumo no navegador (a página do check-in já é no-store).
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Award } from "lucide-react";
import { CARTAO, Esqueleto } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";

type Resumo = { diariasFeitas: number; diariasTotal: number; prontas: number };

export function AtalhoMissoes({ comSessao }: { comSessao: boolean }) {
  const aberto = useSistemas()("missoes").visivel;
  const [r, setR] = useState<Resumo | null | "erro">(null);
  useEffect(() => {
    if (!comSessao || !aberto) return;
    let vivo = true;
    fetch("/api/eu/missoes?resumo=1", { credentials: "same-origin" })
      .then((x) => (x.ok ? x.json() : Promise.reject(new Error(String(x.status)))))
      .then((j) => vivo && setR(j?.resumo ?? "erro"))
      .catch(() => vivo && setR("erro"));
    return () => {
      vivo = false;
    };
  }, [comSessao, aberto]);
  if (!comSessao || !aberto || r === "erro") return null;
  if (!r) return <Esqueleto className="mt-4 h-[72px]" />;
  return (
    <Link to="/missoes" className={`${CARTAO} mt-4 flex items-center gap-3 p-4 transition-colors hover:border-brand/40`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coin-soft text-coin" aria-hidden>
        <Award className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display font-semibold">Missões de hoje</span>
        <span className="block text-[0.85rem] text-ink-soft">
          {r.diariasFeitas} de {r.diariasTotal} feitas{r.prontas > 0 ? ` · ${r.prontas} para resgatar` : ""}
        </span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 text-[0.85rem] font-semibold text-link">
        Ver missões <ArrowRight className="size-4" aria-hidden />
      </span>
    </Link>
  );
}
