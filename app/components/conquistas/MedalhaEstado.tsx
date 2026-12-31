// A medalha da página /conquistas em três estados: ganha (metal), próxima (contorno que vai enchendo) e distante (apagada).
import { Trophy } from "lucide-react";
import { BORDA, ICONES, Medalha, METAL } from "~/components/perfil/Conquistas";
import { parte, type MedalhaVista } from "~/lib/perfil/trilhas";

const VOLTA = 2 * Math.PI * 44;

/** O selo desenhado uma vez só na página; as medalhas apontam para ele (são mais de 40). */
export const Selo = () => <svg aria-hidden className="absolute size-0"><defs><path id="selo-medalha" d={BORDA} /></defs></svg>;

/** `aberta`: mostra o contorno mesmo se ela estiver distante (na janela de detalhe). */
export function MedalhaEstado({ m, aberta = false, className = "" }: { m: Pick<MedalhaVista, "raridade" | "icone" | "estado" | "valor" | "meta">; aberta?: boolean; className?: string }) {
  if (m.estado === "tem") return <Medalha c={{ raridade: m.raridade, icone: m.icone, imagem: null }} className={`block ${className}`} />;
  const [, metal, sombra] = METAL[m.raridade];
  const Icone = ICONES[m.icone ?? ""] ?? Trophy;
  const p = parte(m);
  const contorno = aberta || m.estado !== "longe";
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`block aspect-square ${className}`}>
      <use href="#selo-medalha" className="fill-[#e6e0e0] dark:fill-[#2c2a2b]" />
      {contorno && (
        <>
          {p > 0 && <circle cx="50" cy="50" r="44" fill="none" stroke={metal} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${VOLTA * p} ${VOLTA}`} transform="rotate(-90 50 50)" />}
          <circle cx="50" cy="50" r="35" className="fill-surface" />
        </>
      )}
      <g style={{ "--claro": sombra, "--escuro": metal } as React.CSSProperties} className={contorno ? "text-(--claro) dark:text-(--escuro)" : "text-[#8b7f80] dark:text-[#8a8385]"}>
        <Icone x={27} y={27} width={46} height={46} />
      </g>
    </svg>
  );
}
