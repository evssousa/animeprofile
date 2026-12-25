// A capa aparece inteira no topo da matéria. Quando o texto traz a mesma imagem, ela sai dele (senão a foto apareceria duas vezes
// seguidas) e a legenda, se houver, passa para baixo da capa.
export function tirarCapaRepetida(html: string, capa: string | null): { html: string; legenda: string | null } {
  if (!capa || !html.includes(capa)) return { html, legenda: null };
  const blocos = html.matchAll(/<figure\b[^>]*>(?:(?!<\/figure>)[\s\S])*<\/figure>|<p>\s*<img\b[^>]*>\s*<\/p>/gi);
  for (const m of blocos) {
    const imagens = m[0].match(/<img\b[^>]*>/gi) ?? [];
    if (imagens.length !== 1 || !imagens[0].includes(`src="${capa}"`)) continue;
    const legenda = m[0].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1].replace(/<[^>]+>/g, "").trim();
    return { html: (html.slice(0, m.index) + html.slice(m.index + m[0].length)).trim(), legenda: legenda || null };
  }
  return { html, legenda: null };
}
