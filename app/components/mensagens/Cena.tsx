// Cena vazia das Mensagens: dois bonecos lado a lado, um título e o que fazer.
import type { ReactNode } from "react";

const PADRAO = "/mundo/boneco-padrao.webp";

export function Cena({ bonecos, titulo, texto, children }: { bonecos: [string | null, string | null]; titulo: string; texto: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-2 text-center">
      <div className="flex items-end justify-center gap-4" aria-hidden>
        {bonecos.map((b, i) => (
          <img key={i} src={b ?? PADRAO} alt="" className={`h-36 w-auto max-w-[7.5rem] object-contain ${i === 1 ? "-scale-x-100" : ""}`} />
        ))}
      </div>
      <h2 className="mt-2 font-display text-xl font-bold">{titulo}</h2>
      <p className="max-w-sm text-ink-soft text-pretty">{texto}</p>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
