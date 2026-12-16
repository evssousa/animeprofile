// Corpo da matéria patrocinada [SITE]: o texto do cliente vira blocos (mesmo formato do respawnou) e os blocos viram o
// HTML de posts.content_html. O resultado ainda passa por sanitizePostHtml antes de gravar.
//
//   Parágrafos separados por linha em branco.  ## Intertítulo  ### Subtítulo  - item de lista  > citação
//   **negrito**  *itálico*  [texto](url)

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "img"; src: string; alt: string; width?: number; height?: number; credit?: string; align?: "full" | "left" | "middle" | "right" }
  | { type: "video"; youtubeId: string; title: string };

const IMG = /^!\[([^\]]*)\]\((\S+)(?:\s+"([^"]*)")?\)(?:\s*=(\d+)x(\d+))?$/;
const VIDEO = /^@video\(([A-Za-z0-9_-]{11})\)\s*(.*)$/;

export function textToBlocks(text: string): Block[] {
  const out: Block[] = [];
  const chunks = text.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean);
  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((l) => l.trim());
    if (lines.every((l) => /^[-*]\s+/.test(l))) {
      out.push({ type: "ul", items: lines.map((l) => l.replace(/^[-*]\s+/, "")) });
      continue;
    }
    const one = lines.join(" ");
    let m: RegExpMatchArray | null;
    if (one.startsWith("### ")) out.push({ type: "h3", text: one.slice(4).trim() });
    else if (one.startsWith("## ")) out.push({ type: "h2", text: one.slice(3).trim() });
    else if (one.startsWith("> ")) out.push({ type: "quote", text: one.replace(/^>\s*/, "").replace(/\s+>\s+/g, " ") });
    else if ((m = one.match(IMG)))
      out.push({
        type: "img",
        alt: m[1],
        src: m[2],
        ...(m[3] ? { credit: m[3] } : {}),
        ...(m[4] ? { width: Number(m[4]), height: Number(m[5]) } : {}),
      });
    else if ((m = one.match(VIDEO))) out.push({ type: "video", youtubeId: m[1], title: m[2] || "Vídeo" });
    else out.push({ type: "p", text: one });
  }
  return out;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Texto de um bloco → HTML: escapa tudo e só então aplica link, negrito e itálico. */
function emLinha(texto: string): string {
  // Os links saem primeiro e voltam no fim, para um "*" no endereço não virar itálico.
  const links: string[] = [];
  const marcado = esc(texto.replace(/\u0000/g, "")).replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (_, rotulo: string, url: string) => {
    links.push(`<a href="${url}">${rotulo}</a>`);
    return `\u0000${links.length - 1}\u0000`;
  });
  return marcado
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => links[Number(i)] ?? "");
}

function blocoParaHtml(b: Block): string {
  switch (b.type) {
    case "p":
      return `<p>${emLinha(b.text)}</p>`;
    case "h2":
    case "h3":
      return `<${b.type}>${emLinha(b.text)}</${b.type}>`;
    case "ul":
      return `<ul>${b.items.map((i) => `<li>${emLinha(i)}</li>`).join("")}</ul>`;
    case "quote":
      return `<blockquote><p>${emLinha(b.text)}</p></blockquote>`;
    case "img": {
      const medidas = b.width && b.height ? ` width="${b.width}" height="${b.height}"` : "";
      const credito = b.credit ? `<figcaption>${esc(b.credit)}</figcaption>` : "";
      const lado = b.align ? ` data-align="${b.align}"` : "";
      return `<figure${lado}><img src="${esc(b.src)}" alt="${esc(b.alt)}"${medidas} loading="lazy">${credito}</figure>`;
    }
    case "video":
      return `<div class="aspect-video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(b.youtubeId)}" title="${esc(b.title)}" loading="lazy" allowfullscreen></iframe></div>`;
  }
}

export const blocosParaHtml = (blocos: Block[]) => blocos.map(blocoParaHtml).join("\n");
