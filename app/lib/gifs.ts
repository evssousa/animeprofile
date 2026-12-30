// GIFs do Klipy. A busca sai direto do navegador (os termos do Klipy não deixam o nosso servidor buscar no lugar da pessoa) e o
// servidor só aceita guardar endereço de imagem que seja do próprio Klipy. docs/plano-mensagens.md.
export type Gif = { id: string; titulo: string; previa: string; url: string };

const DO_KLIPY = /^https:\/\/static\d?\.klipy\.com\/[^\s"'<>]+$/;
export const gifDoKlipy = (u: string) => u.length <= 500 && DO_KLIPY.test(u);

/** Sem nada digitado, mostra anime; o que a pessoa digita também fica no assunto. */
export function enderecoGifs(chave: string, busca: string, pagina: number, quem: string) {
  const p = new URLSearchParams({ q: busca.trim() ? `${busca.trim()} anime` : "anime", page: String(pagina), per_page: "24", customer_id: quem, locale: "pt_BR", content_filter: "high" });
  return `https://api.klipy.com/api/v1/${encodeURIComponent(chave)}/gifs/search?${p}`;
}

type Arquivo = Record<string, Record<string, { url?: string }> | undefined>;
const primeiro = (f: Arquivo, tamanhos: string[], formatos: string[]) => {
  for (const t of tamanhos) for (const fm of formatos) if (f[t]?.[fm]?.url) return f[t]![fm]!.url!;
  return null;
};

/** Lê a resposta do Klipy, na ordem em que veio. Item sem imagem utilizável fica de fora. */
export function lerGifs(corpo: unknown): { itens: Gif[]; temMais: boolean } | null {
  const c = corpo as { result?: boolean; data?: { data?: { id?: unknown; slug?: string; title?: string; file?: Arquivo }[]; has_next?: boolean } };
  if (!c?.result || !Array.isArray(c.data?.data)) return null;
  const itens = c.data.data.flatMap((i) => {
    const previa = primeiro(i.file ?? {}, ["sm", "md", "xs"], ["webp", "gif"]);
    const url = primeiro(i.file ?? {}, ["md", "sm", "hd"], ["webp", "gif"]);
    return previa && url && gifDoKlipy(previa) && gifDoKlipy(url) ? [{ id: String(i.id ?? i.slug ?? url), titulo: i.title || "GIF", previa, url }] : [];
  });
  return { itens, temMais: Boolean(c.data.has_next) };
}
