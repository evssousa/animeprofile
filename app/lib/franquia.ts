// O nome da obra sem temporada, parte nem subtítulo: "Black Clover 2nd Season" e "Black Clover" são o mesmo gosto.
// Serve para achar quem ama a mesma obra e para não repetir a mesma obra na escolha de animes.
const FIM = /\s+(?:(?:the\s+)?(?:final\s+)?season(?:\s+\d+)?|\d+(?:st|nd|rd|th)\s+season|part\s+\d+|[ivx]{2,4}|\d{1,2})$/i;

export function franquia(titulo: string): string {
  let t = titulo.split(/: | - | \(/)[0]!.trim();
  for (let antes = ""; antes !== t; ) {
    antes = t;
    t = t.replace(FIM, "").trim();
  }
  return t.length >= 3 ? t : titulo.trim();
}

export const chaveFranquia = (titulo: string) => franquia(titulo).normalize("NFKC").toLowerCase();

/** Fica só com o primeiro de cada obra, na ordem recebida. */
export function umPorObra<T>(lista: T[], titulo: (x: T) => string, max: number): T[] {
  const vistas: string[] = [];
  const out: T[] = [];
  for (const x of lista) {
    if (out.length >= max) break;
    const c = chaveFranquia(titulo(x));
    if (vistas.includes(c)) continue;
    vistas.push(c);
    out.push(x);
  }
  return out;
}
