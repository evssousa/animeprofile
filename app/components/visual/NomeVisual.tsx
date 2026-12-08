// Nome da pessoa com a cor e os emblemas que ela usa. Sem visual, é só o nome.
import { estiloCor } from "~/lib/visual";
import type { VisualConta } from "~/server/loja/visual.server";
import { EmblemaNick } from "./EmblemaNick";

export type VisualNome = Pick<VisualConta, "cor" | "emblema" | "especiais">;

export function NomeVisual({ nome, visual, className = "", tamanhoEmblema = 18 }: { nome: string; visual?: Partial<VisualNome> | null; className?: string; tamanhoEmblema?: number }) {
  const cor = visual?.cor ? estiloCor(visual.cor.cor, visual.cor.corClara) : null;
  const especiais = visual?.especiais ?? [];
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <span className={`truncate ${className} ${cor?.className ?? ""}`} style={cor?.style}>
        {nome}
      </span>
      {visual?.emblema && <EmblemaNick {...visual.emblema} tamanho={tamanhoEmblema} />}
      {especiais.map((e) =>
        e.imagem ? <img key={e.nome} src={e.imagem} alt={e.nome} title={e.nome} loading="lazy" style={{ width: tamanhoEmblema, height: tamanhoEmblema }} className="shrink-0 rounded object-contain" /> : null,
      )}
    </span>
  );
}
