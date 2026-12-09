// Título da pessoa: frase curta numa pílula escura, no tom do item. O texto vem do catálogo (nunca de formulário) e sai como texto do React.
import { TONS_TITULO, ehTomTitulo } from "~/lib/visual-registro";

export function TituloPerfil({ texto, tom, raro = false, tamanho = "perfil", className = "" }: { texto: string; tom: string; raro?: boolean; tamanho?: "perfil" | "comentario"; className?: string }) {
  const cor = ehTomTitulo(tom) ? TONS_TITULO[tom] : TONS_TITULO.neutro;
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full bg-night px-2.5 py-0.5 font-bold ring-1 ${raro ? "ring-transparent" : "ring-white/10"} ${tamanho === "perfil" ? "text-[0.8rem]" : "text-[0.7rem]"} ${className}`}
      style={raro ? { color: cor, boxShadow: `0 0 0 1px ${cor}80` } : { color: cor }}
    >
      <span className="truncate">{texto}</span>
    </span>
  );
}
