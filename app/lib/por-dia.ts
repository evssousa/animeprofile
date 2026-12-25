// Agrupa as matérias de uma lista por dia (Hoje, Ontem, quarta-feira...). Quando quase todo dia tem uma matéria só (assunto pouco
// falado), agrupa por mês, para a lista não virar uma fila de títulos. Calcular com o `agora` do loader (servidor e navegador iguais).
import { brDay } from "./anime";

const TZ = "America/Sao_Paulo";
const semana = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: TZ });
const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: TZ });
const diaAno = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const mes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: TZ });
const maiuscula = (s: string) => s.replace(/^./, (l) => l.toUpperCase());

export type Grupo<T> = { chave: string; titulo: string; detalhe: string | null; itens: T[] };

export function agruparPorDia<T extends { publishedAt: string | null }>(posts: T[], agora: number): { porMes: boolean; grupos: Grupo<T>[] } {
  const juntar = (chaveDe: (iso: string) => string, titular: (iso: string) => { titulo: string; detalhe: string | null }) => {
    const grupos = new Map<string, Grupo<T>>();
    for (const p of posts) {
      const iso = p.publishedAt ?? new Date(agora).toISOString();
      const chave = chaveDe(iso);
      if (!grupos.has(chave)) grupos.set(chave, { chave, ...titular(iso), itens: [] });
      grupos.get(chave)!.itens.push(p);
    }
    return [...grupos.values()];
  };
  const hoje = Date.parse(brDay(new Date(agora)));
  const dias = juntar(brDay, (iso) => {
    const d = new Date(iso);
    const atras = Math.round((hoje - Date.parse(brDay(d))) / 86400_000);
    const data = (brDay(d).slice(0, 4) === brDay(new Date(agora)).slice(0, 4) ? dia : diaAno).format(d);
    if (atras >= 0 && atras < 7) return { titulo: atras === 0 ? "Hoje" : atras === 1 ? "Ontem" : maiuscula(semana.format(d)), detalhe: data };
    return { titulo: data, detalhe: semana.format(d) };
  });
  if (posts.length > 2 && dias.length > posts.length / 2) return { porMes: true, grupos: juntar((iso) => brDay(iso).slice(0, 7), (iso) => ({ titulo: maiuscula(mes.format(new Date(iso))), detalhe: null })) };
  return { porMes: false, grupos: dias };
}
