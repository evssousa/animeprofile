// Os itens novos do Quarto Otaku e as conferências deles, para os roteiros desta pasta e para o teste.
import { problemaDaRoupa } from "../../app/lib/mundo/avatar";
import { CATEGORIAS_MOVEL } from "../../app/lib/mundo/categorias";
import { MOVEIS_NOVOS, ROUPAS_NOVAS, type MovelNovo } from "../../app/lib/mundo/kit";
import { foraDoTamanho, lerModelo, triangulosEstimados } from "../../app/lib/mundo/modelo";
import { problemaDoTampo } from "../../app/lib/mundo/tampo";
export { triangulosEstimados };
export const moveis = MOVEIS_NOVOS;
export const roupas = ROUPAS_NOVAS;
export function conferirMovelNovo(k: MovelNovo): string | null {
  const m = lerModelo(JSON.stringify(k.model));
  if (!m.ok) return m.erro;
  if (!CATEGORIAS_MOVEL.some((c) => c.id === k.category)) return "categoria";
  if (k.model.partes.length > 40) return "partes";
  const t = triangulosEstimados(k.model.partes);
  if (t > 15000) return `triângulos ${t}`;
  return foraDoTamanho(k.model, k) ?? problemaDoTampo({ kind: "movel", placement: k.placement, category: k.category, w: k.w, d: k.d, h: k.h, surfaceH: k.surfaceH ?? null, surfaceCells: k.surfaceCells ?? null, small: Boolean(k.small) });
}
export function conferirRoupaNova(k: { model: MovelNovo["model"] }): string | null {
  const m = lerModelo(JSON.stringify(k.model));
  if (!m.ok) return m.erro;
  const t = triangulosEstimados(k.model.partes);
  return t > 6000 ? `triângulos ${t}` : problemaDaRoupa(k.model);
}
