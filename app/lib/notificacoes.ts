// Regras puras dos avisos (sino e /notificacoes): categoria, texto em destaque, AP à parte, data e agrupamento. Sem banco: vai para o navegador.
import { diaBR } from "~/lib/mundo/lacos";
import type { Relacao } from "~/lib/social/relacoes";

export type Aviso = {
  id: string;
  tipo: string;
  mensagem: string;
  link: string | null;
  lida: boolean;
  quando: string;
  /** Quem gerou o aviso. Falta nos do sistema, nos antigos sem registro e quando a conta saiu ou há bloqueio. */
  ator?: { nome: string; username: string; retrato: string | null; relacao: Relacao } | null;
  /** Capa do anime, do álbum ou da matéria, ou a arte da moldura ganha. */
  imagem?: string | null;
  /** O texto da resposta ao seu comentário. */
  fala?: string | null;
  anime?: { titulo: string; episodio: number } | null;
  /** Quanto do álbum já foi (0 a 100), nos avisos de "falta só uma". */
  progresso?: number | null;
};

export const CATEGORIAS = ["pessoas", "animes", "premios"] as const;
export type Categoria = (typeof CATEGORIAS)[number];
/** Começo do `type` de cada categoria (o servidor filtra por esta mesma lista). O resto só aparece em "Tudo". */
export const PREFIXOS: Record<Categoria, readonly string[]> = {
  pessoas: ["comentario_resposta", "post_comment", "blog_comment", "feed_", "seguiu:", "amigos:", "follow", "community_welcome", "room_gift", "room_message", "quarto_"],
  animes: ["anime_release", "anime_new_video"],
  premios: ["level_reward", "checkin", "album_", "missao_pronta", "conquista", "presente", "ranking_", "referral_reward", "streak_milestone", "welcome_chest"],
};
export const ehCategoria = (v: unknown): v is Categoria => CATEGORIAS.includes(v as Categoria);
export const categoriaDe = (tipo: string): Categoria | null => CATEGORIAS.find((c) => PREFIXOS[c].some((p) => tipo.startsWith(p))) ?? null;

const numero = (s: string) => Number(s.replace(/\./g, ""));

/** Tira o AP ganho do texto, para ele aparecer à parte. O que veio junto (XP, save) fica em `extra`; sem AP, o texto volta inteiro. */
export function separarPremio(mensagem: string): { texto: string; ap: number | null; extra: string | null } {
  const laco = /^(.+) \(\+([\d.]+) AP\)$/.exec(mensagem);
  if (laco) return { texto: laco[1], ap: numero(laco[2]), extra: null };
  const m = /^(.+?[!.]) (?:Você (?:recebeu|ganhou) |Bônus de )?\+([\d.]+) (?:AP Coins|AP|coins)\b(.*)$/s.exec(mensagem);
  if (!m) return { texto: mensagem, ap: null, extra: null };
  const extra = m[3].replace(/\.$/, "").split(" · ").map((x) => x.trim()).filter(Boolean).join(", ").replace(/^e /, "Também ganhou ");
  return { texto: m[1], ap: numero(m[2]), extra: extra || null };
}

export type Parte = { t: string; forte: boolean };
/** Divide o texto para pôr em negrito o nome de quem fez, o que está entre “aspas” (que saem) e a quantidade. */
export function partes(texto: string, nome?: string | null): Parte[] {
  const alvos = [nome ? nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : null, "“[^”]+”", "Nível \\d+", "\\d+ (?:episódios novos|pessoas|dias|figurinhas?|missões|missão)"].filter(Boolean);
  return texto
    .split(new RegExp(`(${alvos.join("|")})`))
    .filter(Boolean)
    .map((t, i, todas) => {
      const forte = new RegExp(`^(?:${alvos.join("|")})$`).test(t) && !(t === nome && todas.indexOf(t) !== i);
      return { t: t.startsWith("“") && forte ? t.slice(1, -1) : t, forte };
    });
}

/** Dias de calendário (Brasília) entre o aviso e agora. */
const diasAtras = (iso: string, agora: number) => Math.round((Date.parse(diaBR(new Date(agora))) - Date.parse(diaBR(new Date(iso)))) / 86_400_000);
export const ehHoje = (iso: string, agora: number) => diasAtras(iso, agora) === 0;
export const PERIODOS = ["Hoje", "Ontem", "Esta semana", "Antes"] as const;
export function periodoDe(iso: string, agora: number): (typeof PERIODOS)[number] {
  const d = diasAtras(iso, agora);
  return d < 1 ? "Hoje" : d < 2 ? "Ontem" : d < 7 ? "Esta semana" : "Antes";
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o });
const HORA = fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const SEMANA = fmt({ weekday: "long" });
const DATA = fmt({ day: "2-digit", month: "2-digit", year: "numeric" });
export const horaBR = (iso: string) => HORA.format(new Date(iso)).replace(":", "h");
export const diaDaSemana = (iso: string) => SEMANA.format(new Date(iso)).replace("-feira", "");

/** "há 4 min", "ontem, 21h12", "quarta", "02/11/2026". */
export function quandoFoi(iso: string, agora: number): string {
  const min = Math.max(0, Math.floor((agora - Date.parse(iso)) / 60_000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const d = diasAtras(iso, agora);
  if (d < 1) return `há ${Math.floor(min / 60)} h`;
  if (d < 2) return `ontem, ${horaBR(iso)}`;
  return d < 7 ? diaDaSemana(iso) : DATA.format(new Date(iso));
}

export type Grupo = { chave: string; ids: string[]; avisos: Aviso[]; lida: boolean };

/** Junta os episódios do dia, as visitas ao quarto do dia e os lembretes com o mesmo texto (sem pessoa nem prêmio). O grupo fica no lugar do mais novo. */
export function agrupar(avisos: Aviso[]): Grupo[] {
  const grupos = new Map<string, Aviso[]>();
  const vistos = new Set<string>();
  for (const a of avisos) {
    if (vistos.has(a.id)) continue;
    vistos.add(a.id);
    const dia = diaBR(new Date(a.quando));
    const chave = a.anime ? `ep:${dia}` : a.tipo.startsWith("quarto_interacao:") && a.ator ? `quarto:${dia}` : !a.ator && separarPremio(a.mensagem).ap == null ? `igual:${a.tipo}:${a.mensagem}` : a.id;
    grupos.set(chave, [...(grupos.get(chave) ?? []), a]);
  }
  return [...grupos].map(([chave, l]) => ({ chave, ids: l.map((a) => a.id), avisos: l, lida: l.every((a) => a.lida) }));
}

/** O texto de um grupo com mais de um aviso. */
export function textoDoGrupo(l: Aviso[]): string {
  if (l[0].anime) return `${l.length} episódios novos dos animes que você segue`;
  if (!l[0].tipo.startsWith("quarto_interacao:")) return l[0].mensagem;
  const nomes = [...new Set(l.map((a) => a.ator?.nome ?? ""))];
  if (nomes.length === 1) return `${nomes[0]} interagiu com você ${l.length} vezes no quarto`;
  return nomes.length === 2 ? `${nomes[0]} e “${nomes[1]}” passaram no seu quarto` : `${nomes[0]} e mais ${nomes.length - 1} pessoas passaram no seu quarto`;
}
