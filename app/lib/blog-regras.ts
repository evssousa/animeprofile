// Regras do blog dos usuários (puras: valem no servidor e no navegador). docs/plano-blog-usuarios.md, seção 3.3.

/** Dono das categorias fixas do blog (migration 027). */
export const BLOG_SITE_OWNER = "00000000-0000-0000-0000-000000000000";

export const CATEGORIAS_BLOG = [
  { slug: "opiniao", nome: "Opinião" },
  { slug: "analise", nome: "Análise" },
  { slug: "review", nome: "Review" },
  { slug: "lista", nome: "Lista" },
  { slug: "teoria", nome: "Teoria" },
  { slug: "noticia-comentada", nome: "Notícia comentada" },
  { slug: "diario-otaku", nome: "Diário otaku" },
  { slug: "fanfic-e-criacao", nome: "Fanfic e criação" },
] as const;

export const REGRAS = {
  tituloMin: 10,
  tituloMax: 120,
  resumoMax: 300,
  palavrasMin: 150,
  tagsMax: 5,
  tagMax: 30,
  publicacoesPorDia: 3,
  rascunhosMax: 30,
  capaAviso: 800,
  capaIdeal: 1280,
} as const;

export type RascunhoBlog = {
  titulo: string;
  resumo?: string | null;
  html: string;
  categoria?: string | null; // slug da lista fixa
  tags?: string[];
  capaUrl?: string | null;
};

export type Pendencia = { campo: "titulo" | "resumo" | "texto" | "categoria" | "tags"; texto: string; bloqueia: boolean };

/** Texto puro do HTML (sem etiquetas, com espaços normais). */
export function textoDoHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export const contarPalavras = (html: string) => textoDoHtml(html).split(" ").filter(Boolean).length;

/** Nome de tag limpo: sem #, sem espaços repetidos, até o limite. Vazio se não sobrar nada. */
export function normalizarTag(nome: string): string {
  return nome.trim().replace(/^#+/, "").replace(/\s+/g, " ").trim().slice(0, REGRAS.tagMax);
}

/** Slug de uma tag ou do título: minúsculo, sem acento nem emoji, com hífens. */
export function slugDoTexto(t: string, max = 80): string {
  return t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

export const slugDoTitulo = (titulo: string) => slugDoTexto(titulo, 80) || "post";

/** Tags sem repetição (pelo slug), sem vazias, no máximo `tagsMax` mais uma (para o conferir acusar o excesso). */
export function tagsLimpas(tags: string[] | undefined): string[] {
  const vistos = new Set<string>();
  const out: string[] = [];
  for (const bruta of tags ?? []) {
    const n = normalizarTag(bruta);
    const s = slugDoTexto(n);
    if (!n || !s || vistos.has(s)) continue;
    vistos.add(s);
    out.push(n);
  }
  return out;
}

/** O que falta para publicar (as que `bloqueia` impedem; as outras são avisos). */
export function conferirPost(r: RascunhoBlog): Pendencia[] {
  const out: Pendencia[] = [];
  const titulo = r.titulo.trim();
  if (titulo.length < REGRAS.tituloMin) out.push({ campo: "titulo", texto: `O título precisa de pelo menos ${REGRAS.tituloMin} caracteres.`, bloqueia: true });
  if (titulo.length > REGRAS.tituloMax) out.push({ campo: "titulo", texto: `O título passa de ${REGRAS.tituloMax} caracteres.`, bloqueia: true });
  if ((r.resumo ?? "").trim().length > REGRAS.resumoMax) out.push({ campo: "resumo", texto: `O resumo passa de ${REGRAS.resumoMax} caracteres.`, bloqueia: true });
  const palavras = contarPalavras(r.html);
  if (palavras < REGRAS.palavrasMin) out.push({ campo: "texto", texto: `O texto precisa de pelo menos ${REGRAS.palavrasMin} palavras (tem ${palavras}).`, bloqueia: true });
  if (!r.categoria || !CATEGORIAS_BLOG.some((c) => c.slug === r.categoria)) out.push({ campo: "categoria", texto: "Escolha uma categoria.", bloqueia: true });
  const tags = tagsLimpas(r.tags);
  if (tags.length > REGRAS.tagsMax) out.push({ campo: "tags", texto: `Use no máximo ${REGRAS.tagsMax} tags.`, bloqueia: true });
  if (!(r.resumo ?? "").trim()) out.push({ campo: "resumo", texto: "Sem resumo, o começo do texto aparece nas listas.", bloqueia: false });
  return out;
}

/** Nota de qualidade de 0 a 100 (porta do analyzeBlogPost do site antigo, sem palavra-chave). */
export function qualidade(html: string, resumo: string | null | undefined, capa: string | null | undefined): number {
  const palavras = contarPalavras(html);
  let nota = 0;
  // palavras: até 40 (150 = 10, 400 = 25, 800 ou mais = 40)
  if (palavras >= 800) nota += 40;
  else if (palavras >= 400) nota += 25 + Math.round(((palavras - 400) / 400) * 15);
  else if (palavras >= 150) nota += 10 + Math.round(((palavras - 150) / 250) * 15);
  else nota += Math.round((palavras / 150) * 10);
  if (/<h[23][\s>]/i.test(html)) nota += 15; // intertítulos
  if (/<img[\s>]/i.test(html) || capa) nota += 15; // imagem no texto ou capa
  if (/href="(https?:\/\/(www\.)?animeprofile\.com\.br)?\//i.test(html)) nota += 10; // link interno
  if ((resumo ?? "").trim()) nota += 10;
  // parágrafos curtos (até 80 palavras): proporção dos parágrafos que respeitam
  const paragrafos = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => contarPalavras(m[1]));
  if (paragrafos.length) nota += Math.round((paragrafos.filter((n) => n <= 80).length / paragrafos.length) * 10);
  return Math.max(0, Math.min(100, nota));
}

// ---- leitor (fatia F): estado de quem lê e motivos de denúncia (compartilhados com o navegador) ----

export type EstadoLeitor = { curtiu: boolean; salvou: boolean; segue: boolean; ehAutor: boolean; denunciou: boolean; curtidas: number; salvos: number; seguidores: number };

export const MOTIVOS_DENUNCIA = ["ofensivo", "menor", "spam", "copia", "outro"] as const;
export const ROTULO_DENUNCIA: Record<(typeof MOTIVOS_DENUNCIA)[number], string> = { ofensivo: "Ofensivo ou ódio", menor: "Risco a menor de idade", spam: "Spam ou propaganda", copia: "Cópia de outro autor", outro: "Outro" };
