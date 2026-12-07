// Redes do perfil (puro). A pessoa digita só o @/usuário; o site monta o link, nunca aceita URL livre (sem spam, sem phishing).
export type RedeId = "instagram" | "x" | "tiktok" | "youtube" | "twitch" | "discord" | "myanimelist" | "anilist";
export type LinkRede = { rede: RedeId; usuario: string };

export const REDES: { id: RedeId; nome: string; prefixo: string; url: ((u: string) => string) | null; regex: RegExp; dica: string }[] = [
  { id: "instagram", nome: "Instagram", prefixo: "instagram.com/", url: (u) => `https://instagram.com/${u}`, regex: /^[A-Za-z0-9._]{1,30}$/, dica: "letras, números, ponto e _" },
  { id: "x", nome: "X (Twitter)", prefixo: "x.com/", url: (u) => `https://x.com/${u}`, regex: /^[A-Za-z0-9_]{1,15}$/, dica: "letras, números e _ (até 15)" },
  { id: "tiktok", nome: "TikTok", prefixo: "tiktok.com/@", url: (u) => `https://www.tiktok.com/@${u}`, regex: /^[A-Za-z0-9._]{2,24}$/, dica: "letras, números, ponto e _" },
  { id: "youtube", nome: "YouTube", prefixo: "youtube.com/@", url: (u) => `https://www.youtube.com/@${u}`, regex: /^[A-Za-z0-9._-]{3,30}$/, dica: "o nome do canal depois do @" },
  { id: "twitch", nome: "Twitch", prefixo: "twitch.tv/", url: (u) => `https://www.twitch.tv/${u}`, regex: /^[A-Za-z0-9_]{4,25}$/, dica: "letras, números e _" },
  { id: "discord", nome: "Discord", prefixo: "", url: null, regex: /^[a-z0-9._]{2,32}$/, dica: "seu usuário (só texto, sem link)" },
  { id: "myanimelist", nome: "MyAnimeList", prefixo: "myanimelist.net/profile/", url: (u) => `https://myanimelist.net/profile/${u}`, regex: /^[A-Za-z0-9_-]{2,16}$/, dica: "seu nome no MAL" },
  { id: "anilist", nome: "AniList", prefixo: "anilist.co/user/", url: (u) => `https://anilist.co/user/${u}`, regex: /^[A-Za-z0-9_]{2,20}$/, dica: "seu nome no AniList" },
];
export const MAX_REDES = 5;
const porId = new Map(REDES.map((r) => [r.id, r]));

export const limparUsuario = (u: string) => u.trim().replace(/^@/, "");

export type ResultadoRedes = { ok: true; valor: LinkRede[] } | { ok: false; erro: string };

/** Valida a lista inteira (vinda do navegador como JSON): catálogo, regex, sem repetir a rede, até 5. */
export function validarRedes(bruto: unknown): ResultadoRedes {
  if (bruto == null || bruto === "") return { ok: true, valor: [] };
  if (!Array.isArray(bruto)) return { ok: false, erro: "Redes inválidas." };
  const out: LinkRede[] = [];
  for (const x of bruto) {
    const rede = porId.get((x as { rede?: RedeId })?.rede as RedeId);
    const usuario = limparUsuario(String((x as { usuario?: unknown })?.usuario ?? ""));
    if (!rede) return { ok: false, erro: "Rede desconhecida." };
    if (!usuario) continue; // linha vazia: ignora
    if (!rede.regex.test(usuario)) return { ok: false, erro: `${rede.nome}: usuário inválido (${rede.dica}).` };
    if (out.some((o) => o.rede === rede.id)) return { ok: false, erro: `${rede.nome} aparece duas vezes.` };
    out.push({ rede: rede.id, usuario: rede.id === "discord" ? usuario.toLowerCase() : usuario });
  }
  if (out.length > MAX_REDES) return { ok: false, erro: `Até ${MAX_REDES} redes.` };
  return { ok: true, valor: out };
}

/** Texto do banco → lista (ignora lixo). */
export function lerRedes(texto: string | null | undefined): LinkRede[] {
  if (!texto) return [];
  try {
    const r = validarRedes(JSON.parse(texto));
    return r.ok ? r.valor : [];
  } catch {
    return [];
  }
}

/** Para o perfil público: nome, usuário e o link montado pelo site (null no Discord). */
export function redesPublicas(lista: LinkRede[]) {
  return lista.flatMap((l) => {
    const r = porId.get(l.rede);
    return r ? [{ rede: r.id, nome: r.nome, usuario: l.usuario, url: r.url ? r.url(encodeURIComponent(l.usuario)) : null }] : [];
  });
}
