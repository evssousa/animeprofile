// DO SITE: HTML da matéria → blocos. Fica fora: spoiler (<details>), a linha "Fonte:" e chamadas "Leia também".
import { parseHTML } from "linkedom";
import type { Block } from "./blocos";

const YT = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:[^"'\s]*&)?v=|shorts\/)|youtu\.be\/)([\w-]{11})/;
const FORA = /^(fontes?\s*:|leia (também|mais))/i;
const PULAR = new Set(["DETAILS", "SCRIPT", "STYLE", "TABLE", "FORM", "ASIDE"]);
const limpo = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

export function htmlParaBlocos(html: string): Block[] {
  const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`);
  const out: Block[] = [];
  const midia = (el: Element) => {
    for (const i of el.querySelectorAll("img")) {
      const src = i.getAttribute("src");
      const credito = limpo(i.closest("figure")?.querySelector("figcaption")?.textContent);
      if (src && !src.startsWith("data:")) out.push({ type: "img", src, alt: limpo(i.getAttribute("alt")), ...(credito ? { credit: credito } : {}) });
    }
    for (const f of el.querySelectorAll("iframe")) video(f);
  };
  const video = (f: Element) => {
    const id = YT.exec(f.getAttribute("src") ?? "")?.[1];
    if (id) out.push({ type: "video", youtubeId: id, title: limpo(f.getAttribute("title")) });
  };
  const andar = (pai: Element) => {
    for (const el of Array.from(pai.children)) {
      const tag = el.tagName.toUpperCase();
      if (PULAR.has(tag)) continue;
      const texto = limpo(el.textContent);
      if (tag === "IFRAME") video(el);
      else if (tag === "IMG") midia({ querySelectorAll: (s: string) => (s === "img" ? [el] : []) } as unknown as Element);
      else if (tag === "P") {
        if (texto && !FORA.test(texto)) out.push({ type: "p", text: texto });
        midia(el);
      } else if (tag === "H2") texto && out.push({ type: "h2", text: texto });
      else if (tag === "H3" || tag === "H4") texto && out.push({ type: "h3", text: texto });
      else if (tag === "UL" || tag === "OL") {
        const items = Array.from(el.children).map((li) => limpo(li.textContent)).filter(Boolean);
        if (items.length) out.push({ type: "ul", items });
      } else if (tag === "BLOCKQUOTE") texto && out.push({ type: "quote", text: texto });
      else if (tag === "FIGURE") midia(el);
      else andar(el);
    }
  };
  andar(document.body as unknown as Element);
  return out;
}
