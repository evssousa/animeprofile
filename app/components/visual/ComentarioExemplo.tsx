// Exemplo de comentário (avatar, nome e texto) com o estilo em prova: o que a Loja mostra ao tocar num estilo.
import { Avatar } from "~/components/sidebar";
import { estiloComentario, type EstiloComentario } from "./estilo-comentario";
import { NomeVisual, type VisualNome } from "./NomeVisual";

export function ComentarioExemplo({ avatar, nome, visual, estilo, texto = "Esse episódio foi incrível!" }: { avatar?: string | null; nome: string; visual?: Partial<VisualNome> | null; estilo?: EstiloComentario | null; texto?: string }) {
  const e = estiloComentario(estilo);
  return (
    <div className={`flex gap-2.5 ${e?.className ?? ""}`} style={e?.style}>
      <Avatar src={avatar ?? null} name={nome} size="size-7" />
      <div className="min-w-0 text-left">
        <p className="text-[0.8rem] font-bold">
          <NomeVisual nome={nome} visual={visual} tamanhoEmblema={12} />
        </p>
        <p className="text-[0.85rem] leading-snug [overflow-wrap:anywhere]">{texto}</p>
      </div>
    </div>
  );
}
