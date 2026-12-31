// Dados da página /conquistas: o que dá para ganhar hoje, quanto falta para a pessoa e os emblemas de data. Só lê: quem entrega é a
// rotina (entrega-conquistas.server.ts), e as contagens são as mesmas dela. docs/plano-conquistas.md.
import { diaBR } from "~/lib/mundo/lacos";
import { sistemaDaConquista, TIPOS_OCULTOS, type ConquistaPerfil } from "~/lib/perfil/conquistas";
import { proximaJanela, type EventoCalendario } from "~/lib/perfil/eventos";
import { ACAO_AVULSA, acaoDoEvento, comoGanhar, escolherPerto, estados, textosDoEvento, TRILHAS, type EmblemaVisto, type MedalhaVista, type TrilhaVista } from "~/lib/perfil/trilhas";
import { RARITIES, type Rarity } from "~/lib/stickers";
import { iso, query } from "../db.server";
import { sistemasPublicos } from "../sistemas/sistemas.server";
import { conquistasDoPerfil } from "./conquistas.server";
import { ACOES_EVENTO, CONTADORES } from "./entrega-conquistas.server";

export type PaginaConquistas = {
  trilhas: TrilhaVista[];
  emblemas: EmblemaVisto[];
  /** O próximo emblema de data que a pessoa ainda não tem. */
  destaque: EmblemaVisto | null;
  perto: { comeco: boolean; medalhas: MedalhaVista[] };
  /** Só as que dá para ganhar (relíquias não entram). */
  total: { raridade: Rarity; tem: number; todas: number }[];
  /** As que a pessoa pode pôr no perfil. */
  escolha: ConquistaPerfil[];
};

type Linha = { id: string; name: string; description: string | null; rarity: string; icon: string | null; image_url: string | null; requirement_type: string | null; requirement_value: number; disponivel: number };

export async function paginaConquistas(userId: string | null, agora = new Date()): Promise<PaginaConquistas> {
  const abertos = new Set<string>(await sistemasPublicos());
  const [linhas, calendario, minhas, doPerfil] = await Promise.all([
    query<Linha>(
      `SELECT id, name, description, rarity, icon, image_url, requirement_type, requirement_value,
              ((available_from IS NULL OR available_from <= UTC_TIMESTAMP(3)) AND (available_until IS NULL OR available_until > UTC_TIMESTAMP(3))) AS disponivel
         FROM achievements WHERE is_secret = 0 AND (requirement_type IS NULL OR requirement_type NOT IN (${TIPOS_OCULTOS.map(() => "?").join(",")}))
        ORDER BY requirement_value, name`,
      [...TIPOS_OCULTOS],
    ),
    query<EventoCalendario>("SELECT slug, start_month, start_day, end_month, end_day, activity, threshold FROM event_achievement_calendar"),
    userId ? query<{ a: string; q: string }>("SELECT achievement_id a, earned_at q FROM user_achievements WHERE user_id = ?", [userId]) : [],
    userId ? conquistasDoPerfil(userId) : [],
  ]);
  const ganhas = new Map(minhas.map((m) => [m.a, iso(String(m.q))]));
  const aberta = (tipo: string | null) => {
    const s = sistemaDaConquista(tipo);
    return !s || abertos.has(s);
  };
  const catalogo = linhas.filter((l) => aberta(l.requirement_type));
  const raridade = (l: Linha): Rarity => ((RARITIES as readonly string[]).includes(l.rarity) ? (l.rarity as Rarity) : "comum");
  const daParaGanhar = (l: Linha) => Boolean(Number(l.disponivel) && l.requirement_type && CONTADORES[l.requirement_type] && Number(l.requirement_value) >= 1);

  // ---- medalhas ----
  const medalhas = catalogo.filter((l) => !l.requirement_type?.startsWith("event:") && (daParaGanhar(l) || ganhas.has(l.id)));
  const tipos = [...new Set(medalhas.filter(daParaGanhar).map((l) => l.requirement_type!))];
  const valores = new Map(userId ? await Promise.all(tipos.map(async (t) => [t, (await CONTADORES[t](userId)).get(userId) ?? 0] as const)) : []);
  const valorDe = (tipo: string | null) => valores.get(tipo ?? "") ?? 0;

  const montar = (ls: Linha[], t: (typeof TRILHAS)[number] | null): MedalhaVista[] => {
    const est = estados(ls.map((l) => ({ tem: ganhas.has(l.id), valor: valorDe(l.requirement_type), meta: Number(l.requirement_value) })), !t);
    return ls.map((l, i) => {
      const tipo = l.requirement_type ?? "";
      const reliquia = !daParaGanhar(l);
      const texto = l.description?.trim() ?? "";
      return {
        id: l.id, nome: l.name, como: reliquia ? texto : comoGanhar(tipo, Number(l.requirement_value), texto), raridade: raridade(l), icone: l.icon, tipo,
        meta: Number(l.requirement_value), valor: valorDe(tipo), estado: est[i], ganhaEm: ganhas.get(l.id) ?? null, reliquia,
        acao: reliquia ? null : t ? t.acao : (ACAO_AVULSA[tipo] ?? null),
      };
    });
  };
  const trilhas: TrilhaVista[] = TRILHAS.flatMap((t) => {
    const ls = medalhas.filter((l) => l.requirement_type && t.tipos.includes(l.requirement_type) && daParaGanhar(l));
    if (!ls.length) return [];
    ls.sort((a, b) => t.tipos.indexOf(a.requirement_type!) - t.tipos.indexOf(b.requirement_type!) || Number(a.requirement_value) - Number(b.requirement_value));
    const v = valorDe(t.tipos[0]);
    const resumo = !userId ? `${ls.length} ${ls.length === 1 ? "medalha" : "medalhas"}` : t.id === "nivel" ? `Você está no nível ${v || 1}` : `${v.toLocaleString("pt-BR")} ${v === 1 ? t.um : t.muitos}`;
    return [{ id: t.id, titulo: t.titulo, resumo, medalhas: montar(ls, t) }];
  });
  const usadas = new Set(trilhas.flatMap((t) => t.medalhas.map((m) => m.id)));
  // As que dá para ganhar primeiro; relíquias no fim.
  const soltas = medalhas.filter((l) => !usadas.has(l.id)).sort((a, b) => Number(daParaGanhar(b)) - Number(daParaGanhar(a)));
  if (soltas.length) trilhas.push({ id: "avulsas", titulo: "Avulsas", resumo: "Cada uma por um caminho diferente", medalhas: montar(soltas, null) });

  const todas = trilhas.flatMap((t) => t.medalhas).filter((m) => !m.reliquia);

  // ---- emblemas de data ----
  const hoje = diaBR(agora);
  const emblemas = (
    await Promise.all(
      catalogo.filter((l) => l.requirement_type?.startsWith("event:")).map(async (l): Promise<EmblemaVisto | null> => {
        const tem = ganhas.has(l.id);
        const e = calendario.find((x) => x.slug === l.requirement_type!.slice(6));
        const contar = e && ACOES_EVENTO[e.activity];
        if (!e || !contar || !Number(l.disponivel)) {
          return tem ? { id: l.id, nome: l.name, como: l.description?.trim() ?? "", imagem: l.image_url, data: "", quando: "", em: null, tem, valor: 0, meta: 1, acao: null } : null;
        }
        const j = proximaJanela(e, hoje);
        const meta = Number(e.threshold);
        const textos = textosDoEvento(j, hoje, e.activity, meta);
        const valor = userId && !tem && textos.em === 0 ? ((await contar(j, userId)).get(userId) ?? 0) : 0;
        return { id: l.id, nome: l.name, imagem: l.image_url, tem, valor, meta, acao: acaoDoEvento(e.activity), ...textos };
      }),
    )
  )
    .filter((e) => e !== null)
    .sort((a, b) => (a.em ?? 999) - (b.em ?? 999));

  return {
    trilhas,
    emblemas,
    destaque: emblemas.find((e) => !e.tem && e.em !== null) ?? null,
    perto: escolherPerto(todas, Boolean(userId)),
    total: (["comum", "raro", "epico", "lendario"] as const).map((r) => {
      const das = todas.filter((m) => m.raridade === r);
      return { raridade: r, tem: das.filter((m) => m.estado === "tem").length, todas: das.length };
    }),
    escolha: doPerfil.filter((c) => !c.imagem && (!c.sistema || abertos.has(c.sistema))),
  };
}
