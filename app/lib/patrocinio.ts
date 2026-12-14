// Matéria patrocinada: regras puras usadas pela página da matéria (docs/plano-anuncie.md, Tela 4).

const INTERNO = /^https?:\/\/(www\.)?animeprofile\.com\.br(?![^/?#:])/i;

/** Todo link externo do corpo pago leva rel="sponsored" (exigência do Google). Os do próprio site ficam como estão. */
export function marcarLinksPatrocinados(html: string): string {
  return html.replace(/<a\b([^>]*)>/gi, (tag, attrs: string) => {
    const href = /\shref\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? "";
    if (!/^(https?:)?\/\//i.test(href) || INTERNO.test(href)) return tag;
    return `<a${attrs.replace(/\srel\s*=\s*"[^"]*"/i, "")} rel="sponsored noopener noreferrer">`;
  });
}
