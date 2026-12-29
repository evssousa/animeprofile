// Faixa azul no topo da página de um sistema que só o admin vê ("Para mim" ligado, "Para todos" desligado).
// Montada no navegador (o viewer do /api/eu): o HTML do servidor é igual para todos.
import { Link, useLocation } from "react-router";
import { EyeOff } from "lucide-react";
import { sistemaDaRota, sistemaPorId } from "~/lib/sistemas";
import { useSistemas } from "./UserMenu";
import { CONTEINER } from "~/lib/layout";

export function FaixaPrevia() {
  const { pathname } = useLocation();
  const sistema = useSistemas();
  const id = sistemaDaRota(pathname);
  // Mensagens tem o selo "Prévia" no título (as contas de teste também a veem).
  if (!id || id === "mensagens" || !sistema(id).previa) return null;
  const nome = sistemaPorId(id).nome;
  return (
    <div className={`${CONTEINER} pt-4`}>
      <div role="status" className="flex items-center gap-2 rounded-xl border border-info/40 bg-info-soft px-3 py-2 text-[0.85rem] text-info">
        <EyeOff className="size-4 shrink-0" aria-hidden />
        <p className="min-w-0 flex-1">
          <strong>Prévia</strong> · Só você vê {nome}. Para os outros, esta página não existe (erro 404).
        </p>
        <Link to="/admin/sistemas" className="shrink-0 font-bold underline">
          Sistemas
        </Link>
      </div>
    </div>
  );
}
