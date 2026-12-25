// Atalho das missões na tela do check-in: quanto ainda dá para ganhar hoje, ou quantos prêmios estão prontos. Só aparece para quem tem sessão e com "Missões"
// visível para a conta; busca o resumo no navegador (a página do check-in já é no-store).
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ChevronRight, Trophy } from "lucide-react";
import { CARTAO, Esqueleto } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";

type Resumo = { diariasFeitas: number; diariasTotal: number; prontas: number; apRestante: number };

export function AtalhoMissoes({ comSessao, versao = 0 }: { comSessao: boolean; /** Muda depois de um resgate: busca o resumo de novo. */ versao?: number }) {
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
  }, [comSessao, aberto, versao]);
  if (!comSessao || !aberto || r === "erro") return null;
  if (!r) return <Esqueleto className="min-h-[84px] rounded-3xl" />;
  return (
    <Link to="/missoes" className={`${CARTAO} flex items-center gap-3.5 rounded-3xl p-4 transition-colors sm:p-5 hover:border-brand/40`}>
      <span className="missao-fig size-13 shrink-0 place-items-center rounded-2xl [--cor:#7a4be0]" aria-hidden>
        <Trophy className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl leading-tight font-bold">Missões de hoje</span>
        <span className="block mt-0.5 text-sm text-ink-soft">
          {r.prontas > 0 ? (
            <b className="text-coin">{r.prontas === 1 ? "1 prêmio pronto para pegar" : `${r.prontas} prêmios prontos para pegar`}</b>
          ) : r.apRestante > 0 ? (
            <>
              Ainda dá para ganhar <b className="text-coin">{r.apRestante} AP</b>
            </>
          ) : (
            `${r.diariasFeitas} de ${r.diariasTotal} feitas`
          )}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
    </Link>
  );
}
