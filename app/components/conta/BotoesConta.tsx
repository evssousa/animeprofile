// Chamada para visitante: com o cadastro aberto, "Criar conta" + "Já tenho conta"; fechado, só o botão de entrar de cada lugar.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useSistemas } from "~/components/layout/UserMenu";

const comVolta = (rota: string, redirect?: string) => (redirect ? `${rota}?redirect=${encodeURIComponent(redirect)}` : rota);

export function BotoesConta({ redirect, className, criar = "Criar conta", entrar = "Entrar" }: { redirect?: string; className: string; criar?: ReactNode; entrar?: ReactNode }) {
  const aberto = useSistemas()("cadastro").visivel;
  if (!aberto) {
    return (
      <Link to={comVolta("/login", redirect)} className={className}>
        {entrar}
      </Link>
    );
  }
  return (
    <div className="flex max-w-full flex-wrap items-center gap-x-4 gap-y-2">
      <Link to={comVolta("/cadastro", redirect)} className={className}>
        {criar}
      </Link>
      <Link to={comVolta("/login", redirect)} className="inline-flex min-h-11 items-center text-sm font-semibold text-link underline">
        Já tenho conta
      </Link>
    </div>
  );
}
