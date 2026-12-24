// Capa principal de uma área grande (destaque da home, topo da matéria): no celular baixa a versão de 960 px; no resto, a original.
import type { CSSProperties } from "react";
import { mini } from "~/lib/images";

/** `borrada`: a capa aparece só como fundo desfocado, então no celular basta a de 320 px. */
export function CapaGrande({ src, className, style, borrada = false }: { src: string; className: string; style?: CSSProperties; borrada?: boolean }) {
  return (
    <picture className="contents">
      <source media="(max-width: 639px)" srcSet={mini(src, borrada ? 320 : 960)} />
      <img src={src} alt="" fetchPriority="high" decoding="async" className={className} style={style} />
    </picture>
  );
}
