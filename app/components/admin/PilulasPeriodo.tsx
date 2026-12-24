import { Link } from "react-router";
import { corFiltro } from "~/components/admin/ui";

export function PilulasPeriodo({ rotulo, ativo, href }: { rotulo: string; ativo: string; href: (p: string) => string }) {
  return (
    <nav aria-label={rotulo} className="flex flex-wrap gap-1.5">
      {["7", "30", "90", "tudo"].map((p) => (
        <Link key={p} to={href(p)} preventScrollReset aria-current={p === ativo ? "page" : undefined} className={`inline-flex h-9 items-center rounded-full px-3 text-[0.85rem] font-bold ${corFiltro(p === ativo)}`}>
          {p === "tudo" ? "Tudo" : `${p} dias`}
        </Link>
      ))}
    </nav>
  );
}
