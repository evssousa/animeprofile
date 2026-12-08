// Emblema de nick: ícone numa pastilha escura (as cores claras mantêm contraste no tema claro).
import { ICONES_EMBLEMA } from "~/lib/visual";

export function EmblemaNick({ icone, tom, nome, tamanho = 18, animado = false }: { icone: string; tom?: string | null; nome: string; tamanho?: number; animado?: boolean }) {
  const Icone = ICONES_EMBLEMA[icone];
  if (!Icone) return null;
  const caixa = tamanho + 6;
  return (
    <span role="img" aria-label={`Emblema ${nome}`} title={nome} className={`grid shrink-0 place-items-center rounded-full bg-night ring-1 ring-white/10 ${animado ? "ap-emblema-animado" : ""}`} style={{ width: caixa, height: caixa }}>
      <Icone aria-hidden style={{ width: tamanho * 0.75, height: tamanho * 0.75, color: tom ?? "#f1f5f9" }} />
    </span>
  );
}
