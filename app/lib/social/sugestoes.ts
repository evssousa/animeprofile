// "Pessoas para conhecer" (docs/plano-quarto-amizades-retorno.md, fatia 6). Puro: junta as fontes na ordem, sem repetir.

export const MAX_SUGESTOES = 12;
export type Sugestao = { id: string; nome: string; username: string; /** Rosto do boneco (Quarto Otaku); sem ele, a foto. */ retrato: string | null; /** Foto de perfil; sem ela, o boneco. */ foto?: string | null; motivo: string };

/** A primeira fonte que trouxer a pessoa decide o motivo mostrado. */
export function juntarSugestoes(fontes: Sugestao[][], max = MAX_SUGESTOES): Sugestao[] {
  const vistos = new Set<string>();
  const out: Sugestao[] = [];
  for (const fonte of fontes) {
    for (const s of fonte) {
      if (out.length >= max) return out;
      if (vistos.has(s.id)) continue;
      vistos.add(s.id);
      out.push(s);
    }
  }
  return out;
}
