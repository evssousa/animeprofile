// Nome da pessoa com a cor e os emblemas que ela usa. Sem visual, é só o nome.
import { estiloCor } from "~/lib/visual";
import type { VisualConta } from "~/server/loja/visual.server";
import { EmblemaNick } from "./EmblemaNick";
import { GlifoEmblema } from "./GlifoEmblema";

export type VisualNome = Pick<VisualConta, "cor" | "emblema" | "especiais">;

export function NomeVisual({ nome, visual, className = "", tamanhoEmblema = 18, empilhar = false }: { nome: string; visual?: Partial<VisualNome> | null; className?: string; tamanhoEmblema?: number; /** No celular, os emblemas descem para baixo do nome (lugar estreito). */ empilhar?: boolean }) {
  const cor = visual?.cor ? estiloCor(visual.cor.cor, visual.cor.corClara) : null;
  const especiais = visual?.especiais ?? [];
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${empilhar ? "max-sm:w-full max-sm:flex-wrap max-sm:justify-center max-sm:gap-y-1" : ""}`}>
      <span className={`truncate ${empilhar ? "max-sm:w-full" : ""} ${className} ${cor?.className ?? ""}`} style={cor?.style}>
        {nome}
      </span>
      {visual?.emblema && <EmblemaNick {...visual.emblema} tamanho={tamanhoEmblema} />}
      {especiais.map((e) => (
        <GlifoEmblema key={e.nome} imagem={e.imagem} emoji={e.emoji} nome={e.nome} tamanho={tamanhoEmblema} />
      ))}
    </span>
  );
}
