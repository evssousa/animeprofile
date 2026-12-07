// Selo "Prévia": o item só aparece porque o sistema está ligado "Para mim" em /admin/sistemas. Só o admin vê (montado no navegador).
import { RAIL_TEXTO } from "./nav-estilo";

/** Pílula à direita do item. Na lateral recolhida (`rail`), vira um ponto no canto. */
export function SeloPrevia({ rail = false }: { rail?: boolean }) {
  return (
    <>
      <span title="Só você vê (Sistemas)" className={`ml-auto shrink-0 rounded-full bg-info-soft px-1.5 py-0.5 text-[0.65rem] font-bold tracking-[0.06em] text-info uppercase ${rail ? RAIL_TEXTO : ""}`}>
        Prévia
      </span>
      {rail && <span aria-hidden className="absolute top-2 right-2 hidden size-2 rounded-full bg-info ring-2 ring-sidebar lg:block xl:hidden xl:mini:block" />}
    </>
  );
}

/** Ponto azul no canto de um ícone (topo). */
export function PontoPrevia() {
  return <span aria-hidden title="Só você vê (Sistemas)" className="absolute top-2 left-2 size-2 rounded-full bg-info ring-2 ring-paper" />;
}
